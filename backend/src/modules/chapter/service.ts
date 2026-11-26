import { Prisma } from "../../generated/prisma/client";
import { ContentStatus } from "../../generated/prisma/enums";

import { prisma } from "../../config/prisma";
import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import { AccessAction } from "../access/actions";
import { accessibleBy } from "../access/casl-prisma";
import type { AppAbility } from "../access/casl-prisma";

import type { ListChaptersQueryDto } from "./dto/listChapters";
import type { CreateChapterDto } from "./dto/createChapter";
import type { UpdateChapterDto } from "./dto/updateChapter";

/*
 * -------------------- SELECT --------------------
 */

const chapterSelect = {
  id: true,
  courseId: true,
  title: true,
  description: true,
  position: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ChapterSelect;

export type ChapterResponse = Prisma.ChapterGetPayload<{
  select: typeof chapterSelect;
}>;

const chapterListSelect = {
  ...chapterSelect,

  _count: {
    select: {
      lessons: true,
      questions: true,
    },
  },
} satisfies Prisma.ChapterSelect;

export type ChapterListItemResponse = Prisma.ChapterGetPayload<{
  select: typeof chapterListSelect;
}>;

const chapterDetailSelect = {
  ...chapterListSelect,

  lessons: {
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      type: true,
      duration: true,
      position: true,
      status: true,
    },
  },
} satisfies Prisma.ChapterSelect;

export type ChapterDetailResponse = Prisma.ChapterGetPayload<{
  select: typeof chapterDetailSelect;
}>;

/*
 * -------------------- ACCESS --------------------
 */

const getCourseAccessWhere = (
  ability: AppAbility,
  action: AccessAction,
): Prisma.CourseWhereInput => {
  return accessibleBy(ability, action).ofType("Course");
};

const validateCourseAccess = async (
  ability: AppAbility,
  courseId: string,
  action: AccessAction,
): Promise<void> => {
  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id: courseId }, getCourseAccessWhere(ability, action)],
      },
      select: {
        id: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy khóa học.",
      }),
    );

  if (!course) {
    throw AppError.notFound("Không tìm thấy khóa học.");
  }
};

/*
 * -------------------- HELPERS --------------------
 */

const findChapter = async (
  id: string,
  ability: AppAbility,
  action: AccessAction,
) => {
  const chapter = await prisma.chapter
    .findUnique({
      where: { id },
      select: {
        id: true,
        courseId: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy chương học.",
      }),
    );

  if (!chapter) {
    throw AppError.notFound("Không tìm thấy chương học.");
  }

  await validateCourseAccess(ability, chapter.courseId, action);

  return chapter;
};

/*
 * -------------------- GET CHAPTERS --------------------
 */

export const getChapters = async (
  ability: AppAbility,
  courseId: string,
  query: ListChaptersQueryDto,
): Promise<ChapterListItemResponse[]> => {
  await validateCourseAccess(ability, courseId, AccessAction.READ);

  const where: Prisma.ChapterWhereInput = {
    courseId,
    ...(query.status ? { status: query.status } : {}),
  };

  return prisma.chapter
    .findMany({
      where,
      select: chapterListSelect,
      orderBy: [{ position: "asc" }, { id: "asc" }],
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Dữ liệu khóa học hoặc chương học liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy danh sách chương học.",
      }),
    );
};

/*
 * -------------------- GET CHAPTER BY ID --------------------
 */

export const getChapterById = async (
  ability: AppAbility,
  id: string,
): Promise<ChapterDetailResponse> => {
  const chapter = await findChapter(id, ability, AccessAction.READ);

  const result = await prisma.chapter
    .findUnique({
      where: {
        id: chapter.id,
      },
      select: chapterDetailSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy chương học.",
      }),
    );

  if (!result) {
    throw AppError.notFound("Không tìm thấy chương học.");
  }

  return result;
};

/*
 * -------------------- CREATE CHAPTER --------------------
 */

export const createChapter = async (
  ability: AppAbility,
  courseId: string,
  input: CreateChapterDto,
): Promise<ChapterResponse> => {
  await validateCourseAccess(ability, courseId, AccessAction.UPDATE);

  return prisma.chapter
    .create({
      data: {
        courseId,
        title: input.title,
        description: input.description ?? null,
        position: input.position,
        status: ContentStatus.DRAFT,
      },
      select: chapterSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          position: "Vị trí chương học đã được sử dụng trong khóa học này.",
        },
        uniqueConflictMessage: "Chương học đã tồn tại hoặc bị trùng vị trí.",
        foreignKeyMessage:
          "Không thể tạo chương học do khóa học liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- UPDATE CHAPTER --------------------
 */

export const updateChapter = async (
  ability: AppAbility,
  id: string,
  input: UpdateChapterDto,
): Promise<ChapterResponse> => {
  const chapter = await findChapter(id, ability, AccessAction.UPDATE);

  return prisma.chapter
    .update({
      where: {
        id: chapter.id,
      },
      data: input,
      select: chapterSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          position: "Vị trí chương học đã được sử dụng trong khóa học này.",
        },
        uniqueConflictMessage: "Thông tin chương học bị trùng lặp.",
        foreignKeyMessage:
          "Không thể cập nhật chương học do dữ liệu liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy chương học để cập nhật.",
      }),
    );
};

/*
 * -------------------- DELETE CHAPTER --------------------
 */

export const deleteChapter = async (
  ability: AppAbility,
  id: string,
): Promise<void> => {
  const chapter = await findChapter(id, ability, AccessAction.DELETE);

  const chapterWithCounts = await prisma.chapter
    .findUnique({
      where: {
        id: chapter.id,
      },
      select: {
        id: true,

        _count: {
          select: {
            lessons: true,
            questions: true,
          },
        },
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy chương học.",
      }),
    );

  if (!chapterWithCounts) {
    throw AppError.notFound("Không tìm thấy chương học.");
  }

  if (chapterWithCounts._count.lessons > 0) {
    throw AppError.conflict(
      "Vui lòng xóa tất cả bài học trước khi xóa chương học.",
    );
  }

  if (chapterWithCounts._count.questions > 0) {
    throw AppError.conflict("Không thể xóa chương học đang chứa câu hỏi.");
  }

  await prisma.chapter
    .delete({
      where: {
        id: chapter.id,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Không thể xóa chương học do vẫn còn dữ liệu liên quan.",
        notFoundMessage: "Không tìm thấy chương học để xóa.",
      }),
    );
};
