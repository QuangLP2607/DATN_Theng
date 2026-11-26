import { createContext } from "react";

export type UploadStatus =
  | "uploading"
  | "processing"
  | "success"
  | "error"
  | "cancelled";

export interface UploadItem {
  id: string;
  fileName: string;
  fileSize: number;
  progress: number;
  status: UploadStatus;
  action: string;
  error?: string;
}

export interface UploadController {
  signal: AbortSignal;
  onProgress: (progress: number) => void;
  processing: () => void;
  complete: () => void;
  fail: (message?: string) => void;
}

interface UploadProgressContextValue {
  uploads: UploadItem[];
  startUpload: (file: File, action?: string) => UploadController;
  cancelUpload: (id: string) => void;
  removeUpload: (id: string) => void;
}

const UploadProgressContext = createContext<UploadProgressContextValue | null>(
  null,
);

export default UploadProgressContext;
