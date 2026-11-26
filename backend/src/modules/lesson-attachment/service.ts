import { randomUUID } from "node:crypto";

import { Prisma } from "../../generated/prisma/client";
import { LessonAttachmentType } from "../../generated/prisma/enums";

import { prisma } from "../../config/prisma";

import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import {
  createMediaUpload,
  verifyMediaUpload,
  getMediaUrl,
  deleteMediaFile,
  createMediaSession,
  getMediaSession,
} from "../media/service";

import type { MediaSession } from "../media/types";

import { AccessAction } from "../access/actions";
import { accessibleBy } from "../access/casl-prisma";
import type { AppAbility } from "../access/casl-prisma";

import type { CreateLinkAttachmentDto } from "./dto/createLinkAttachment";
import type { ListAttachmentsQueryDto } from "./dto/listAttachments";
import type { UpdateAttachmentDto } from "./dto/updateAttachment";
import type {
  CreateFileUploadDto,
  CompleteFileUploadDto,
} from "./dto/fileUpload";

/*
 * -------------------- CONSTANTS --------------------
 */

const LESSON_ATTACHMENT_FOLDER = "lesson-attachments";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",

  // PowerPoint
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",

  // Word
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  // Excel
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

type UploadOperation = "CREATE" | "REPLACE";

interface UploadSessionData {
  operation: UploadOperation;
  lessonId: string;
  attachmentId: string;
  storageKey: string;
  oldStorageKey: string | null;
  fileName: string;
  mimeType: AllowedMimeType;
  size: number;
}

type UploadSession = MediaSession<UploadSessionData>;

interface PresignedUploadResponse {
  sessionId: string;
  url: string;
  fields: Record<string, string>;
  expiresIn: number;
}

/*
 * -------------------- SELECT --------------------
 */

const attachmentSelect = {
  id: true,
  lessonId: true,
  title: true,
  type: true,
  storageKey: true,
  fileName: true,
  mimeType: true,
  size: true,
  externalUrl: true,
  position: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.LessonAttachmentSelect;

type AttachmentRecord = Prisma.LessonAttachmentGetPayload<{
  select: typeof attachmentSelect;
}>;

export interface AttachmentResponse {
  id: string;
  lessonId: string;
  title: string;
  type: LessonAttachmentType;
  fileName: string | null;
  mimeType: string | null;
  size: number | null;
  externalUrl: string | null;
  fileUrl: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

/*
 * -------------------- PRISMA ERROR --------------------
 */

interface AttachmentPrismaErrorOptions {
  uniqueFieldMessages?: Record<string, string>;
  uniqueConflictMessage?: string;
  foreignKeyMessage?: string;
  notFoundMessage?: string;
}

const handleAttachmentPrismaError = (
  error: unknown,
  options: AttachmentPrismaErrorOptions = {},
): never => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  ) {
    throw AppError.conflict(
      "Dữ liệu vừa được thay đổi bởi một thao tác khác. Vui lòng thử lại.",
    );
  }

  return handlePrismaError(error, options);
};

/*
 * -------------------- ACCESS --------------------
 */

const getCourseAccessWhere = (
  ability: AppAbility,
  action: AccessAction,
): Prisma.CourseWhereInput => {
  return accessibleBy(ability, action).ofType("Course");
};

const validateLessonAccess = async (
  ability: AppAbility,
  lessonId: string,
  action: AccessAction,
) => {
  const lesson = await prisma.lesson
    .findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        chapter: {
          select: {
            id: true,
            courseId: true,
          },
        },
      },
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        notFoundMessage: "Không tìm thấy bài học.",
      }),
    );

  if (!lesson) {
    throw AppError.notFound("Không tìm thấy bài học.");
  }

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [
          { id: lesson.chapter.courseId },
          getCourseAccessWhere(ability, action),
        ],
      },
      select: { id: true },
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        notFoundMessage: "Không tìm thấy bài học.",
      }),
    );

  if (!course) {
    throw AppError.notFound("Không tìm thấy bài học.");
  }

  return lesson;
};

const findAttachment = async (
  id: string,
  ability: AppAbility,
  action: AccessAction,
): Promise<AttachmentRecord> => {
  const attachment = await prisma.lessonAttachment
    .findUnique({
      where: { id },
      select: attachmentSelect,
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        notFoundMessage: "Không tìm thấy tài liệu đính kèm.",
      }),
    );

  if (!attachment) {
    throw AppError.notFound("Không tìm thấy tài liệu đính kèm.");
  }

  await validateLessonAccess(ability, attachment.lessonId, action);

  return attachment;
};

/*
 * -------------------- HELPERS --------------------
 */

const getNextPosition = async (lessonId: string): Promise<number> => {
  const latestAttachment = await prisma.lessonAttachment
    .findFirst({
      where: { lessonId },
      orderBy: { position: "desc" },
      select: { position: true },
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        foreignKeyMessage:
          "Dữ liệu bài học hoặc tài liệu đính kèm không hợp lệ.",
      }),
    );

  return (latestAttachment?.position ?? 0) + 1;
};

const mapAttachment = async (
  attachment: AttachmentRecord,
): Promise<AttachmentResponse> => {
  let fileUrl: string | null = null;

  if (attachment.type === LessonAttachmentType.FILE && attachment.storageKey) {
    fileUrl = await getMediaUrl(attachment.storageKey);
  }

  return {
    id: attachment.id,
    lessonId: attachment.lessonId,
    title: attachment.title,
    type: attachment.type,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    size: attachment.size,
    externalUrl: attachment.externalUrl,
    fileUrl,
    position: attachment.position,
    createdAt: attachment.createdAt,
    updatedAt: attachment.updatedAt,
  };
};

const validateFileInput = (input: CreateFileUploadDto): void => {
  if (
    !input.fileName ||
    input.fileName.trim().length === 0 ||
    input.fileName.length > 255
  ) {
    throw AppError.badRequest("Tên file không hợp lệ.");
  }

  if (!ALLOWED_MIME_TYPES.includes(input.mimeType as AllowedMimeType)) {
    throw AppError.badRequest("Định dạng file không được hỗ trợ.");
  }
};

/*
 * -------------------- MEDIA SESSION --------------------
 */

const createUploadSession = async (
  data: UploadSessionData,
): Promise<UploadSession> => {
  return createMediaSession({
    data,
  });
};

const getUploadSession = async (sessionId: string): Promise<UploadSession> => {
  const session = await getMediaSession<UploadSessionData>(sessionId);

  if (!session) {
    throw AppError.notFound("Phiên tải file không tồn tại hoặc đã hết hạn.");
  }

  const data = session.data;

  if (
    session.id !== sessionId ||
    !["CREATE", "REPLACE"].includes(data.operation) ||
    typeof data.lessonId !== "string" ||
    typeof data.attachmentId !== "string" ||
    typeof data.storageKey !== "string" ||
    typeof data.fileName !== "string" ||
    typeof data.mimeType !== "string" ||
    typeof data.size !== "number"
  ) {
    throw AppError.badRequest("Dữ liệu phiên tải file không hợp lệ.");
  }

  return session;
};

/*
 * -------------------- UPLOAD URL --------------------
 */

const createUploadUrl = async (input: {
  operation: UploadOperation;
  lessonId: string;
  attachmentId: string;
  oldStorageKey: string | null;
  file: CreateFileUploadDto;
}): Promise<PresignedUploadResponse> => {
  validateFileInput(input.file);

  const upload = await createMediaUpload({
    folder: LESSON_ATTACHMENT_FOLDER,
    fileName: input.file.fileName,
    mimeType: input.file.mimeType,
    size: input.file.size,
    allowedMimeTypes: ALLOWED_MIME_TYPES,
  });

  let session: UploadSession;

  try {
    session = await createUploadSession({
      operation: input.operation,
      lessonId: input.lessonId,
      attachmentId: input.attachmentId,
      storageKey: upload.storageKey,
      oldStorageKey: input.oldStorageKey,
      fileName: input.file.fileName,
      mimeType: input.file.mimeType as AllowedMimeType,
      size: input.file.size,
    });
  } catch (error) {
    // Upload URL đã được tạo nhưng session chưa lưu được.
    // File chưa upload nên không cần cleanup S3.
    throw error;
  }

  return {
    sessionId: session.id,
    url: upload.url,
    fields: upload.fields,
    expiresIn: upload.expiresIn,
  };
};

/*
 * -------------------- COMPLETE UPLOAD HELPERS --------------------
 */

const findCompletedUpload = async (
  session: UploadSession,
): Promise<AttachmentRecord | null> => {
  const attachment = await prisma.lessonAttachment
    .findUnique({
      where: { id: session.data.attachmentId },
      select: attachmentSelect,
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        notFoundMessage: "Không tìm thấy tài liệu đính kèm.",
      }),
    );

  if (!attachment || attachment.storageKey !== session.data.storageKey) {
    return null;
  }

  return attachment;
};

const createAttachmentFromUpload = async (
  session: UploadSession,
): Promise<AttachmentRecord> => {
  const data = session.data;

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const existing = await transaction.lessonAttachment.findUnique({
          where: { id: data.attachmentId },
          select: attachmentSelect,
        });

        if (existing) {
          if (existing.storageKey !== data.storageKey) {
            throw AppError.conflict("Phiên tải file đã được sử dụng.");
          }

          return existing;
        }

        const latest = await transaction.lessonAttachment.findFirst({
          where: { lessonId: data.lessonId },
          orderBy: { position: "desc" },
          select: { position: true },
        });

        return transaction.lessonAttachment.create({
          data: {
            id: data.attachmentId,
            lessonId: data.lessonId,
            title: data.fileName,
            type: LessonAttachmentType.FILE,
            storageKey: data.storageKey,
            fileName: data.fileName,
            mimeType: data.mimeType,
            size: data.size,
            position: (latest?.position ?? 0) + 1,
          },
          select: attachmentSelect,
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    return handleAttachmentPrismaError(error, {
      uniqueFieldMessages: {
        position: "Vị trí tài liệu đã được sử dụng trong bài học này.",
      },
      uniqueConflictMessage: "Tài liệu đã tồn tại hoặc bị trùng vị trí.",
      foreignKeyMessage:
        "Không thể tạo tài liệu do bài học liên quan không hợp lệ.",
    });
  }
};

const replaceAttachmentFromUpload = async (
  session: UploadSession,
): Promise<AttachmentRecord> => {
  const data = session.data;

  if (!data.oldStorageKey) {
    throw AppError.badRequest("Phiên thay thế file không hợp lệ.");
  }

  return prisma
    .$transaction(async (transaction) => {
      const current = await transaction.lessonAttachment.findUnique({
        where: { id: data.attachmentId },
        select: attachmentSelect,
      });

      if (!current) {
        throw AppError.notFound("Không tìm thấy tài liệu đính kèm.");
      }

      if (current.storageKey === data.storageKey) {
        return current;
      }

      if (current.storageKey !== data.oldStorageKey) {
        throw AppError.conflict("File đã được thay đổi bởi một thao tác khác.");
      }

      const result = await transaction.lessonAttachment.updateMany({
        where: {
          id: data.attachmentId,
          lessonId: data.lessonId,
          storageKey: data.oldStorageKey,
        },
        data: {
          title: data.fileName,
          storageKey: data.storageKey,
          fileName: data.fileName,
          mimeType: data.mimeType,
          size: data.size,
        },
      });

      if (result.count !== 1) {
        throw AppError.conflict("File đã được thay đổi bởi một thao tác khác.");
      }

      const updated = await transaction.lessonAttachment.findUnique({
        where: { id: data.attachmentId },
        select: attachmentSelect,
      });

      if (!updated) {
        throw AppError.notFound("Không tìm thấy tài liệu đính kèm.");
      }

      return updated;
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        foreignKeyMessage:
          "Không thể thay thế file do dữ liệu liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy tài liệu đính kèm.",
      }),
    );
};

/*
 * -------------------- LIST ATTACHMENTS --------------------
 */

export const getAttachments = async (
  ability: AppAbility,
  lessonId: string,
  query: ListAttachmentsQueryDto,
): Promise<AttachmentResponse[]> => {
  await validateLessonAccess(ability, lessonId, AccessAction.READ);

  const attachments = await prisma.lessonAttachment
    .findMany({
      where: {
        lessonId,
        ...(query.type ? { type: query.type } : {}),
      },
      select: attachmentSelect,
      orderBy: [{ position: "asc" }, { id: "asc" }],
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        foreignKeyMessage:
          "Dữ liệu bài học hoặc tài liệu đính kèm không hợp lệ.",
      }),
    );

  return Promise.all(attachments.map(mapAttachment));
};

/*
 * -------------------- GET ATTACHMENT BY ID --------------------
 */

export const getAttachmentById = async (
  ability: AppAbility,
  id: string,
): Promise<AttachmentResponse> => {
  const attachment = await findAttachment(id, ability, AccessAction.READ);

  return mapAttachment(attachment);
};

/*
 * -------------------- CREATE FILE: PRESIGN --------------------
 */

export const createFileUploadUrl = async (
  ability: AppAbility,
  lessonId: string,
  input: CreateFileUploadDto,
): Promise<PresignedUploadResponse> => {
  await validateLessonAccess(ability, lessonId, AccessAction.UPDATE);

  return createUploadUrl({
    operation: "CREATE",
    lessonId,
    attachmentId: randomUUID(),
    oldStorageKey: null,
    file: input,
  });
};

/*
 * -------------------- CREATE FILE: COMPLETE --------------------
 */

export const completeFileAttachmentUpload = async (
  ability: AppAbility,
  lessonId: string,
  input: CompleteFileUploadDto,
): Promise<AttachmentResponse> => {
  const session = await getUploadSession(input.sessionId);
  const data = session.data;

  if (data.operation !== "CREATE" || data.lessonId !== lessonId) {
    throw AppError.badRequest("Phiên tải file không khớp với bài học.");
  }

  await validateLessonAccess(ability, lessonId, AccessAction.UPDATE);

  const completed = await findCompletedUpload(session);

  if (completed) {
    return mapAttachment(completed);
  }

  const uploadedFile = await verifyMediaUpload(data.storageKey);

  const attachment = await createAttachmentFromUpload({
    ...session,
    data: {
      ...data,
      size: uploadedFile.size,
    },
  });

  // Session được giữ trong Media/Redis đến hết TTL
  // để hỗ trợ retry khi request complete bị gửi lại.
  return mapAttachment(attachment);
};

/*
 * -------------------- CREATE LINK ATTACHMENT --------------------
 */

export const createLinkAttachment = async (
  ability: AppAbility,
  lessonId: string,
  input: CreateLinkAttachmentDto,
): Promise<AttachmentResponse> => {
  await validateLessonAccess(ability, lessonId, AccessAction.UPDATE);

  const position = await getNextPosition(lessonId);

  const attachment = await prisma.lessonAttachment
    .create({
      data: {
        lessonId,
        title: input.title,
        type: LessonAttachmentType.LINK,
        externalUrl: input.externalUrl,
        position,
      },
      select: attachmentSelect,
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        uniqueFieldMessages: {
          position: "Vị trí tài liệu đã được sử dụng trong bài học này.",
        },
        uniqueConflictMessage: "Tài liệu đã tồn tại hoặc bị trùng vị trí.",
        foreignKeyMessage:
          "Không thể tạo tài liệu liên kết do bài học không hợp lệ.",
      }),
    );

  return mapAttachment(attachment);
};

/*
 * -------------------- UPDATE ATTACHMENT --------------------
 */

export const updateAttachment = async (
  ability: AppAbility,
  id: string,
  input: UpdateAttachmentDto,
): Promise<AttachmentResponse> => {
  const attachment = await findAttachment(id, ability, AccessAction.UPDATE);

  if (
    input.externalUrl !== undefined &&
    attachment.type !== LessonAttachmentType.LINK
  ) {
    throw AppError.badRequest(
      "Chỉ tài liệu dạng liên kết mới được cập nhật URL.",
    );
  }

  const updatedAttachment = await prisma.lessonAttachment
    .update({
      where: { id: attachment.id },
      data: input,
      select: attachmentSelect,
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        uniqueFieldMessages: {
          position: "Vị trí tài liệu đã được sử dụng trong bài học này.",
        },
        uniqueConflictMessage: "Thông tin tài liệu bị trùng lặp.",
        foreignKeyMessage:
          "Không thể cập nhật tài liệu do dữ liệu liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy tài liệu để cập nhật.",
      }),
    );

  return mapAttachment(updatedAttachment);
};

/*
 * -------------------- REPLACE FILE: PRESIGN --------------------
 */

export const createReplaceFileUploadUrl = async (
  ability: AppAbility,
  id: string,
  input: CreateFileUploadDto,
): Promise<PresignedUploadResponse> => {
  const attachment = await findAttachment(id, ability, AccessAction.UPDATE);

  if (attachment.type !== LessonAttachmentType.FILE) {
    throw AppError.badRequest(
      "Chỉ tài liệu dạng file mới được thay thế file tải lên.",
    );
  }

  if (!attachment.storageKey) {
    throw AppError.badRequest("Tài liệu không có storage key hợp lệ.");
  }

  return createUploadUrl({
    operation: "REPLACE",
    lessonId: attachment.lessonId,
    attachmentId: attachment.id,
    oldStorageKey: attachment.storageKey,
    file: input,
  });
};

/*
 * -------------------- REPLACE FILE: COMPLETE --------------------
 */

export const completeReplaceFileUpload = async (
  ability: AppAbility,
  id: string,
  input: CompleteFileUploadDto,
): Promise<AttachmentResponse> => {
  const session = await getUploadSession(input.sessionId);
  const data = session.data;

  if (data.operation !== "REPLACE" || data.attachmentId !== id) {
    throw AppError.badRequest("Phiên tải file không khớp với tài liệu.");
  }

  const attachment = await findAttachment(id, ability, AccessAction.UPDATE);

  if (attachment.lessonId !== data.lessonId) {
    throw AppError.badRequest("Phiên tải file không khớp với bài học.");
  }

  const completed = await findCompletedUpload(session);

  if (completed) {
    return mapAttachment(completed);
  }

  const uploadedFile = await verifyMediaUpload(data.storageKey);

  const updatedAttachment = await replaceAttachmentFromUpload({
    ...session,
    data: {
      ...data,
      size: uploadedFile.size,
    },
  });

  if (data.oldStorageKey && data.oldStorageKey !== data.storageKey) {
    try {
      await deleteMediaFile(data.oldStorageKey);
    } catch (error) {
      console.error("[LessonAttachment] Old file cleanup failed:", error);
    }
  }

  // Giữ session để hỗ trợ retry complete.
  return mapAttachment(updatedAttachment);
};

/*
 * -------------------- DELETE ATTACHMENT --------------------
 */

export const deleteAttachment = async (
  ability: AppAbility,
  id: string,
): Promise<void> => {
  const attachment = await findAttachment(id, ability, AccessAction.DELETE);

  await prisma.lessonAttachment
    .delete({
      where: { id: attachment.id },
    })
    .catch((error: unknown) =>
      handleAttachmentPrismaError(error, {
        foreignKeyMessage:
          "Không thể xóa tài liệu do vẫn còn dữ liệu liên quan.",
        notFoundMessage: "Không tìm thấy tài liệu để xóa.",
      }),
    );

  if (attachment.type === LessonAttachmentType.FILE && attachment.storageKey) {
    try {
      await deleteMediaFile(attachment.storageKey);
    } catch (error) {
      console.error("[LessonAttachment] Media cleanup failed:", {
        attachmentId: attachment.id,
        storageKey: attachment.storageKey,
        error,
      });
    }
  }
};
