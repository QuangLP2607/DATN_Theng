import { z } from "zod";

import { paginationQuerySchema, uuidSchema } from "../../../utils/zod";

export const listClassesQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().optional(),
  courseId: uuidSchema.optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  sortBy: z.enum(["name", "code", "startAt", "createdAt"]).default("createdAt"),
});

export type ListClassesQueryDto = z.infer<typeof listClassesQuerySchema>;
