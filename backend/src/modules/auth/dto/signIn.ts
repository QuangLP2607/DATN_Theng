import { z } from "zod";

import { UserRole } from "../../../generated/prisma/client";
import { emailSchema } from "../../../utils/zod";

export const signInSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Vui lòng nhập mật khẩu."),
    role: z.enum(UserRole),
  })
  .strict();

export type SignInDto = z.infer<typeof signInSchema>;
