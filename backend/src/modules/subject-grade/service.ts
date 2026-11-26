import { Prisma } from "../../generated/prisma/client";

import { prisma } from "../../config/prisma";
import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import { AccessAction } from "../access/actions";
import { accessibleBy } from "../access/casl-prisma";
import type { AppAbility } from "../access/casl-prisma";

import type { ListSubjectGradesQueryDto } from "./dto/listSubjectGrades";

/*
 * -------------------- SELECT --------------------
 */

const subjectGradeSelect = {
  id: true,
  subjectId: true,
  grade: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.SubjectGradeSelect;

export type SubjectGradeResponse = Prisma.SubjectGradeGetPayload<{
  select: typeof subjectGradeSelect;
}>;

const subjectGradeDetailSelect = {
  ...subjectGradeSelect,

  subject: {
    select: {
      id: true,
      code: true,
      title: true,
      icon: true,
    },
  },

  _count: {
    select: {
      courses: true,
      questions: true,
    },
  },
} satisfies Prisma.SubjectGradeSelect;

export type SubjectGradeDetailResponse = Prisma.SubjectGradeGetPayload<{
  select: typeof subjectGradeDetailSelect;
}>;

/*
 * -------------------- ACCESS --------------------
 */

const getSubjectAccessWhere = (
  ability: AppAbility,
): Prisma.SubjectWhereInput => {
  return accessibleBy(ability, AccessAction.READ).ofType("Subject");
};

/*
 * -------------------- LIST SUBJECT GRADES --------------------
 */

export const getSubjectGrades = async (
  ability: AppAbility,
  query: ListSubjectGradesQueryDto,
): Promise<SubjectGradeResponse[]> => {
  const subjectAccessWhere = getSubjectAccessWhere(ability);

  const subject = await prisma.subject
    .findFirst({
      where: {
        AND: [{ id: query.subjectId }, subjectAccessWhere],
      },
      select: {
        id: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        notFoundMessage: "Không tìm thấy môn học.",
      }),
    );

  if (!subject) {
    throw AppError.notFound("Không tìm thấy môn học.");
  }

  return prisma.subjectGrade
    .findMany({
      where: {
        subjectId: subject.id,
      },
      select: subjectGradeSelect,
      orderBy: {
        grade: "asc",
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Không thể lấy danh sách khối lớp do dữ liệu liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy dữ liệu khối lớp.",
      }),
    );
};

/*
 * -------------------- GET SUBJECT GRADE BY ID --------------------
 */

export const getSubjectGradeById = async (
  ability: AppAbility,
  id: string,
): Promise<SubjectGradeDetailResponse> => {
  const subjectAccessWhere = getSubjectAccessWhere(ability);

  const subjectGrade = await prisma.subjectGrade
    .findFirst({
      where: {
        AND: [
          { id },
          {
            subject: {
              is: subjectAccessWhere,
            },
          },
        ],
      },
      select: subjectGradeDetailSelect,
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        foreignKeyMessage:
          "Dữ liệu khối lớp hoặc môn học liên quan không hợp lệ.",
        notFoundMessage: "Không tìm thấy thông tin khối lớp.",
      }),
    );

  if (!subjectGrade) {
    throw AppError.notFound("Không tìm thấy khối lớp của môn học.");
  }

  return subjectGrade;
};
