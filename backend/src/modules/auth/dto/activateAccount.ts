import { z } from "zod";

import { passwordSchema, stringSchema } from "../../../utils/zod";

export const activateAccountSchema = z
  .object({
    token: z.string().trim().min(1, "Activation token is required"),
    password: passwordSchema,
  })
  .strict();

export type ActivateAccountDto = z.infer<typeof activateAccountSchema>;
