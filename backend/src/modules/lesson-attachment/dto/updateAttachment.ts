import { z } from "zod";

import {
  nonEmptyObject,
  positiveIntegerSchema,
  stringSchema,
} from "../../../utils/zod";

const externalUrlSchema = stringSchema("Đường dẫn", 1, 1000)
  .pipe(z.url("Đường dẫn không hợp lệ"))
  .refine((value) => /^https?:\/\//i.test(value), {
    message: "Chỉ hỗ trợ đường dẫn HTTP hoặc HTTPS",
  });

export const updateAttachmentSchema = nonEmptyObject(
  z
    .object({
      title: stringSchema("Tiêu đề", 1, 255).optional(),
      position: positiveIntegerSchema("Vị trí").optional(),
      externalUrl: externalUrlSchema.optional(),
    })
    .strict(),
);

export type UpdateAttachmentDto = z.infer<typeof updateAttachmentSchema>;
