import { z } from "zod";

import { stringSchema } from "../../../utils/zod";

const externalUrlSchema = stringSchema("Đường dẫn", 1, 1000)
  .pipe(z.url("Đường dẫn không hợp lệ"))
  .refine((value) => /^https?:\/\//i.test(value), {
    message: "Chỉ hỗ trợ đường dẫn HTTP hoặc HTTPS",
  });

export const createLinkAttachmentSchema = z.object({
  title: stringSchema("Tiêu đề", 1, 255),
  externalUrl: externalUrlSchema,
});

export type CreateLinkAttachmentDto = z.infer<
  typeof createLinkAttachmentSchema
>;
