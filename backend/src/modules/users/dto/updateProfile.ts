import { z } from "zod";

import { nonEmptyObject, stringSchema } from "../../../utils/zod";

export const updateProfileSchema = nonEmptyObject(
  z.object({
    name: stringSchema("Name", 1, 100).optional(),
    avatarKey: stringSchema("Avatar key", 0, 500).nullable().optional(),
  }),
);

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
