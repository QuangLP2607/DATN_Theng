import type { MouseEvent } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Modal from "@/components/feedback/Modal";
import type { LessonAttachment } from "@/interfaces/lessonAttachment";

import styles from "./AttachmentPreview.module.scss";

const cx = classNames.bind(styles);

interface AttachmentPreviewProps {
  attachment: LessonAttachment | null;
  onClose: () => void;
}

type PreviewType =
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "office"
  | "unsupported";

function getPreviewType(mimeType: string, fileName: string): PreviewType {
  const mime = mimeType.toLowerCase();
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

  if (
    mime.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "avif"].includes(
      extension,
    )
  ) {
    return "image";
  }

  if (
    mime.startsWith("video/") ||
    ["mp4", "webm", "ogg", "mov", "m4v"].includes(extension)
  ) {
    return "video";
  }

  if (
    mime.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(extension)
  ) {
    return "audio";
  }

  if (mime === "application/pdf" || extension === "pdf") {
    return "pdf";
  }

  if (["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(extension)) {
    return "office";
  }

  return "unsupported";
}

function getOfficeViewerUrl(fileUrl: string): string {
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
}

export default function AttachmentPreview({
  attachment,
  onClose,
}: AttachmentPreviewProps) {
  if (!attachment) return null;

  const fileUrl = attachment.fileUrl;
  const fileName = attachment.fileName ?? "Tài liệu đính kèm";
  const mimeType = attachment.mimeType ?? "";

  const previewType = getPreviewType(mimeType, fileName);

  const handleOpenFile = (event: MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
  };

  return (
    <Modal
      title={attachment.title}
      description={fileName}
      onClose={onClose}
      size="xl"
    >
      {!fileUrl ? (
        <div className={cx("empty")}>
          <Icon name="error" />
          <h3>Không thể xem trước tài liệu</h3>
          <p>Đường dẫn file không tồn tại hoặc đã hết hạn.</p>
        </div>
      ) : (
        <div className={cx("preview")}>
          {previewType === "image" && (
            <div className={cx("image")}>
              <img src={fileUrl} alt={attachment.title} />
            </div>
          )}

          {previewType === "video" && (
            <div className={cx("media")}>
              <video src={fileUrl} controls playsInline>
                Trình duyệt không hỗ trợ phát video.
              </video>
            </div>
          )}

          {previewType === "audio" && (
            <div className={cx("audio")}>
              <Icon name="fileText" />
              <h3>{attachment.title}</h3>
              <audio src={fileUrl} controls>
                Trình duyệt không hỗ trợ phát audio.
              </audio>
            </div>
          )}

          {previewType === "pdf" && (
            <iframe
              className={cx("frame")}
              src={fileUrl}
              title={attachment.title}
            />
          )}

          {previewType === "office" && (
            <iframe
              className={cx("frame")}
              src={getOfficeViewerUrl(fileUrl)}
              title={`Xem trước ${attachment.title}`}
              allowFullScreen
            />
          )}

          {previewType === "unsupported" && (
            <div className={cx("empty")}>
              <Icon name="fileText" />
              <h3>Định dạng chưa hỗ trợ xem trước</h3>
              <p>Bạn có thể mở file trong tab mới hoặc tải file về thiết bị.</p>

              <a
                className={cx("open-link")}
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenFile}
              >
                <Icon name="openExternal" />
                Mở tài liệu
              </a>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
