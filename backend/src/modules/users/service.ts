import { Prisma } from "../../generated/prisma/client";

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

import type { Pagination } from "../../utils/zod";

import {
  AVATAR_FOLDER,
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_FILE_SIZE,
} from "./constants";

import type { ListUsersQueryDto } from "./dto/listUsers";
import type { UpdateProfileDto } from "./dto/updateProfile";
import type { UpdateUserDto } from "./dto/updateUser";
import type {
  UploadAvatarDto,
  CompleteAvatarUploadDto,
} from "./dto/uploadAvatar";

/*
 * -------------------- SELECT --------------------
 */

const userSelect = {
  id: true,
  email: true,
  name: true,
  avatarKey: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

type UserRecord = Prisma.UserGetPayload<{
  select: typeof userSelect;
}>;

export type UserResponse = Omit<UserRecord, "avatarKey"> & {
  avatarUrl: string | null;
};

/*
 * -------------------- AVATAR TYPES --------------------
 */

type AvatarMimeType = (typeof AVATAR_ALLOWED_MIME_TYPES)[number];

interface AvatarUploadSessionData {
  userId: string;
  storageKey: string;
  oldStorageKey: string | null;
  fileName: string;
  mimeType: AvatarMimeType;
  size: number;
}

type AvatarUploadSession = MediaSession<AvatarUploadSessionData>;

interface AvatarUploadResponse {
  sessionId: string;
  url: string;
  fields: Record<string, string>;
  expiresIn: number;
}

/*
 * -------------------- GET CURRENT USER --------------------
 */

export const getMe = async (
  ability: AppAbility,
  userId: string,
): Promise<UserResponse> => {
  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.READ,
  ).ofType("User");

  const user = await prisma.user
    .findFirst({
      where: {
        AND: [{ id: userId }, accessWhere],
      },
      select: userSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy thông tin người dùng.",
      }),
    );

  if (!user) {
    throw AppError.notFound("Không tìm thấy thông tin người dùng.");
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarKey ? await getMediaUrl(user.avatarKey) : null,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

/*
 * -------------------- LIST USERS --------------------
 */

export const getUsers = async (
  ability: AppAbility,
  query: ListUsersQueryDto,
) => {
  const { page, limit, search, role, status, sortBy, order } = query;

  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.READ,
  ).ofType("User");

  const conditions: Prisma.UserWhereInput[] = [accessWhere];

  if (role) {
    conditions.push({ role });
  }

  if (status) {
    conditions.push({ status });
  }

  if (search) {
    conditions.push({
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          email: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  const where: Prisma.UserWhereInput = {
    AND: conditions,
  };

  const skip = (page - 1) * limit;

  const orderBy: Prisma.UserOrderByWithRelationInput = {
    [sortBy]: order,
  };

  const [users, total] = await prisma
    .$transaction([
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [orderBy, { id: "asc" }],
        skip,
        take: limit,
      }),

      prisma.user.count({
        where,
      }),
    ])
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueConflictMessage: "Dữ liệu người dùng bị trùng lặp.",
        foreignKeyMessage: "Dữ liệu liên quan đến người dùng không hợp lệ.",
        notFoundMessage: "Không tìm thấy dữ liệu người dùng.",
      }),
    );

  const pagination: Pagination = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };

  return {
    users: await Promise.all(
      users.map(async (user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarKey ? await getMediaUrl(user.avatarKey) : null,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
    ),
    pagination,
  };
};

/*
 * -------------------- GET USER BY ID --------------------
 */

export const getUserById = async (
  ability: AppAbility,
  id: string,
): Promise<UserResponse> => {
  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.READ,
  ).ofType("User");

  const user = await prisma.user
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: userSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy người dùng.",
      }),
    );

  if (!user) {
    throw AppError.notFound("Không tìm thấy người dùng.");
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarKey ? await getMediaUrl(user.avatarKey) : null,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

/*
 * -------------------- UPDATE CURRENT USER PROFILE --------------------
 */

export const updateProfile = async (
  ability: AppAbility,
  userId: string,
  data: UpdateProfileDto,
): Promise<UserResponse> => {
  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.UPDATE,
  ).ofType("User");

  const result = await prisma.user
    .updateMany({
      where: {
        AND: [{ id: userId }, accessWhere],
      },
      data,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          email: "Email đã được sử dụng bởi tài khoản khác.",
        },
        uniqueConflictMessage: "Thông tin người dùng bị trùng lặp.",
        foreignKeyMessage:
          "Dữ liệu người dùng không hợp lệ hoặc dữ liệu liên quan không tồn tại.",
        notFoundMessage: "Không tìm thấy người dùng để cập nhật.",
      }),
    );

  if (result.count !== 1) {
    throw AppError.notFound("Không tìm thấy người dùng.");
  }

  return getMe(ability, userId);
};

/*
 * -------------------- UPDATE USER --------------------
 */

export const updateUser = async (
  ability: AppAbility,
  id: string,
  data: UpdateUserDto,
): Promise<UserResponse> => {
  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.UPDATE,
  ).ofType("User");

  const result = await prisma.user
    .updateMany({
      where: {
        AND: [{ id }, accessWhere],
      },
      data,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          email: "Email đã được sử dụng bởi tài khoản khác.",
        },
        uniqueConflictMessage: "Thông tin người dùng bị trùng lặp.",
        foreignKeyMessage:
          "Dữ liệu người dùng không hợp lệ hoặc dữ liệu liên quan không tồn tại.",
        notFoundMessage: "Không tìm thấy người dùng để cập nhật.",
      }),
    );

  if (result.count !== 1) {
    throw AppError.notFound("Không tìm thấy người dùng.");
  }

  return getUserById(ability, id);
};

/*
 * -------------------- AVATAR SESSION --------------------
 */

const getAvatarUploadSession = async (
  sessionId: string,
): Promise<AvatarUploadSession> => {
  const session = await getMediaSession<AvatarUploadSessionData>(sessionId);

  if (!session) {
    throw AppError.notFound("Phiên tải avatar không tồn tại hoặc đã hết hạn.");
  }

  const data = session.data;

  if (
    session.id !== sessionId ||
    typeof data.userId !== "string" ||
    typeof data.storageKey !== "string" ||
    typeof data.fileName !== "string" ||
    typeof data.mimeType !== "string" ||
    !AVATAR_ALLOWED_MIME_TYPES.includes(data.mimeType as AvatarMimeType) ||
    typeof data.size !== "number" ||
    !Number.isSafeInteger(data.size) ||
    data.size <= 0 ||
    data.size > AVATAR_MAX_FILE_SIZE ||
    (data.oldStorageKey !== null && typeof data.oldStorageKey !== "string")
  ) {
    throw AppError.badRequest("Dữ liệu phiên tải avatar không hợp lệ.");
  }

  return session;
};

/*
 * -------------------- CREATE AVATAR UPLOAD URL --------------------
 */

export const createAvatarUploadUrl = async (
  ability: AppAbility,
  userId: string,
  input: UploadAvatarDto,
): Promise<AvatarUploadResponse> => {
  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.UPDATE,
  ).ofType("User");

  const user = await prisma.user
    .findFirst({
      where: {
        AND: [{ id: userId }, accessWhere],
      },
      select: {
        id: true,
        avatarKey: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy người dùng.",
      }),
    );

  if (!user) {
    throw AppError.notFound("Không tìm thấy người dùng.");
  }

  const upload = await createMediaUpload({
    folder: AVATAR_FOLDER,
    fileName: input.fileName,
    mimeType: input.mimeType,
    size: input.size,
    maxFileSize: AVATAR_MAX_FILE_SIZE,
    allowedMimeTypes: AVATAR_ALLOWED_MIME_TYPES,
  });

  const session = await createMediaSession<AvatarUploadSessionData>({
    data: {
      userId,
      storageKey: upload.storageKey,
      oldStorageKey: user.avatarKey,
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
    },
  });

  return {
    sessionId: session.id,
    url: upload.url,
    fields: upload.fields,
    expiresIn: upload.expiresIn,
  };
};

/*
 * -------------------- COMPLETE AVATAR UPLOAD --------------------
 */

export const completeAvatarUpload = async (
  ability: AppAbility,
  userId: string,
  input: CompleteAvatarUploadDto,
): Promise<UserResponse> => {
  const session = await getAvatarUploadSession(input.sessionId);
  const data = session.data;

  if (data.userId !== userId) {
    throw AppError.badRequest("Phiên tải avatar không thuộc người dùng này.");
  }

  const accessWhere: Prisma.UserWhereInput = accessibleBy(
    ability,
    AccessAction.UPDATE,
  ).ofType("User");

  const user = await prisma.user.findFirst({
    where: {
      AND: [{ id: userId }, accessWhere],
    },
    select: {
      id: true,
      avatarKey: true,
    },
  });

  if (!user) {
    throw AppError.notFound("Không tìm thấy thông tin người dùng.");
  }

  // Idempotency: request complete đã thành công trước đó.
  if (user.avatarKey === data.storageKey) {
    return getMe(ability, userId);
  }

  // Kiểm tra file thực tế đã upload lên S3.
  await verifyMediaUpload(data.storageKey, {
    expectedSize: data.size,
    expectedMimeType: data.mimeType,
  });

  // Chỉ update nếu avatar hiện tại vẫn là avatar lúc tạo session.
  const result = await prisma.user
    .updateMany({
      where: {
        AND: [{ id: userId }, accessWhere, { avatarKey: data.oldStorageKey }],
      },
      data: {
        avatarKey: data.storageKey,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy người dùng để cập nhật avatar.",
      }),
    );

  if (result.count !== 1) {
    throw AppError.conflict(
      "Avatar đã được thay đổi bởi một thao tác khác. Vui lòng thử lại.",
    );
  }

  // DB thành công mới xóa avatar cũ.
  if (data.oldStorageKey && data.oldStorageKey !== data.storageKey) {
    try {
      await deleteMediaFile(data.oldStorageKey);
    } catch (error) {
      console.error("[User] Old avatar cleanup failed:", error);
    }
  }

  return getMe(ability, userId);
};
