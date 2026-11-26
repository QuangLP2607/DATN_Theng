import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import useUploadProgress from "@/app/providers/UploadProgress/use";

import styles from "./UploadProgress.module.scss";

const cx = classNames.bind(styles);

function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getUploadErrorMessage(error: string): string {
  if (!error) {
    return "Tải file thất bại. Vui lòng thử lại.";
  }

  if (error.includes("Network Error")) {
    return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.";
  }

  const statusMatch = error.match(/status code (\d+)/i);
  const status = statusMatch ? Number(statusMatch[1]) : null;

  switch (status) {
    case 400:
      return "Thông tin file không hợp lệ hoặc định dạng file không được hỗ trợ.";
    case 401:
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    case 403:
      return "Bạn không có quyền tải file này lên.";
    case 404:
      return "Không tìm thấy tài nguyên cần tải lên.";
    case 413:
      return "File vượt quá dung lượng cho phép.";
    case 415:
      return "Định dạng file này chưa được hỗ trợ.";
    case 429:
      return "Bạn thao tác quá nhanh. Vui lòng thử lại sau.";
    case 500:
    case 502:
    case 503:
    case 504:
      return "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.";
    default:
      return error;
  }
}

export default function UploadProgress() {
  const { uploads, cancelUpload } = useUploadProgress();

  if (uploads.length === 0) return null;

  return (
    <div className={cx("upload-list")}>
      {uploads.map((upload) => {
        const isUploading = upload.status === "uploading";
        const isProcessing = upload.status === "processing";
        const isSuccess = upload.status === "success";
        const isError = upload.status === "error";
        const isCancelled = upload.status === "cancelled";
        const isActive = isUploading || isProcessing;

        return (
          <div key={upload.id} className={cx("upload-card")}>
            <div className={cx("upload-icon", `upload-icon--${upload.status}`)}>
              {isUploading ? (
                <Icon name="upload" />
              ) : isProcessing ? (
                <Icon name="refresh" className={cx("upload-spinner")} />
              ) : isSuccess ? (
                <Icon name="success" />
              ) : isCancelled ? (
                <Icon name="close" />
              ) : (
                <Icon name="alertCircle" />
              )}
            </div>

            <div className={cx("upload-content")}>
              <div className={cx("upload-header")}>
                <div className={cx("upload-info")}>
                  <span className={cx("upload-name")} title={upload.fileName}>
                    {upload.fileName}
                  </span>

                  <span className={cx("upload-meta")}>
                    {formatFileSize(upload.fileSize)}
                    {isUploading && ` · ${upload.progress}%`}
                    {isProcessing && " · Đang xử lý"}
                  </span>
                </div>

                {isActive && (
                  <button
                    type="button"
                    className={cx("upload-close")}
                    onClick={() => cancelUpload(upload.id)}
                    aria-label="Hủy tải file"
                  >
                    <Icon name="close" />
                  </button>
                )}
              </div>

              <div className={cx("upload-action")}>
                {isCancelled ? "Đã hủy tải lên" : upload.action}
              </div>

              {isActive && (
                <div
                  className={cx("progress-track")}
                  role="progressbar"
                  aria-label={`Tiến trình tải ${upload.fileName}`}
                  aria-valuenow={upload.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={
                    isProcessing
                      ? "Đã upload, đang chờ backend xử lý"
                      : `${upload.progress}%`
                  }
                >
                  <div
                    className={cx("progress-bar", {
                      "progress-bar--processing": isProcessing,
                    })}
                    style={
                      isProcessing
                        ? undefined
                        : { width: `${upload.progress}%` }
                    }
                  />
                </div>
              )}

              {isError && upload.error && (
                <div className={cx("upload-error")}>
                  {getUploadErrorMessage(upload.error)}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
