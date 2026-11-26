import { z } from "zod";

import { emailSchema } from "../../../utils/zod";

export const resendActivationSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export type ResendActivationDto = z.infer<typeof resendActivationSchema>;
