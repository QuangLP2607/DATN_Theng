import { z } from "zod";

import { uuidSchema } from "../../../utils/zod";

export const listSubjectGradesQuerySchema = z
  .object({
    subjectId: uuidSchema,
  })
  .strict();

export type ListSubjectGradesQueryDto = z.infer<
  typeof listSubjectGradesQuerySchema
>;
