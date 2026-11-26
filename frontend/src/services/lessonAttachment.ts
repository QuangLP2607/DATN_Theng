import axios, { type AxiosProgressEvent } from "axios";

import s3Client from "./s3Client";
import apiClient from "./apiClient";

import type { ApiResponse } from "@/interfaces/common";
import type {
  LessonAttachment,
  LessonAttachmentType,
} from "@/interfaces/lessonAttachment";

export interface GetAttachmentsParams {
  type?: LessonAttachmentType;
}

export interface GetAttachmentsResponse {
  attachments: LessonAttachment[];
}

export interface CreateLinkAttachmentPayload {
  title: string;
  externalUrl: string;
}

export interface UpdateAttachmentPayload {
  title?: string;
  position?: number;
  externalUrl?: string;
}

export interface PresignedPostResponse {
  sessionId: string;
  url: string;
  fields: Record<string, string>;
  expiresAt: string;
}

export interface CreateFileUploadPayload {
  fileName: string;
  mimeType: string;
  size: number;
}

export interface CompleteFileUploadPayload {
  sessionId: string;
}

type UploadProgressCallback = (progress: number) => void;
type UploadProcessingCallback = () => void;

/*
 * ==================== HELPERS ====================
 */

function handleUploadProgress(
  event: AxiosProgressEvent,
  onProgress?: UploadProgressCallback,
): void {
  if (!event.total || !onProgress) return;

  const progress = Math.round((event.loaded * 100) / event.total);

  onProgress(Math.min(progress, 100));
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new axios.CanceledError("Upload canceled");
  }
}

async function uploadToS3(
  upload: PresignedPostResponse,
  file: File,
  onProgress?: UploadProgressCallback,
  signal?: AbortSignal,
): Promise<void> {
  throwIfAborted(signal);

  const formData = new FormData();

  Object.entries(upload.fields).forEach(([key, value]) => {
    formData.append(key, value);
  });

  formData.append("file", file);

  await s3Client.post(upload.url, formData, {
    signal,
    onUploadProgress: (event) => handleUploadProgress(event, onProgress),
  });

  throwIfAborted(signal);
}

/*
 * ==================== API ====================
 */

const lessonAttachmentApi = {
  /*
   * -------------------- GET ATTACHMENTS --------------------
   */

  async getAttachments(
    lessonId: string,
    params?: GetAttachmentsParams,
  ): Promise<LessonAttachment[]> {
    const response = await apiClient.get<ApiResponse<GetAttachmentsResponse>>(
      `/lessons/${lessonId}/attachments`,
      { params },
    );

    const data = response.data.data;

    if (!data || !Array.isArray(data.attachments)) {
      throw new Error("Dữ liệu danh sách tài liệu không hợp lệ.");
    }

    return data.attachments;
  },

  /*
   * -------------------- GET ATTACHMENT BY ID --------------------
   */

  async getAttachmentById(id: string): Promise<LessonAttachment> {
    const response = await apiClient.get<ApiResponse<LessonAttachment>>(
      `/attachments/${id}`,
    );

    return response.data.data!;
  },

  /*
   * -------------------- CREATE FILE ATTACHMENT --------------------
   */

  async createFileAttachment(
    lessonId: string,
    file: File,
    onProgress?: UploadProgressCallback,
    onProcessing?: UploadProcessingCallback,
    signal?: AbortSignal,
  ): Promise<LessonAttachment> {
    throwIfAborted(signal);

    // 1. Request Presigned POST URL.
    const presignResponse = await apiClient.post<
      ApiResponse<PresignedPostResponse>
    >(
      `/lessons/${lessonId}/attachments/file/presign`,
      {
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
      },
      { signal },
    );

    const upload = presignResponse.data.data;

    if (!upload) {
      throw new Error("Không thể tạo URL tải file lên.");
    }

    throwIfAborted(signal);

    // 2. Upload directly to S3.
    await uploadToS3(upload, file, onProgress, signal);

    throwIfAborted(signal);

    // 3. Notify UI that backend is processing the upload.
    onProcessing?.();

    throwIfAborted(signal);

    // 4. Confirm upload with backend.
    const completeResponse = await apiClient.post<
      ApiResponse<LessonAttachment>
    >(
      `/lessons/${lessonId}/attachments/file/complete`,
      {
        sessionId: upload.sessionId,
      },
      { signal },
    );

    const attachment = completeResponse.data.data;

    if (!attachment) {
      throw new Error("Không thể hoàn tất tải tài liệu lên.");
    }

    return attachment;
  },

  /*
   * -------------------- CREATE LINK ATTACHMENT --------------------
   */

  async createLinkAttachment(
    lessonId: string,
    payload: CreateLinkAttachmentPayload,
  ): Promise<LessonAttachment> {
    const response = await apiClient.post<ApiResponse<LessonAttachment>>(
      `/lessons/${lessonId}/attachments/link`,
      payload,
    );

    const data = response.data.data;

    if (!data) {
      throw new Error("Không thể tạo liên kết tài liệu.");
    }

    return data;
  },

  /*
   * -------------------- UPDATE ATTACHMENT --------------------
   */

  async updateAttachment(
    id: string,
    payload: UpdateAttachmentPayload,
  ): Promise<LessonAttachment> {
    const response = await apiClient.patch<ApiResponse<LessonAttachment>>(
      `/attachments/${id}`,
      payload,
    );

    const data = response.data.data;

    if (!data) {
      throw new Error("Không thể cập nhật tài liệu.");
    }

    return data;
  },

  /*
   * -------------------- REPLACE ATTACHMENT FILE --------------------
   */

  async replaceAttachmentFile(
    id: string,
    file: File,
    onProgress?: UploadProgressCallback,
    onProcessing?: UploadProcessingCallback,
    signal?: AbortSignal,
  ): Promise<LessonAttachment> {
    throwIfAborted(signal);

    // 1. Request replacement Presigned POST URL.
    const presignResponse = await apiClient.post<
      ApiResponse<PresignedPostResponse>
    >(
      `/attachments/${id}/file/presign`,
      {
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
      },
      { signal },
    );

    const upload = presignResponse.data.data;

    if (!upload) {
      throw new Error("Không thể tạo URL thay thế file.");
    }

    throwIfAborted(signal);

    // 2. Upload directly to S3.
    await uploadToS3(upload, file, onProgress, signal);

    throwIfAborted(signal);

    // 3. Notify UI that backend is processing the replacement.
    onProcessing?.();

    throwIfAborted(signal);

    // 4. Confirm replacement with backend.
    const completeResponse = await apiClient.post<
      ApiResponse<LessonAttachment>
    >(
      `/attachments/${id}/file/complete`,
      {
        sessionId: upload.sessionId,
      },
      { signal },
    );

    const attachment = completeResponse.data.data;

    if (!attachment) {
      throw new Error("Không thể hoàn tất thay thế file.");
    }

    return attachment;
  },

  /*
   * -------------------- DELETE ATTACHMENT --------------------
   */

  async deleteAttachment(id: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(`/attachments/${id}`);
  },
};

export default lessonAttachmentApi;
