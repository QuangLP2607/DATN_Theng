export interface MediaUploadOptions {
  folder: string;
  fileName: string;
  mimeType: string;
  size: number;
  maxFileSize?: number;
  allowedMimeTypes?: readonly string[];
}

export interface MediaUploadResult {
  storageKey: string;
  url: string;
  fields: Record<string, string>;
  expiresIn: number;
}

export interface MediaFileInfo {
  storageKey: string;
  size: number;
  mimeType: string;
}

export interface MediaSession<T> {
  id: string;
  data: T;
  expiresAt: number;
}

export interface CreateMediaSessionOptions<T> {
  data: T;
  id?: string;
  ttl?: number;
}

export interface VerifyMediaOptions {
  expectedSize?: number;
  expectedMimeType?: string;
}
