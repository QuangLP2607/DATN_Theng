import { useId, useRef, useState, type FormEvent } from "react";
import classNames from "classnames/bind";

import { Icon as IconifyIcon } from "@iconify/react";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Modal, { ModalAction } from "@/components/feedback/Modal";

import subjectApi from "@/services/subject";
import type { Subject } from "@/interfaces/subject";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

import styles from "./SubjectModal.module.scss";

const cx = classNames.bind(styles);

const DEFAULT_ICON = "solar:book-2-linear";

interface SubjectModalProps {
  subject: Subject | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface SubjectFormData {
  code: string;
  title: string;
  description: string;
  icon: string;
}

const INITIAL_FORM: SubjectFormData = {
  code: "",
  title: "",
  description: "",
  icon: DEFAULT_ICON,
};

export default function SubjectModal({
  subject,
  onClose,
  onSuccess,
}: SubjectModalProps) {
  const id = useId();

  const formId = `${id}-form`;
  const iconId = `${id}-icon`;
  const descriptionId = `${id}-description`;

  const isEditing = subject !== null;

  const submittingRef = useRef(false);

  const [form, setForm] = useState<SubjectFormData>(() =>
    subject
      ? {
          code: subject.code,
          title: subject.title,
          description: subject.description ?? "",
          icon: subject.icon || DEFAULT_ICON,
        }
      : INITIAL_FORM,
  );

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // FORM CHANGE
  // ========================================

  const handleChange = (field: keyof SubjectFormData, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: field === "code" ? value.toUpperCase() : value,
    }));

    if (error) {
      setError("");
    }
  };

  // ========================================
  // FORM SUBMIT
  // ========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) return;

    const code = form.code.trim().toUpperCase();
    const title = form.title.trim();
    const icon = form.icon.trim() || DEFAULT_ICON;

    if (!code) {
      setError("Vui lòng nhập mã môn học.");
      return;
    }

    if (!title) {
      setError("Vui lòng nhập tên môn học.");
      return;
    }

    const payload = {
      code,
      title,
      description: form.description.trim() || null,
      icon,
    };

    submittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      if (isEditing) {
        await subjectApi.updateSubject(subject.id, payload);
      } else {
        await subjectApi.createSubject(payload);
      }

      setForm((prev) => ({
        ...prev,
        code,
        title,
        icon,
      }));

      setSuccess(true);
      onSuccess();
    } catch (err) {
      setError(
        getApiErrorMessage(err, {
          fallback: isEditing
            ? "Không thể cập nhật môn học. Vui lòng thử lại."
            : "Không thể tạo môn học. Vui lòng thử lại.",
        }),
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  // ========================================
  // MODAL CONTENT
  // ========================================

  const modalTitle = isEditing ? "Chỉnh sửa môn học" : "Thêm môn học";

  const modalDescription = isEditing
    ? "Cập nhật thông tin môn học."
    : "Nhập thông tin để tạo môn học mới.";

  const successTitle = isEditing
    ? "Cập nhật môn học thành công"
    : "Tạo môn học thành công";

  const successDescription = isEditing
    ? "Thông tin môn học đã được cập nhật."
    : "Môn học mới đã được thêm vào hệ thống.";

  // ========================================
  // MODAL FOOTER
  // ========================================

  const footer = success ? (
    <ModalAction onClick={onClose}>Hoàn tất</ModalAction>
  ) : (
    <>
      <ModalAction variant="secondary" onClick={onClose} disabled={loading}>
        Hủy
      </ModalAction>

      <ModalAction type="submit" form={formId} disabled={loading}>
        {loading ? (
          <>
            <Icon name="refresh" className={cx("loading-icon")} />
            {isEditing ? "Đang cập nhật..." : "Đang tạo..."}
          </>
        ) : (
          <>
            <Icon name={isEditing ? "edit" : "plus"} />
            {isEditing ? "Cập nhật" : "Tạo môn học"}
          </>
        )}
      </ModalAction>
    </>
  );

  // ========================================
  // SUCCESS CONTENT
  // ========================================

  const successContent = (
    <div className={cx("success-content")}>
      <div className={cx("success-icon")}>
        <Icon name="success" />
      </div>

      <p>
        Môn học <strong>{form.title}</strong> ({form.code}) đã được
        {isEditing ? " cập nhật" : " tạo"} thành công.
      </p>
    </div>
  );

  return (
    <Modal
      title={modalTitle}
      description={modalDescription}
      onClose={onClose}
      loading={loading}
      success={success}
      successTitle={successTitle}
      successDescription={successDescription}
      successContent={successContent}
      footer={footer}
    >
      <form id={formId} className={cx("form")} onSubmit={handleSubmit}>
        {/* MÃ MÔN HỌC */}
        <Input
          label="Mã môn học"
          placeholder="Ví dụ: MATH101"
          value={form.code}
          onChange={(event) => handleChange("code", event.target.value)}
          maxLength={20}
          required
          autoFocus
          disabled={loading}
          hint={`${form.code.length}/20 ký tự`}
          containerClassName={cx("field")}
        />

        {/* TÊN MÔN HỌC */}
        <Input
          label="Tên môn học"
          placeholder="Ví dụ: Lập trình ReactJS cơ bản"
          value={form.title}
          onChange={(event) => handleChange("title", event.target.value)}
          maxLength={100}
          required
          disabled={loading}
          hint={`${form.title.length}/100 ký tự`}
          containerClassName={cx("field")}
        />

        {/* ICON */}
        <div className={cx("field")}>
          <label htmlFor={iconId}>Biểu tượng</label>

          <div className={cx("icon-input")}>
            <Input
              id={iconId}
              placeholder="solar:calculator-linear"
              value={form.icon}
              onChange={(event) => handleChange("icon", event.target.value)}
              maxLength={100}
              disabled={loading}
              containerClassName={cx("icon-input-control")}
            />

            <div className={cx("icon-preview")}>
              <IconifyIcon
                icon={form.icon.trim() || DEFAULT_ICON}
                aria-hidden="true"
              />
            </div>
          </div>

          <div className={cx("icon-hint")}>
            <span>Nhập tên icon từ Iconify.</span>

            <a
              href="https://yesicon.app/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Tra cứu icon
              <Icon name="externalLink" />
            </a>
          </div>
        </div>

        {/* MÔ TẢ */}
        <div className={cx("field")}>
          <label htmlFor={descriptionId}>Mô tả</label>

          <textarea
            id={descriptionId}
            placeholder="Nhập mô tả về môn học..."
            value={form.description}
            onChange={(event) =>
              handleChange("description", event.target.value)
            }
            maxLength={255}
            rows={4}
            disabled={loading}
          />

          <span className={cx("hint")}>
            {form.description.length}/255 ký tự
          </span>
        </div>

        {/* ERROR */}
        <div
          className={cx("error-slot", {
            "error-slot--visible": Boolean(error),
          })}
          aria-live="polite"
          aria-atomic="true"
        >
          {error && (
            <div className={cx("error")} role="alert">
              <Icon name="alertCircle" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
