import path from "node:path";
import { randomUUID } from "node:crypto";

import { mediaConfig } from "./config";

export const generateId = (): string => randomUUID();

export const sanitizeFileName = (fileName: string): string => {
  const baseName = path
    .basename(fileName)
    .normalize("NFKD")
    .replace(/[^\w.-]/g, "_")
    .replace(/_+/g, "_");

  return baseName || "file";
};

export const sanitizeFolder = (folder: string): string => {
  const segments = folder.replace(/\\/g, "/").split("/").filter(Boolean);

  if (!segments.length) {
    throw new Error("[Media] Folder cannot be empty.");
  }

  return segments
    .map((segment) => {
      const sanitized = segment.replace(/[^\w-]/g, "_");

      if (!sanitized || sanitized === "." || sanitized === "..") {
        throw new Error("[Media] Invalid folder segment.");
      }

      return sanitized;
    })
    .join("/");
};

export const validateUpload = (options: {
  fileName: string;
  mimeType: string;
  size: number;
  maxFileSize?: number;
  allowedMimeTypes?: readonly string[];
}): void => {
  const {
    fileName,
    mimeType,
    size,
    maxFileSize = mediaConfig.maxFileSize,
    allowedMimeTypes,
  } = options;

  if (!fileName.trim()) {
    throw new Error("[Media] File name is required.");
  }

  if (!mimeType.trim()) {
    throw new Error("[Media] MIME type is required.");
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error("[Media] Invalid file size.");
  }

  if (size > maxFileSize) {
    throw new Error("[Media] File exceeds the maximum size.");
  }

  if (allowedMimeTypes?.length && !allowedMimeTypes.includes(mimeType)) {
    throw new Error("[Media] Unsupported MIME type.");
  }
};
