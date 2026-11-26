import { z } from "zod";

import { uuidSchema } from "../../../utils/zod";

export const assignTeacherSchema = z.object({
  teacherId: uuidSchema,
});

export type AssignTeacherDto = z.infer<typeof assignTeacherSchema>;
