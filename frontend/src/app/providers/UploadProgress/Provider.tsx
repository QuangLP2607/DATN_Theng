import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import UploadProgress from "@/components/feedback/UploadProgress";

import UploadProgressContext from "./Context";

import type { UploadController, UploadItem } from "./Context";

interface UploadProgressProviderProps {
  children: ReactNode;
}

export default function UploadProgressProvider({
  children,
}: UploadProgressProviderProps) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);

  const uploadIdRef = useRef(0);
  const timeoutRefs = useRef<Map<string, number>>(new Map());
  const controllerRefs = useRef<Map<string, AbortController>>(new Map());

  const clearUploadTimeout = useCallback((id: string) => {
    const timeoutId = timeoutRefs.current.get(id);

    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
      timeoutRefs.current.delete(id);
    }
  }, []);

  const removeUpload = useCallback(
    (id: string) => {
      clearUploadTimeout(id);

      // Nếu còn request đang chạy, hủy trước khi xóa thông báo.
      const controller = controllerRefs.current.get(id);

      if (controller && !controller.signal.aborted) {
        controller.abort();
      }

      controllerRefs.current.delete(id);

      setUploads((previous) => previous.filter((item) => item.id !== id));
    },
    [clearUploadTimeout],
  );

  const scheduleRemoval = useCallback(
    (id: string, delay: number) => {
      clearUploadTimeout(id);

      const timeoutId = window.setTimeout(() => {
        timeoutRefs.current.delete(id);
        removeUpload(id);
      }, delay);

      timeoutRefs.current.set(id, timeoutId);
    },
    [clearUploadTimeout, removeUpload],
  );

  const cancelUpload = useCallback(
    (id: string) => {
      const controller = controllerRefs.current.get(id);

      if (!controller || controller.signal.aborted) return;

      // Abort request trước khi cập nhật giao diện.
      controller.abort();
      controllerRefs.current.delete(id);

      clearUploadTimeout(id);

      setUploads((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "cancelled",
                action: "Đã hủy tải lên",
                error: undefined,
              }
            : item,
        ),
      );

      scheduleRemoval(id, 2000);
    },
    [clearUploadTimeout, scheduleRemoval],
  );

  const startUpload = useCallback(
    (file: File, action = "Đang tải file lên S3"): UploadController => {
      const id = `upload-${++uploadIdRef.current}`;
      const controller = new AbortController();

      controllerRefs.current.set(id, controller);

      const upload: UploadItem = {
        id,
        fileName: file.name,
        fileSize: file.size,
        progress: 0,
        status: "uploading",
        action,
      };

      setUploads((previous) => [...previous, upload]);

      const isActive = () => {
        return (
          !controller.signal.aborted &&
          controllerRefs.current.get(id) === controller
        );
      };

      const updateUpload = (callback: (item: UploadItem) => UploadItem) => {
        if (!isActive()) return;

        setUploads((previous) =>
          previous.map((item) => (item.id === id ? callback(item) : item)),
        );
      };

      return {
        signal: controller.signal,

        onProgress: (progress: number) => {
          updateUpload((item) => {
            if (item.status !== "uploading") return item;

            return {
              ...item,
              progress: Math.min(100, Math.max(0, Math.round(progress))),
            };
          });
        },

        processing: () => {
          updateUpload((item) => {
            if (item.status !== "uploading") return item;

            return {
              ...item,
              progress: 100,
              status: "processing",
              action: "Đang xác minh và lưu tài liệu...",
            };
          });
        },

        complete: () => {
          if (!isActive()) return;

          controllerRefs.current.delete(id);

          setUploads((previous) =>
            previous.map((item) =>
              item.id === id
                ? {
                    ...item,
                    progress: 100,
                    status: "success",
                    action: "Tải file thành công",
                    error: undefined,
                  }
                : item,
            ),
          );

          scheduleRemoval(id, 3000);
        },

        fail: (message = "Không thể tải file lên. Vui lòng thử lại.") => {
          if (!isActive()) return;

          controllerRefs.current.delete(id);

          setUploads((previous) =>
            previous.map((item) =>
              item.id === id
                ? {
                    ...item,
                    status: "error",
                    action: "Tải file thất bại",
                    error: message,
                  }
                : item,
            ),
          );
        },
      };
    },
    [scheduleRemoval],
  );

  // Hủy các request còn chạy và dọn timer khi Provider bị unmount.
  useEffect(() => {
    const controllers = controllerRefs.current;
    const timeouts = timeoutRefs.current;

    return () => {
      controllers.forEach((controller) => {
        controller.abort();
      });

      controllers.clear();

      timeouts.forEach((timeoutId) => {
        window.clearTimeout(timeoutId);
      });

      timeouts.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      uploads,
      startUpload,
      cancelUpload,
      removeUpload,
    }),
    [uploads, startUpload, cancelUpload, removeUpload],
  );

  return (
    <UploadProgressContext.Provider value={value}>
      {children}
      <UploadProgress />
    </UploadProgressContext.Provider>
  );
}
