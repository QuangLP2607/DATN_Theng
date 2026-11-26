import { z } from "zod";

import { ContentStatus, LessonType } from "../../../generated/prisma/enums";
import {
  numberSchema,
  positiveIntegerSchema,
  stringSchema,
} from "../../../utils/zod";

export const createLessonSchema = z.object({
  title: stringSchema("Tên bài học", 1, 255),
  type: z.enum(LessonType),
  content: z.string().nullable().optional(),
  duration: numberSchema("Thời lượng", 0)
    .int("Thời lượng phải là số nguyên.")
    .nullable()
    .optional(),
  position: positiveIntegerSchema("Vị trí"),
  status: z.enum(ContentStatus).optional(),
});

export type CreateLessonDto = z.infer<typeof createLessonSchema>;
