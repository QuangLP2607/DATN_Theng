import { useId, type FormEvent } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Select, { type SelectOption } from "@/components/common/Select";
import Modal, { ModalAction } from "@/components/feedback/Modal";

import type { LessonType } from "@/interfaces/lesson";

import styles from "./LessonModal.module.scss";

const cx = classNames.bind(styles);

export interface LessonFormValues {
  title: string;
  type: LessonType;
  content: string;
  duration: string;
}

interface LessonModalProps {
  editing: boolean;
  values: LessonFormValues;
  submitting: boolean;
  onChange: (values: LessonFormValues) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const LESSON_TYPES: SelectOption<LessonType>[] = [
  { value: "VIDEO", label: "Video" },
  { value: "PDF", label: "PDF" },
  { value: "SLIDE", label: "Slide" },
  { value: "TEXT", label: "Văn bản" },
];

export default function LessonModal({
  editing,
  values,
  submitting,
  onChange,
  onClose,
  onSubmit,
}: LessonModalProps) {
  const id = useId();
  const formId = `${id}-form`;

  const handleChange = (field: keyof LessonFormValues, value: string) => {
    onChange({
      ...values,
      [field]: value,
    });
  };

  const modalTitle = editing ? "Chỉnh sửa bài học" : "Thêm bài học mới";

  const modalDescription = editing
    ? "Cập nhật thông tin bài học."
    : "Nhập thông tin để tạo bài học mới.";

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
            <Icon name={editing ? "fileCheck" : "plus"} />
            {editing ? "Cập nhật" : "Tạo bài học"}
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
          label="Tên bài học"
          placeholder="Nhập tên bài học..."
          value={values.title}
          onChange={(event) => handleChange("title", event.target.value)}
          hint={`${values.title.length}/255 ký tự`}
          maxLength={255}
          required
          autoFocus
          disabled={submitting}
        />

        <div className={cx("form-row")}>
          <div className={cx("field")}>
            <label>Loại bài học</label>

            <Select<LessonType>
              options={LESSON_TYPES}
              value={values.type}
              onChange={(value) => handleChange("type", value)}
              ariaLabel="Chọn loại bài học"
              leadingIcon="book"
              fullWidth
            />
          </div>

          <Input
            id={`${id}-duration`}
            type="number"
            label="Thời lượng (phút)"
            placeholder="Ví dụ: 15"
            value={values.duration}
            onChange={(event) => handleChange("duration", event.target.value)}
            min={1}
            disabled={submitting}
          />
        </div>

        <div className={cx("field")}>
          <label htmlFor={`${id}-content`}>Nội dung</label>

          <textarea
            id={`${id}-content`}
            placeholder="Nhập nội dung bài học..."
            value={values.content}
            onChange={(event) => handleChange("content", event.target.value)}
            rows={5}
            disabled={submitting}
          />
        </div>
      </form>
    </Modal>
  );
}
