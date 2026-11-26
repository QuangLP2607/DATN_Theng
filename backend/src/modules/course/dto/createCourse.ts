import { z } from "zod";

import { numberSchema, stringSchema, uuidSchema } from "../../../utils/zod";

export const createCourseSchema = z
  .object({
    subjectGradeId: uuidSchema,
    title: stringSchema("Title", 1, 255),
    code: stringSchema("Code", 1, 50).transform((value) => value.toUpperCase()),
    description: z.string().trim().nullable().optional(),
    thumbnailKey: stringSchema("Thumbnail key", 1, 500).nullable().optional(),
    targetYear: numberSchema("Target year", 1900, 2100)
      .int()
      .nullable()
      .optional(),
  })
  .strict();

export type CreateCourseDto = z.infer<typeof createCourseSchema>;
