import { z } from "zod";

import {
  nonEmptyObject,
  numberSchema,
  stringSchema,
  uuidSchema,
} from "../../../utils/zod";

export const updateCourseSchema = nonEmptyObject(
  z
    .object({
      subjectGradeId: uuidSchema.optional(),
      title: stringSchema("Title", 1, 255).optional(),
      code: stringSchema("Code", 1, 50)
        .transform((value) => value.toUpperCase())
        .optional(),
      description: z.string().trim().nullable().optional(),
      thumbnailKey: stringSchema("Thumbnail key", 1, 500).nullable().optional(),
      targetYear: numberSchema("Target year", 1900, 2100)
        .int()
        .nullable()
        .optional(),
    })
    .strict(),
);

export type UpdateCourseDto = z.infer<typeof updateCourseSchema>;
