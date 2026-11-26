import { HeadObjectCommand } from "@aws-sdk/client-s3";

import { createPresignedPost } from "@aws-sdk/s3-presigned-post";

import { s3Client, S3_BUCKET } from "../../config/s3";

import { mediaConfig } from "./config";

import { generateMediaKey } from "./key";

import { validateUpload } from "./utils";

import type {
  MediaUploadOptions,
  MediaUploadResult,
  MediaFileInfo,
  VerifyMediaOptions,
} from "./types";

export const createMediaUpload = async (
  options: MediaUploadOptions,
): Promise<MediaUploadResult> => {
  validateUpload(options);

  const storageKey = generateMediaKey(options.folder, options.fileName);

  const maxFileSize = options.maxFileSize ?? mediaConfig.maxFileSize;

  const presignedPost = await createPresignedPost(s3Client, {
    Bucket: S3_BUCKET,
    Key: storageKey,
    Expires: mediaConfig.presignedPostExpiresIn,
    Fields: {
      "Content-Type": options.mimeType,
    },
    Conditions: [
      ["content-length-range", 1, maxFileSize],
      ["eq", "$Content-Type", options.mimeType],
    ],
  });

  return {
    storageKey,
    url: presignedPost.url,
    fields: presignedPost.fields,
    expiresIn: mediaConfig.presignedPostExpiresIn,
  };
};

export const verifyMediaUpload = async (
  storageKey: string,
  options: VerifyMediaOptions = {},
): Promise<MediaFileInfo> => {
  const result = await s3Client.send(
    new HeadObjectCommand({
      Bucket: S3_BUCKET,
      Key: storageKey,
    }),
  );

  const size = result.ContentLength ?? 0;
  const mimeType = result.ContentType ?? "";

  if (size <= 0) {
    throw new Error("[Media] Uploaded file is empty or invalid.");
  }

  if (size > mediaConfig.maxFileSize) {
    throw new Error("[Media] Uploaded file exceeds maximum size.");
  }

  if (options.expectedSize !== undefined && size !== options.expectedSize) {
    throw new Error("[Media] Uploaded file size mismatch.");
  }

  if (options.expectedMimeType && mimeType !== options.expectedMimeType) {
    throw new Error("[Media] Uploaded file MIME type mismatch.");
  }

  return {
    storageKey,
    size,
    mimeType,
  };
};
