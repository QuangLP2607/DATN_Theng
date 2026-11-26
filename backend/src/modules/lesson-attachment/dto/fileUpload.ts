import { z } from "zod";

import { ALLOWED_MIME_TYPES } from "../constants";
import { mediaConfig } from "../../media/config";
import { fileSizeSchema, stringSchema, uuidSchema } from "../../../utils/zod";

export const createFileUploadSchema = z.object({
  fileName: stringSchema("Tên tệp", 1, 255),
  mimeType: z.enum(ALLOWED_MIME_TYPES),
  size: fileSizeSchema(mediaConfig.maxFileSize),
});

export type CreateFileUploadDto = z.infer<typeof createFileUploadSchema>;

export const completeFileUploadSchema = z.object({
  sessionId: uuidSchema,
});

export type CompleteFileUploadDto = z.infer<typeof completeFileUploadSchema>;
