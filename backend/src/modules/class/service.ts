import { Prisma } from "../../generated/prisma/client";
import {
  ClassStatus,
  EnrollmentStatus,
  UserRole,
  UserStatus,
} from "../../generated/prisma/enums";

import { prisma } from "../../config/prisma";
import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import type { Pagination } from "../../utils/zod";

import { AccessAction } from "../access/actions";
import { accessibleBy } from "../access/casl-prisma";
import type { AppAbility } from "../access/casl-prisma";

import type { ListClassesQueryDto } from "./dto/listClasses";
import type { CreateClassDto } from "./dto/createClass";
import type { UpdateClassDto } from "./dto/updateClass";

/*
 * -------------------- SELECT --------------------
 */

const classSelect = {
  id: true,
  courseId: true,
  name: true,
  code: true,
  status: true,
  maxStudents: true,
  startAt: true,
  endAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ClassSelect;

export type ClassResponse = Prisma.ClassGetPayload<{
  select: typeof classSelect;
}>;

const classListSelect = {
  ...classSelect,

  course: {
    select: {
      id: true,
      title: true,
      code: true,
      status: true,
    },
  },

  _count: {
    select: {
      teachers: true,
      enrollments: {
        where: {
          status: EnrollmentStatus.ACTIVE,
        },
      },
    },
  },
} satisfies Prisma.ClassSelect;

export type ClassListItemResponse = Prisma.ClassGetPayload<{
  select: typeof classListSelect;
}>;

const classDetailSelect = {
  ...classListSelect,

  teachers: {
    orderBy: {
      createdAt: "desc",
    },

    select: {
      createdAt: true,

      teacher: {
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
        },
      },
    },
  },
} satisfies Prisma.ClassSelect;

export type ClassDetailResponse = Prisma.ClassGetPayload<{
  select: typeof classDetailSelect;
}>;

const classStudentSelect = {
  id: true,
  status: true,
  joinedAt: true,

  student: {
    select: {
      id: true,
      name: true,
      email: true,
      status: true,

      studentProfile: {
        select: {
          grade: true,
          schoolName: true,
        },
      },
    },
  },
} satisfies Prisma.EnrollmentSelect;

export type ClassStudentResponse = Prisma.EnrollmentGetPayload<{
  select: typeof classStudentSelect;
}>;

/*
 * -------------------- ACCESS --------------------
 */

const getClassAccessWhere = (
  ability: AppAbility,
  action: AccessAction,
): Prisma.ClassWhereInput => {
  return accessibleBy(ability, action).ofType("Class");
};

const getEnrollmentAccessWhere = (
  ability: AppAbility,
): Prisma.EnrollmentWhereInput => {
  return accessibleBy(ability, AccessAction.READ).ofType("Enrollment");
};

const assertClassAccess = (ability: AppAbility, action: AccessAction): void => {
  if (!ability.can(action, "Class")) {
    throw AppError.forbidden(
      "Bạn không có quyền thực hiện thao tác với lớp học.",
    );
  }
};

/*
 * -------------------- PAGINATION --------------------
 */

export interface GetClassesResponse {
  classes: ClassListItemResponse[];
  pagination: Pagination;
}

export interface GetClassStudentsResponse {
  students: ClassStudentResponse[];
}

/*
 * -------------------- VALIDATION --------------------
 */

const validateClassDates = (
  startAt?: Date | null,
  endAt?: Date | null,
): void => {
  if (startAt && endAt && startAt > endAt) {
    throw AppError.badRequest("Ngày kết thúc lớp học phải sau ngày bắt đầu.");
  }
};

const validateClassCapacity = async (
  classId: string,
  maxStudents: number | null,
): Promise<void> => {
  if (maxStudents === null) {
    return;
  }

  const activeStudents = await prisma.enrollment
    .count({
      where: {
        classId,
        status: EnrollmentStatus.ACTIVE,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu đăng ký lớp học không hợp lệ.",
      }),
    );

  if (maxStudents < activeStudents) {
    throw AppError.conflict(
      "Sĩ số tối đa không thể thấp hơn số học sinh đang hoạt động trong lớp.",
    );
  }
};

const getAccessibleClass = async (
  ability: AppAbility,
  id: string,
  action: AccessAction,
) => {
  const accessWhere = getClassAccessWhere(ability, action);

  const classItem = await prisma.class
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,
        status: true,
        maxStudents: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy lớp học.",
      }),
    );

  if (!classItem) {
    throw AppError.notFound("Không tìm thấy lớp học.");
  }

  return classItem;
};

/*
 * -------------------- LIST CLASSES --------------------
 */

export const getClasses = async (
  ability: AppAbility,
  query: ListClassesQueryDto,
): Promise<GetClassesResponse> => {
  const { page, limit, search, courseId, status, sortBy, order } = query;

  const accessWhere = getClassAccessWhere(ability, AccessAction.READ);

  const conditions: Prisma.ClassWhereInput[] = [accessWhere];

  if (courseId) {
    conditions.push({ courseId });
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
          code: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  const where: Prisma.ClassWhereInput = {
    AND: conditions,
  };

  const skip = (page - 1) * limit;

  const orderBy: Prisma.ClassOrderByWithRelationInput = {
    [sortBy]: order,
  };

  const [classes, total] = await prisma
    .$transaction([
      prisma.class.findMany({
        where,
        select: classListSelect,
        orderBy: [orderBy, { id: "asc" }],
        skip,
        take: limit,
      }),

      prisma.class.count({ where }),
    ])
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu liên quan đến lớp học không hợp lệ.",
      }),
    );

  return {
    classes,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/*
 * -------------------- GET CLASS BY ID --------------------
 */

export const getClassById = async (
  ability: AppAbility,
  id: string,
): Promise<ClassDetailResponse> => {
  const accessWhere = getClassAccessWhere(ability, AccessAction.READ);

  const classItem = await prisma.class
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: classDetailSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy lớp học.",
      }),
    );

  if (!classItem) {
    throw AppError.notFound("Không tìm thấy lớp học.");
  }

  return classItem;
};

/*
 * -------------------- CREATE CLASS --------------------
 */

export const createClass = async (
  ability: AppAbility,
  input: CreateClassDto,
): Promise<ClassResponse> => {
  assertClassAccess(ability, AccessAction.CREATE);

  validateClassDates(input.startAt, input.endAt);

  const course = await prisma.course
    .findUnique({
      where: {
        id: input.courseId,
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

  return prisma.class
    .create({
      data: {
        courseId: input.courseId,
        name: input.name,
        code: input.code,
        maxStudents: input.maxStudents,
        startAt: input.startAt,
        endAt: input.endAt,
        status: ClassStatus.ACTIVE,
      },
      select: classSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          code: "Mã lớp học đã được sử dụng.",
        },
        uniqueConflictMessage: "Thông tin lớp học bị trùng lặp.",
        foreignKeyMessage:
          "Không thể tạo lớp học do khóa học liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- UPDATE CLASS --------------------
 */

export const updateClass = async (
  ability: AppAbility,
  id: string,
  input: UpdateClassDto,
): Promise<ClassResponse> => {
  assertClassAccess(ability, AccessAction.UPDATE);

  const accessWhere = getClassAccessWhere(ability, AccessAction.UPDATE);

  const existingClass = await prisma.class
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy lớp học.",
      }),
    );

  if (!existingClass) {
    throw AppError.notFound("Không tìm thấy lớp học.");
  }

  const startAt =
    input.startAt !== undefined ? input.startAt : existingClass.startAt;

  const endAt = input.endAt !== undefined ? input.endAt : existingClass.endAt;

  validateClassDates(startAt, endAt);

  if (input.maxStudents !== undefined) {
    await validateClassCapacity(id, input.maxStudents);
  }

  try {
    const result = await prisma.class.updateMany({
      where: {
        AND: [{ id }, accessWhere],
      },
      data: input,
    });

    if (result.count !== 1) {
      throw AppError.notFound("Không tìm thấy lớp học.");
    }

    const updatedClass = await prisma.class.findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: classSelect,
    });

    if (!updatedClass) {
      throw AppError.notFound("Không tìm thấy lớp học.");
    }

    return updatedClass;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    return handlePrismaError(error, {
      uniqueFieldMessages: {
        code: "Mã lớp học đã được sử dụng.",
      },
      uniqueConflictMessage: "Thông tin lớp học bị trùng lặp.",
      foreignKeyMessage:
        "Không thể cập nhật lớp học do dữ liệu liên quan không hợp lệ.",
      notFoundMessage: "Không tìm thấy lớp học để cập nhật.",
    });
  }
};

/*
 * -------------------- DELETE CLASS --------------------
 */

export const deleteClass = async (
  ability: AppAbility,
  id: string,
): Promise<void> => {
  assertClassAccess(ability, AccessAction.DELETE);

  const accessWhere = getClassAccessWhere(ability, AccessAction.DELETE);

  const classItem = await prisma.class
    .findFirst({
      where: {
        AND: [{ id }, accessWhere],
      },
      select: {
        id: true,

        _count: {
          select: {
            enrollments: true,
            assignments: true,
            exams: true,
          },
        },
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy lớp học.",
      }),
    );

  if (!classItem) {
    throw AppError.notFound("Không tìm thấy lớp học.");
  }

  if (classItem._count.enrollments > 0) {
    throw AppError.conflict("Không thể xóa lớp học đã có học sinh đăng ký.");
  }

  if (classItem._count.assignments > 0 || classItem._count.exams > 0) {
    throw AppError.conflict(
      "Vui lòng xóa tất cả bài tập và bài kiểm tra trước khi xóa lớp học.",
    );
  }

  await prisma.class
    .deleteMany({
      where: {
        AND: [{ id }, accessWhere],
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Không thể xóa lớp học do vẫn còn dữ liệu liên quan.",
      }),
    );
};

/*
 * -------------------- GET CLASS TEACHERS --------------------
 */

export const getClassTeachers = async (
  ability: AppAbility,
  classId: string,
) => {
  await getAccessibleClass(ability, classId, AccessAction.READ);

  return prisma.classTeacher
    .findMany({
      where: {
        classId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,

        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
          },
        },
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu giáo viên của lớp học không hợp lệ.",
      }),
    );
};

/*
 * -------------------- ASSIGN TEACHER --------------------
 */

export const assignTeacher = async (
  ability: AppAbility,
  classId: string,
  teacherId: string,
) => {
  assertClassAccess(ability, AccessAction.UPDATE);

  await getAccessibleClass(ability, classId, AccessAction.UPDATE);

  const teacher = await prisma.user
    .findFirst({
      where: {
        id: teacherId,
        role: UserRole.TEACHER,
        status: UserStatus.ACTIVE,
      },
      select: {
        id: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy giáo viên đang hoạt động.",
      }),
    );

  if (!teacher) {
    throw AppError.notFound("Không tìm thấy giáo viên đang hoạt động.");
  }

  return prisma.classTeacher
    .create({
      data: {
        classId,
        teacherId,
      },
      select: {
        classId: true,
        teacherId: true,
        createdAt: true,

        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueConflictMessage: "Giáo viên đã được phân công vào lớp này.",
        foreignKeyMessage:
          "Không thể phân công giáo viên do dữ liệu liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- REMOVE TEACHER --------------------
 */

export const removeTeacher = async (
  ability: AppAbility,
  classId: string,
  teacherId: string,
): Promise<void> => {
  assertClassAccess(ability, AccessAction.UPDATE);

  await getAccessibleClass(ability, classId, AccessAction.UPDATE);

  const result = await prisma.classTeacher
    .deleteMany({
      where: {
        classId,
        teacherId,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu phân công giáo viên không hợp lệ.",
      }),
    );

  if (result.count === 0) {
    throw AppError.notFound("Không tìm thấy phân công giáo viên.");
  }
};

/*
 * -------------------- GET CLASS STUDENTS --------------------
 */

export const getClassStudents = async (
  ability: AppAbility,
  classId: string,
): Promise<GetClassStudentsResponse> => {
  await getAccessibleClass(ability, classId, AccessAction.READ);

  const enrollmentAccessWhere = getEnrollmentAccessWhere(ability);

  const students = await prisma.enrollment
    .findMany({
      where: {
        AND: [
          {
            classId,
          },
          enrollmentAccessWhere,
        ],
      },
      orderBy: {
        joinedAt: "desc",
      },
      select: classStudentSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Dữ liệu đăng ký hoặc học sinh trong lớp không hợp lệ.",
      }),
    );

  return { students };
};

/*
 * -------------------- ENROLL STUDENT --------------------
 */

export const enrollStudent = async (
  ability: AppAbility,
  classId: string,
  studentId: string,
) => {
  assertClassAccess(ability, AccessAction.UPDATE);

  const classItem = await getAccessibleClass(
    ability,
    classId,
    AccessAction.UPDATE,
  );

  const student = await prisma.user
    .findFirst({
      where: {
        id: studentId,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
      },
      select: {
        id: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy học sinh đang hoạt động.",
      }),
    );

  if (!student) {
    throw AppError.notFound("Không tìm thấy học sinh đang hoạt động.");
  }

  if (classItem.status !== ClassStatus.ACTIVE) {
    throw AppError.conflict(
      "Không thể đăng ký học sinh vào lớp chưa hoạt động.",
    );
  }

  const existingEnrollment = await prisma.enrollment
    .findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu đăng ký học không hợp lệ.",
      }),
    );

  if (existingEnrollment) {
    throw AppError.conflict("Học sinh đã được đăng ký vào lớp này.");
  }

  if (classItem.maxStudents !== null) {
    const activeStudents = await prisma.enrollment
      .count({
        where: {
          classId,
          status: EnrollmentStatus.ACTIVE,
        },
      })
      .catch((error: unknown) =>
        handlePrismaError(error, {
          foreignKeyMessage: "Dữ liệu đăng ký học trong lớp không hợp lệ.",
        }),
      );

    if (activeStudents >= classItem.maxStudents) {
      throw AppError.conflict("Lớp học đã đạt sĩ số tối đa.");
    }
  }

  return prisma.enrollment
    .create({
      data: {
        classId,
        studentId,
        status: EnrollmentStatus.ACTIVE,
      },
      select: {
        id: true,
        classId: true,
        studentId: true,
        status: true,
        joinedAt: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueConflictMessage: "Học sinh đã được đăng ký vào lớp này.",
        foreignKeyMessage:
          "Không thể đăng ký học sinh do dữ liệu liên quan không hợp lệ.",
      }),
    );
};

/*
 * -------------------- UPDATE ENROLLMENT --------------------
 */

export const updateEnrollment = async (
  ability: AppAbility,
  classId: string,
  studentId: string,
  status: EnrollmentStatus,
) => {
  assertClassAccess(ability, AccessAction.UPDATE);

  const classItem = await getAccessibleClass(
    ability,
    classId,
    AccessAction.UPDATE,
  );

  const enrollment = await prisma.enrollment
    .findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy đăng ký học.",
      }),
    );

  if (!enrollment) {
    throw AppError.notFound("Không tìm thấy đăng ký học.");
  }

  if (
    status === EnrollmentStatus.ACTIVE &&
    enrollment.status !== EnrollmentStatus.ACTIVE
  ) {
    if (classItem.status !== ClassStatus.ACTIVE) {
      throw AppError.conflict(
        "Không thể kích hoạt đăng ký học trong lớp chưa hoạt động.",
      );
    }

    if (classItem.maxStudents !== null) {
      const activeStudents = await prisma.enrollment
        .count({
          where: {
            classId,
            status: EnrollmentStatus.ACTIVE,
          },
        })
        .catch((error: unknown) =>
          handlePrismaError(error, {
            foreignKeyMessage: "Dữ liệu đăng ký học trong lớp không hợp lệ.",
          }),
        );

      if (activeStudents >= classItem.maxStudents) {
        throw AppError.conflict("Lớp học đã đạt sĩ số tối đa.");
      }
    }
  }

  return prisma.enrollment
    .update({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
      data: {
        status,
      },
      select: {
        id: true,
        classId: true,
        studentId: true,
        status: true,
        joinedAt: true,
        updatedAt: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Không thể cập nhật đăng ký học do dữ liệu liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy đăng ký học để cập nhật.",
      }),
    );
};

/*
 * -------------------- REMOVE STUDENT --------------------
 */

export const removeStudent = async (
  ability: AppAbility,
  classId: string,
  studentId: string,
): Promise<void> => {
  assertClassAccess(ability, AccessAction.UPDATE);

  await getAccessibleClass(ability, classId, AccessAction.UPDATE);

  const result = await prisma.enrollment
    .deleteMany({
      where: {
        classId,
        studentId,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage: "Dữ liệu đăng ký học không hợp lệ.",
      }),
    );

  if (result.count === 0) {
    throw AppError.notFound("Không tìm thấy đăng ký học.");
  }
};
