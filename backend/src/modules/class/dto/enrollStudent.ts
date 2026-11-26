import { z } from "zod";

import { uuidSchema } from "../../../utils/zod";

export const enrollStudentSchema = z.object({
  studentId: uuidSchema,
});

export type EnrollStudentDto = z.infer<typeof enrollStudentSchema>;
