import { z } from "zod";

import { nonEmptyObject, stringSchema } from "../../../utils/zod";

export const updateClassSchema = nonEmptyObject(
  z
    .object({
      name: stringSchema("Name", 1, 255).optional(),
      code: stringSchema("Code", 1, 50).optional(),
      status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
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
    ),
);

export type UpdateClassDto = z.infer<typeof updateClassSchema>;
