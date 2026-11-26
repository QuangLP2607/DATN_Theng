import { z } from "zod";

import {
  positiveIntegerSchema,
  stringSchema,
  uuidSchema,
} from "../../../utils/zod";

export const createClassSchema = z
  .object({
    courseId: uuidSchema,
    name: stringSchema("Name", 1, 255),
    code: stringSchema("Code", 1, 50),
    maxStudents: z.coerce.number().int().positive().nullable().optional(),
    startAt: z.coerce.date().nullable().optional(),
    endAt: z.coerce.date().nullable().optional(),
  })
  .refine(
    (data) => !data.startAt || !data.endAt || data.startAt <= data.endAt,
    {
      message: "Ngày kết thúc phải sau ngày bắt đầu.",
      path: ["endAt"],
    },
  );

export type CreateClassDto = z.infer<typeof createClassSchema>;
