import { z } from "zod";

import { UserRole } from "../../../generated/prisma/enums";
import { emailSchema, stringSchema } from "../../../utils/zod";

export const signUpSchema = z
  .object({
    email: emailSchema,
    name: stringSchema("Tên", 1, 100),
    role: z.enum(UserRole),
  })
  .strict();

export type SignUpDto = z.infer<typeof signUpSchema>;
