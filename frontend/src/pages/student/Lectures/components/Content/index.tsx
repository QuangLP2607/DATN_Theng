import { useEffect, useState } from "react";
import classNames from "classnames/bind";
import { Icon } from "@iconify/react";

import DataState from "@/components/data-display/DataState";
import lessonAttachmentApi from "@/services/lessonAttachment";

import type { LessonDetail, LessonType } from "@/interfaces/lesson";

import styles from "./Content.module.scss";

const cx = classNames.bind(styles);

interface ContentProps {
  lesson?: LessonDetail;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

type PreviewType =
  | "image"
  | "video"
  | "audio"
  | "pdf"
  | "office"
  | "unsupported";

interface AttachmentUrlState {
  url: string | null;
  loading: boolean;
  error: string | null;
}

interface AttachmentUrlStore {
  lessonId: string | null;
  items: Record<string, AttachmentUrlState>;
}

const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  PDF: "PDF",
  SLIDE: "Slide",
  TEXT: "Văn bản",
};

const INITIAL_ATTACHMENT_STORE: AttachmentUrlStore = {
  lessonId: null,
  items: {},
};

/* ==================== HELPERS ==================== */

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

function getFileName(fileName?: string, url?: string | null): string {
  if (fileName) return fileName;

  if (!url) return "Tài liệu đính kèm";

  try {
    const pathname = new URL(url).pathname;
    const name = pathname.split("/").pop();

    return name ? decodeURIComponent(name) : "Tài liệu đính kèm";
  } catch {
    return "Tài liệu đính kèm";
  }
}

function getAttachmentIcon(previewType: PreviewType): string {
  const icons: Record<PreviewType, string> = {
    image: "solar:gallery-linear",
    video: "solar:videocamera-record-linear",
    audio: "solar:music-note-linear",
    pdf: "solar:file-text-linear",
    office: "solar:document-linear",
    unsupported: "solar:file-linear",
  };

  return icons[previewType];
}

/* ==================== COMPONENT ==================== */

export default function Content({
  lesson,
  loading,
  error,
  onRetry,
}: ContentProps) {
  const [attachmentStore, setAttachmentStore] = useState<AttachmentUrlStore>(
    INITIAL_ATTACHMENT_STORE,
  );

  const [selectedAttachmentId, setSelectedAttachmentId] = useState<
    string | null
  >(null);

  const lessonId = lesson?.id ?? null;

  const attachmentIds =
    lesson?.attachments
      ?.filter((attachment) => !attachment.externalUrl)
      .map((attachment) => attachment.id)
      .join(",") ?? "";

  /* ==================== FETCH ATTACHMENT URL ==================== */

  useEffect(() => {
    if (!lessonId || !attachmentIds) return;

    let cancelled = false;

    const ids = attachmentIds.split(",");

    const fetchUrls = async () => {
      await Promise.all(
        ids.map(async (attachmentId) => {
          try {
            const data =
              await lessonAttachmentApi.getAttachmentById(attachmentId);

            if (cancelled) return;

            setAttachmentStore((previous) => {
              const items =
                previous.lessonId === lessonId ? previous.items : {};

              return {
                lessonId,
                items: {
                  ...items,
                  [attachmentId]: {
                    url: data.fileUrl ?? null,
                    loading: false,
                    error: data.fileUrl
                      ? null
                      : "Không tìm thấy đường dẫn tài liệu.",
                  },
                },
              };
            });
          } catch {
            if (cancelled) return;

            setAttachmentStore((previous) => {
              const items =
                previous.lessonId === lessonId ? previous.items : {};

              return {
                lessonId,
                items: {
                  ...items,
                  [attachmentId]: {
                    url: null,
                    loading: false,
                    error: "Không thể tải đường dẫn tài liệu.",
                  },
                },
              };
            });
          }
        }),
      );
    };

    void fetchUrls();

    return () => {
      cancelled = true;
    };
  }, [lessonId, attachmentIds]);

  /* ==================== RETRY ATTACHMENT ==================== */

  const handleRetryAttachment = async (attachmentId: string) => {
    if (!lessonId) return;

    setAttachmentStore((previous) => {
      const items = previous.lessonId === lessonId ? previous.items : {};

      return {
        lessonId,
        items: {
          ...items,
          [attachmentId]: {
            url: null,
            loading: true,
            error: null,
          },
        },
      };
    });

    try {
      const data = await lessonAttachmentApi.getAttachmentById(attachmentId);

      setAttachmentStore((previous) => {
        if (previous.lessonId !== lessonId) return previous;

        return {
          ...previous,
          items: {
            ...previous.items,
            [attachmentId]: {
              url: data.fileUrl ?? null,
              loading: false,
              error: data.fileUrl ? null : "Không tìm thấy đường dẫn tài liệu.",
            },
          },
        };
      });
    } catch {
      setAttachmentStore((previous) => {
        if (previous.lessonId !== lessonId) return previous;

        return {
          ...previous,
          items: {
            ...previous.items,
            [attachmentId]: {
              url: null,
              loading: false,
              error: "Không thể tải đường dẫn tài liệu.",
            },
          },
        };
      });
    }
  };

  /* ==================== TOGGLE PREVIEW ==================== */

  const handleTogglePreview = (attachmentId: string) => {
    setSelectedAttachmentId((previous) =>
      previous === attachmentId ? null : attachmentId,
    );
  };

  /* ==================== RENDER ==================== */

  const attachmentUrls =
    attachmentStore.lessonId === lessonId ? attachmentStore.items : {};

  return (
    <DataState
      loading={loading}
      hasData={Boolean(lesson)}
      error={error}
      onRetry={onRetry}
      className={cx("lesson-content-state")}
    >
      {lesson && (
        <article className={cx("lesson-content")}>
          {/* Lesson heading */}
          <header className={cx("lesson-heading")}>
            <div className={cx("lesson-heading-info")}>
              <h1>{lesson.title}</h1>
              <span className={cx("lesson-type")}>
                <Icon icon="solar:book-2-linear" />
                {LESSON_TYPE_LABELS[lesson.type]}
              </span>
            </div>

            {lesson.duration && (
              <div className={cx("lesson-duration")}>
                <Icon icon="solar:clock-circle-linear" />
                {lesson.duration} phút
              </div>
            )}
          </header>

          {/* Lesson content */}
          {lesson.content && (
            <div className={cx("lesson-body")}>
              {lesson.type === "VIDEO" ? (
                <div className={cx("video-placeholder")}>
                  <Icon icon="solar:play-circle-linear" />
                  <p>Nội dung video</p>
                  <span>{lesson.content}</span>
                </div>
              ) : (
                <div className={cx("text-content")}>{lesson.content}</div>
              )}
            </div>
          )}

          {/* Attachments */}
          {lesson.attachments?.length > 0 && (
            <section className={cx("attachments")}>
              <div className={cx("attachments-heading")}>
                <h2>
                  <Icon icon="solar:paperclip-linear" />
                  Tài liệu bài giảng
                </h2>

                <span className={cx("attachments-count")}>
                  {lesson.attachments.length} tài liệu
                </span>
              </div>

              <div className={cx("attachment-list")}>
                {lesson.attachments.map((attachment) => {
                  const attachmentState = attachmentUrls[attachment.id];

                  const fileUrl =
                    attachment.externalUrl ?? attachmentState?.url ?? null;

                  const isLoading =
                    !attachment.externalUrl &&
                    (!attachmentState || attachmentState.loading);

                  const fileName = getFileName(attachment.fileName, fileUrl);

                  const previewType = getPreviewType(
                    attachment.mimeType ?? "",
                    fileName,
                  );

                  const isSelected = selectedAttachmentId === attachment.id;

                  return (
                    <div
                      className={cx("attachment-item", {
                        "attachment-item--active": isSelected,
                      })}
                      key={attachment.id}
                    >
                      {/* Attachment row */}
                      <button
                        type="button"
                        className={cx("attachment-row")}
                        onClick={() => handleTogglePreview(attachment.id)}
                        aria-expanded={isSelected}
                      >
                        <span className={cx("attachment-icon")}>
                          <Icon icon={getAttachmentIcon(previewType)} />
                        </span>

                        <span className={cx("attachment-info")}>
                          <span className={cx("attachment-title")}>
                            {attachment.title}
                          </span>
                          <span className={cx("attachment-filename")}>
                            {fileName}
                          </span>
                        </span>

                        <span className={cx("attachment-toggle")}>
                          <Icon
                            icon={
                              isSelected
                                ? "solar:alt-arrow-up-linear"
                                : "solar:alt-arrow-down-linear"
                            }
                          />
                        </span>
                      </button>

                      {/* Preview */}
                      {isSelected && (
                        <div className={cx("attachment-preview")}>
                          {/* Loading */}
                          {isLoading && (
                            <div className={cx("attachment-loading")}>
                              <Icon icon="solar:refresh-linear" />
                              <span>Đang tải tài liệu...</span>
                            </div>
                          )}

                          {/* Error */}
                          {!isLoading &&
                            (attachmentState?.error || !fileUrl) && (
                              <div className={cx("attachment-error")}>
                                <Icon icon="solar:danger-circle-linear" />

                                <span>
                                  {attachmentState?.error ??
                                    "Không tìm thấy đường dẫn tài liệu."}
                                </span>

                                {!attachment.externalUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleRetryAttachment(attachment.id)
                                    }
                                  >
                                    Thử lại
                                  </button>
                                )}
                              </div>
                            )}

                          {/* File Preview */}
                          {!isLoading && !attachmentState?.error && fileUrl && (
                            <div className={cx("preview-content")}>
                              {previewType === "image" && (
                                <div className={cx("image-preview")}>
                                  <img
                                    src={fileUrl}
                                    alt={attachment.title}
                                    loading="lazy"
                                  />
                                </div>
                              )}

                              {previewType === "video" && (
                                <div className={cx("media-preview")}>
                                  <video
                                    src={fileUrl}
                                    controls
                                    playsInline
                                    preload="metadata"
                                  >
                                    Trình duyệt không hỗ trợ phát video.
                                  </video>
                                </div>
                              )}

                              {previewType === "audio" && (
                                <div className={cx("audio-preview")}>
                                  <audio
                                    src={fileUrl}
                                    controls
                                    preload="metadata"
                                  >
                                    Trình duyệt không hỗ trợ phát audio.
                                  </audio>
                                </div>
                              )}

                              {previewType === "pdf" && (
                                <iframe
                                  className={cx("document-frame")}
                                  src={fileUrl}
                                  title={`Xem ${attachment.title}`}
                                  loading="lazy"
                                />
                              )}

                              {previewType === "office" && (
                                <iframe
                                  className={cx("document-frame")}
                                  src={getOfficeViewerUrl(fileUrl)}
                                  title={`Xem ${attachment.title}`}
                                  allowFullScreen
                                  loading="lazy"
                                />
                              )}

                              {previewType === "unsupported" && (
                                <div className={cx("unsupported-preview")}>
                                  <Icon icon="solar:file-download-linear" />

                                  <p>File này chưa hỗ trợ xem trực tiếp.</p>

                                  <a
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    Mở tài liệu
                                    <Icon icon="solar:arrow-up-right-linear" />
                                  </a>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      )}
    </DataState>
  );
}
