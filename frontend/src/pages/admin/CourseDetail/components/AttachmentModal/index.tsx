import { useId, type FormEvent } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Modal, { ModalAction } from "@/components/feedback/Modal";

import styles from "./AttachmentModal.module.scss";

const cx = classNames.bind(styles);

export type AttachmentModalType = "link" | "attachment" | null;

interface AttachmentModalProps {
  type: AttachmentModalType;
  linkTitle: string;
  linkUrl: string;
  attachmentTitle: string;
  submitting: boolean;
  onLinkTitleChange: (value: string) => void;
  onLinkUrlChange: (value: string) => void;
  onAttachmentTitleChange: (value: string) => void;
  onSaveLink: () => void;
  onSaveAttachment: () => void;
  onClose: () => void;
}

export default function AttachmentModal({
  type,
  linkTitle,
  linkUrl,
  attachmentTitle,
  submitting,
  onLinkTitleChange,
  onLinkUrlChange,
  onAttachmentTitleChange,
  onSaveLink,
  onSaveAttachment,
  onClose,
}: AttachmentModalProps) {
  const id = useId();
  const formId = `${id}-form`;

  if (!type) return null;

  const isLinkModal = type === "link";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    if (isLinkModal) {
      onSaveLink();
      return;
    }

    onSaveAttachment();
  };

  const title = isLinkModal ? "Thêm liên kết" : "Đổi tên tài liệu";

  const description = isLinkModal
    ? "Thêm liên kết bên ngoài vào bài học."
    : "Cập nhật tên hiển thị của tài liệu.";

  const footer = (
    <>
      <ModalAction variant="secondary" onClick={onClose} disabled={submitting}>
        Hủy
      </ModalAction>

      <ModalAction type="submit" form={formId} disabled={submitting}>
        {submitting ? (
          <>
            <Icon name="refresh" className={cx("loading-icon")} />
            Đang lưu...
          </>
        ) : (
          <>
            <Icon name="success" />
            Lưu thay đổi
          </>
        )}
      </ModalAction>
    </>
  );

  return (
    <Modal
      title={title}
      description={description}
      onClose={onClose}
      loading={submitting}
      footer={footer}
    >
      <form id={formId} className={cx("form")} onSubmit={handleSubmit}>
        {isLinkModal ? (
          <>
            <Input
              id={`${id}-link-title`}
              label="Tên liên kết"
              placeholder="Nhập tên liên kết"
              value={linkTitle}
              onChange={(event) => onLinkTitleChange(event.target.value)}
              maxLength={255}
              required
              disabled={submitting}
            />

            <Input
              id={`${id}-link-url`}
              type="url"
              label="Đường dẫn"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(event) => onLinkUrlChange(event.target.value)}
              required
              disabled={submitting}
            />
          </>
        ) : (
          <Input
            id={`${id}-attachment-title`}
            label="Tên tài liệu"
            placeholder="Nhập tên tài liệu"
            value={attachmentTitle}
            onChange={(event) => onAttachmentTitleChange(event.target.value)}
            maxLength={255}
            required
            disabled={submitting}
          />
        )}
      </form>
    </Modal>
  );
}
