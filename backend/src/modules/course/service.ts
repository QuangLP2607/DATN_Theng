import { Prisma } from "../../generated/prisma/client";
import { CourseStatus } from "../../generated/prisma/enums";

import { prisma } from "../../config/prisma";
import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import type { Pagination } from "../../utils/zod";

import { AccessAction } from "../access/actions";
import { accessibleBy } from "../access/casl-prisma";
import type { AppAbility } from "../access/casl-prisma";

import type { ListCoursesQueryDto } from "./dto/listCourses";
import type { CreateCourseDto } from "./dto/createCourse";
import type { UpdateCourseDto } from "./dto/updateCourse";

/*
 * -------------------- SELECT --------------------
 */

const courseSelect = {
  id: true,
  subjectGradeId: true,
  title: true,
  code: true,
  description: true,
  thumbnailKey: true,
  targetYear: true,
  status: true,
  createdById: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourseSelect;

export type CourseResponse = Prisma.CourseGetPayload<{
  select: typeof courseSelect;
}>;

const courseListSelect = {
  ...courseSelect,

  subjectGrade: {
    select: {
      id: true,
      grade: true,

      subject: {
        select: {
          id: true,
          code: true,
          title: true,
          icon: true,
        },
      },
    },
  },

  createdBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },

  _count: {
    select: {
      chapters: true,
      classes: true,
    },
  },
} satisfies Prisma.CourseSelect;

export type CourseListItemResponse = Prisma.CourseGetPayload<{
  select: typeof courseListSelect;
}>;

const courseDetailSelect = {
  ...courseListSelect,
} satisfies Prisma.CourseSelect;

export type CourseDetailResponse = Prisma.CourseGetPayload<{
  select: typeof courseDetailSelect;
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

const getSubjectGradeAccessWhere = (
  ability: AppAbility,
): Prisma.SubjectGradeWhereInput => {
  return accessibleBy(ability, AccessAction.READ).ofType("SubjectGrade");
};

/*
 * -------------------- PAGINATION --------------------
 */

export interface GetCoursesResponse {
  courses: CourseListItemResponse[];
  pagination: Pagination;
}

/*
 * -------------------- LIST COURSES --------------------
 */

export const getCourses = async (
  ability: AppAbility,
  query: ListCoursesQueryDto,
): Promise<GetCoursesResponse> => {
  const {
    page,
    limit,
    search,
    subjectGradeId,
    status,
    targetYear,
    sortBy,
    order,
  } = query;

  const accessWhere = getCourseAccessWhere(ability, AccessAction.READ);

  const conditions: Prisma.CourseWhereInput[] = [accessWhere];

  if (subjectGradeId) {
    conditions.push({
      subjectGradeId,
    });
  }

  if (status) {
    conditions.push({
      status,
    });
  }

  if (targetYear !== undefined) {
    conditions.push({
      targetYear,
    });
  }

  if (search) {
    conditions.push({
      OR: [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          code: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  const where: Prisma.CourseWhereInput = {
    AND: conditions,
  };

  const skip = (page - 1) * limit;

  const orderBy: Prisma.CourseOrderByWithRelationInput = {
    [sortBy]: order,
  };

  const [courses, total] = await prisma
    .$transaction([
      prisma.course.findMany({
        where,
        select: courseListSelect,
        orderBy: [orderBy, { id: "asc" }],
        skip,
        take: limit,
      }),

      prisma.course.count({
        where,
      }),
    ])
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu liên quan đến khóa học không hợp lệ.",
        notFoundMessage: "Không tìm thấy dữ liệu khóa học.",
      }),
    );

  const pagination: Pagination = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };

  return {
    courses,
    pagination,
  };
};

/*
 * -------------------- GET COURSE BY ID --------------------
 */

export const getCourseById = async (
  ability: AppAbility,
  id: string,
): Promise<CourseDetailResponse> => {
  const accessWhere = getCourseAccessWhere(ability, AccessAction.READ);

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: courseDetailSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy khóa học.",
      }),
    );

  if (!course) {
    throw AppError.notFound("Không tìm thấy khóa học.");
  }

  return course;
};

/*
 * -------------------- VALIDATE SUBJECT GRADE --------------------
 */

const validateSubjectGrade = async (
  ability: AppAbility,
  subjectGradeId: string,
): Promise<void> => {
  const subjectGrade = await prisma.subjectGrade
    .findFirst({
      where: {
        AND: [{ id: subjectGradeId }, getSubjectGradeAccessWhere(ability)],
      },
      select: {
        id: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy khối lớp.",
      }),
    );

  if (!subjectGrade) {
    throw AppError.notFound("Không tìm thấy khối lớp.");
  }
};

/*
 * -------------------- CREATE COURSE --------------------
 */

export const createCourse = async (
  ability: AppAbility,
  userId: string,
  input: CreateCourseDto,
): Promise<CourseResponse> => {
  if (!ability.can(AccessAction.CREATE, "Course")) {
    throw AppError.forbidden("Bạn không có quyền tạo khóa học.");
  }

  await validateSubjectGrade(ability, input.subjectGradeId);

  return prisma.course
    .create({
      data: {
        ...input,
        createdById: userId,
        status: CourseStatus.DRAFT,
      },
      select: courseSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          code: "Mã khóa học đã được sử dụng.",
        },
        uniqueConflictMessage: "Thông tin khóa học bị trùng lặp.",
        foreignKeyMessage:
          "Không thể tạo khóa học do dữ liệu liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- UPDATE COURSE --------------------
 */

export const updateCourse = async (
  ability: AppAbility,
  id: string,
  input: UpdateCourseDto,
): Promise<CourseResponse> => {
  const accessWhere = getCourseAccessWhere(ability, AccessAction.UPDATE);

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,
        status: true,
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

  if (course.status === CourseStatus.PUBLISHED) {
    throw AppError.conflict(
      "Vui lòng gỡ xuất bản khóa học trước khi chỉnh sửa.",
    );
  }

  if (input.subjectGradeId) {
    await validateSubjectGrade(ability, input.subjectGradeId);
  }

  try {
    const result = await prisma.course.updateMany({
      where: {
        AND: [{ id }, accessWhere],
      },
      data: input,
    });

    if (result.count !== 1) {
      throw AppError.notFound("Không tìm thấy khóa học.");
    }

    const updatedCourse = await prisma.course.findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: courseSelect,
    });

    if (!updatedCourse) {
      throw AppError.notFound("Không tìm thấy khóa học.");
    }

    return updatedCourse;
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    return handlePrismaError(error, {
      uniqueFieldMessages: {
        code: "Mã khóa học đã được sử dụng.",
      },
      uniqueConflictMessage: "Thông tin khóa học bị trùng lặp.",
      foreignKeyMessage:
        "Không thể cập nhật khóa học do dữ liệu liên quan không hợp lệ.",
      notFoundMessage: "Không tìm thấy khóa học để cập nhật.",
    });
  }
};

/*
 * -------------------- DELETE COURSE --------------------
 */

export const deleteCourse = async (
  ability: AppAbility,
  id: string,
): Promise<void> => {
  const accessWhere = getCourseAccessWhere(ability, AccessAction.DELETE);

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,

        _count: {
          select: {
            chapters: true,
            classes: true,
          },
        },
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

  if (course._count.classes > 0) {
    throw AppError.conflict(
      "Không thể xóa khóa học đang được sử dụng trong lớp học.",
    );
  }

  if (course._count.chapters > 0) {
    throw AppError.conflict(
      "Vui lòng xóa tất cả chương học trước khi xóa khóa học.",
    );
  }

  await prisma.course
    .deleteMany({
      where: {
        AND: [{ id }, accessWhere],
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Không thể xóa khóa học do vẫn còn dữ liệu liên quan.",
        notFoundMessage: "Không tìm thấy khóa học để xóa.",
      }),
    );
};

/*
 * -------------------- PUBLISH COURSE --------------------
 */

export const publishCourse = async (
  ability: AppAbility,
  id: string,
): Promise<CourseResponse> => {
  const accessWhere = getCourseAccessWhere(ability, AccessAction.UPDATE);

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,
        status: true,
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

  if (course.status === CourseStatus.PUBLISHED) {
    throw AppError.conflict("Khóa học đã được xuất bản.");
  }

  return prisma.course
    .update({
      where: {
        id: course.id,
      },
      data: {
        status: CourseStatus.PUBLISHED,
        publishedAt: new Date(),
      },
      select: courseSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy khóa học để xuất bản.",
        foreignKeyMessage:
          "Không thể xuất bản khóa học do dữ liệu liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- UNPUBLISH COURSE --------------------
 */

export const unpublishCourse = async (
  ability: AppAbility,
  id: string,
): Promise<CourseResponse> => {
  const accessWhere = getCourseAccessWhere(ability, AccessAction.UPDATE);

  const course = await prisma.course
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,
        status: true,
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

  if (course.status !== CourseStatus.PUBLISHED) {
    throw AppError.conflict("Khóa học chưa được xuất bản.");
  }

  return prisma.course
    .update({
      where: {
        id: course.id,
      },
      data: {
        status: CourseStatus.DRAFT,
        publishedAt: null,
      },
      select: courseSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy khóa học để gỡ xuất bản.",
        foreignKeyMessage:
          "Không thể gỡ xuất bản khóa học do dữ liệu liên quan không hợp lệ.",
      }),
    );
};
