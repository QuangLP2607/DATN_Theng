import type { ChangeEvent } from "react";
import classNames from "classnames/bind";

import Icon, { type IconName } from "@/components/common/Icon";

import type { LessonAttachment } from "@/interfaces/lessonAttachment";
import type { LessonDetail, LessonType } from "@/interfaces/lesson";

import styles from "./LessonPanel.module.scss";

const cx = classNames.bind(styles);

interface LessonPanelProps {
  selectedLesson: LessonDetail | null;
  submitting: boolean;
  lessonTypeIcons: Record<LessonType, IconName>;
  getLessonTypeLabel: (type: LessonType) => string;
  getStatusLabel: (status: string) => string;
  formatFileSize: (size: number | null) => string;
  onClose: () => void;
  onUploadFile: (event: ChangeEvent<HTMLInputElement>) => void;
  onCreateLink: () => void;
  onPreviewAttachment: (attachment: LessonAttachment) => void;
  onEditAttachment: (attachment: LessonAttachment) => void;
  onReplaceFile: (attachment: LessonAttachment, file: File) => void;
  onDeleteAttachment: (attachment: LessonAttachment) => void;
}

export default function LessonPanel({
  selectedLesson,
  submitting,
  lessonTypeIcons,
  getLessonTypeLabel,
  getStatusLabel,
  formatFileSize,
  onClose,
  onUploadFile,
  onCreateLink,
  onPreviewAttachment,
  onEditAttachment,
  onReplaceFile,
  onDeleteAttachment,
}: LessonPanelProps) {
  return (
    <aside className={cx("lesson-panel")}>
      {!selectedLesson ? (
        <div className={cx("lesson-placeholder")}>
          <div>
            <Icon name="file" />
          </div>
          <h3>Chi tiết bài học</h3>
          <p>Chọn một bài học để xem nội dung và quản lý tài liệu.</p>
        </div>
      ) : (
        <>
          <div className={cx("lesson-panel__header")}>
            <div>
              <span className={cx("panel-eyebrow")}>BÀI HỌC</span>
              <h2>{selectedLesson.title}</h2>
            </div>

            <button
              type="button"
              aria-label="Đóng chi tiết bài học"
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </div>

          <div className={cx("lesson-summary")}>
            <span>
              <Icon name={lessonTypeIcons[selectedLesson.type]} />
              {getLessonTypeLabel(selectedLesson.type)}
            </span>

            {selectedLesson.duration !== null && (
              <span>
                <Icon name="time" />
                {selectedLesson.duration} phút
              </span>
            )}

            <span
              className={cx(
                "status",
                `status--${selectedLesson.status.toLowerCase()}`,
              )}
            >
              {getStatusLabel(selectedLesson.status)}
            </span>
          </div>

          {selectedLesson.content && (
            <div className={cx("lesson-content")}>
              <h3>Nội dung</h3>
              <p>{selectedLesson.content}</p>
            </div>
          )}

          <div className={cx("attachment-section")}>
            <div className={cx("attachment-heading")}>
              <div>
                <h3>Tài liệu bài học</h3>
                <p>{selectedLesson.attachments.length} tài liệu</p>
              </div>
            </div>

            <div className={cx("attachment-actions")}>
              <label
                className={cx("button", "button--outline", {
                  "button--disabled": submitting,
                })}
              >
                <Icon name="upload" />
                Tải file lên
                <input
                  type="file"
                  hidden
                  disabled={submitting}
                  onChange={(event) => void onUploadFile(event)}
                />
              </label>

              <button
                type="button"
                className={cx("button", "button--outline")}
                onClick={onCreateLink}
              >
                <Icon name="link" />
                Thêm liên kết
              </button>
            </div>

            {selectedLesson.attachments.length === 0 ? (
              <div className={cx("attachment-empty")}>
                <Icon name="attachment" />
                <p>Chưa có tài liệu đính kèm.</p>
              </div>
            ) : (
              <div className={cx("attachment-list")}>
                {selectedLesson.attachments.map((attachment) => (
                  <div className={cx("attachment")} key={attachment.id}>
                    <div className={cx("attachment__icon")}>
                      <Icon
                        name={attachment.type === "FILE" ? "fileText" : "link"}
                      />
                    </div>

                    <div className={cx("attachment__info")}>
                      <strong title={attachment.title}>
                        {attachment.title}
                      </strong>

                      <small title={attachment.fileName ?? undefined}>
                        {attachment.type === "FILE"
                          ? `${attachment.fileName ?? "Tệp đính kèm"} · ${formatFileSize(attachment.size)}`
                          : "Liên kết bên ngoài"}
                      </small>
                    </div>

                    <div className={cx("attachment__actions")}>
                      {attachment.type === "FILE" && (
                        <>
                          <button
                            type="button"
                            title="Xem trước tài liệu"
                            aria-label="Xem trước tài liệu"
                            onClick={() => onPreviewAttachment(attachment)}
                          >
                            <Icon name="showPassword" />
                          </button>

                          <label
                            title="Thay thế file"
                            className={cx("replace-file")}
                          >
                            <Icon name="refresh" />
                            <input
                              type="file"
                              hidden
                              disabled={submitting}
                              onChange={(event) => {
                                const file = event.target.files?.[0];

                                if (file) {
                                  void onReplaceFile(attachment, file);
                                }

                                event.target.value = "";
                              }}
                            />
                          </label>
                        </>
                      )}

                      {attachment.type === "LINK" && attachment.externalUrl && (
                        <a
                          href={attachment.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Mở liên kết"
                          aria-label="Mở liên kết"
                        >
                          <Icon name="openExternal" />
                        </a>
                      )}

                      <button
                        type="button"
                        title="Sửa tên tài liệu"
                        aria-label="Sửa tên tài liệu"
                        onClick={() => onEditAttachment(attachment)}
                      >
                        <Icon name="edit" />
                      </button>

                      <button
                        type="button"
                        title="Xóa tài liệu"
                        aria-label="Xóa tài liệu"
                        onClick={() => void onDeleteAttachment(attachment)}
                      >
                        <Icon name="delete" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
