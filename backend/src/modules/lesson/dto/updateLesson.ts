import { z } from "zod";

import { ContentStatus, LessonType } from "../../../generated/prisma/enums";
import {
  nonEmptyObject,
  numberSchema,
  positiveIntegerSchema,
  stringSchema,
} from "../../../utils/zod";

export const updateLessonSchema = nonEmptyObject(
  z.object({
    title: stringSchema("Tên bài học", 1, 255).optional(),
    type: z.enum(LessonType).optional(),
    content: z.string().nullable().optional(),
    duration: numberSchema("Thời lượng", 0)
      .int("Thời lượng phải là số nguyên.")
      .nullable()
      .optional(),
    position: positiveIntegerSchema("Vị trí").optional(),
    status: z.enum(ContentStatus).optional(),
  }),
);

export type UpdateLessonDto = z.infer<typeof updateLessonSchema>;
