import { z } from "zod";

import { paginationQuerySchema, stringSchema } from "../../../utils/zod";

export const listSubjectsQuerySchema = paginationQuerySchema.extend({
  search: stringSchema("Search", 0, 100).optional(),

  sortBy: z
    .enum(["code", "title", "createdAt", "updatedAt"])
    .default("createdAt"),
});

export type ListSubjectsQueryDto = z.infer<typeof listSubjectsQuerySchema>;
