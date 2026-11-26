import { useId, type FormEvent } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Modal, { ModalAction } from "@/components/feedback/Modal";

import styles from "./ChapterModal.module.scss";

const cx = classNames.bind(styles);

export interface ChapterFormValues {
  title: string;
  description: string;
}

interface ChapterModalProps {
  editing: boolean;
  values: ChapterFormValues;
  submitting: boolean;
  onChange: (values: ChapterFormValues) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function ChapterModal({
  editing,
  values,
  submitting,
  onChange,
  onClose,
  onSubmit,
}: ChapterModalProps) {
  const id = useId();
  const formId = `${id}-form`;

  const handleChange = (field: keyof ChapterFormValues, value: string) => {
    onChange({
      ...values,
      [field]: value,
    });
  };

  const modalTitle = editing ? "Chỉnh sửa chương" : "Thêm chương mới";

  const modalDescription = editing
    ? "Cập nhật thông tin chương học."
    : "Nhập thông tin để tạo chương mới.";

  const footer = (
    <>
      <ModalAction variant="secondary" onClick={onClose} disabled={submitting}>
        Hủy
      </ModalAction>

      <ModalAction type="submit" form={formId} disabled={submitting}>
        {submitting ? (
          <>
            <Icon name="refresh" className={cx("loading-icon")} />
            {editing ? "Đang cập nhật..." : "Đang tạo..."}
          </>
        ) : (
          <>
            <Icon name={editing ? "fileCheck" : "add"} />
            {editing ? "Cập nhật" : "Tạo chương"}
          </>
        )}
      </ModalAction>
    </>
  );

  return (
    <Modal
      title={modalTitle}
      description={modalDescription}
      onClose={onClose}
      loading={submitting}
      footer={footer}
    >
      <form id={formId} className={cx("form")} onSubmit={onSubmit}>
        <Input
          id={`${id}-title`}
          label="Tên chương"
          placeholder="Nhập tên chương..."
          value={values.title}
          onChange={(event) => handleChange("title", event.target.value)}
          hint={`${values.title.length}/255 ký tự`}
          maxLength={255}
          required
          autoFocus
          disabled={submitting}
        />

        <div className={cx("field")}>
          <label htmlFor={`${id}-description`}>Mô tả</label>

          <textarea
            id={`${id}-description`}
            placeholder="Nhập mô tả chương..."
            value={values.description}
            onChange={(event) =>
              handleChange("description", event.target.value)
            }
            rows={4}
            disabled={submitting}
          />
        </div>
      </form>
    </Modal>
  );
}
