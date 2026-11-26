import { z } from "zod";

import { AVATAR_ALLOWED_MIME_TYPES, AVATAR_MAX_FILE_SIZE } from "../constants";

import { mediaConfig } from "../../media/config";
import { fileSizeSchema, stringSchema, uuidSchema } from "../../../utils/zod";

const maxFileSize = Math.min(AVATAR_MAX_FILE_SIZE, mediaConfig.maxFileSize);

export const uploadAvatarSchema = z.object({
  fileName: stringSchema("Tên tệp", 1, 255),
  mimeType: z.enum(AVATAR_ALLOWED_MIME_TYPES),
  size: fileSizeSchema(maxFileSize),
});

export type UploadAvatarDto = z.infer<typeof uploadAvatarSchema>;

export const completeAvatarUploadSchema = z.object({
  sessionId: uuidSchema,
});

export type CompleteAvatarUploadDto = z.infer<
  typeof completeAvatarUploadSchema
>;
