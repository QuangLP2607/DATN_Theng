import { useId, useState } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Modal, { ModalAction } from "@/components/feedback/Modal";
import Alert, { type AlertData } from "@/components/feedback/Alert";

import type { User } from "@/interfaces/user";
import userApi from "@/services/users";

import styles from "./EditModal.module.scss";

const cx = classNames.bind(styles);

interface EditModalProps {
  user: User;
  onClose: () => void;
  onSuccess: () => void;
}

type FormSubmitHandler = NonNullable<React.ComponentProps<"form">["onSubmit"]>;

export default function EditModal({
  user,
  onClose,
  onSuccess,
}: EditModalProps) {
  const id = useId();
  const formId = `${id}-form`;

  const [name, setName] = useState(user.name);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<AlertData | null>(null);

  const clearAlert = () => {
    setAlert(null);
  };

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();

    if (loading) return;

    const trimmedName = name.trim();

    if (!trimmedName) {
      setAlert({
        type: "error",
        title: "Dữ liệu không hợp lệ",
        content: "Vui lòng nhập họ và tên.",
        duration: 4000,
      });
      return;
    }

    if (trimmedName === user.name) return;

    setAlert(null);
    setLoading(true);

    try {
      await userApi.updateUser(user.id, {
        name: trimmedName,
      });

      onSuccess();
      onClose();
    } catch (error) {
      setAlert({
        type: "error",
        title: "Cập nhật thất bại",
        content:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật thông tin người dùng.",
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);

    if (alert) {
      clearAlert();
    }
  };

  const roleLabel =
    user.role === "STUDENT"
      ? "Học sinh"
      : user.role === "TEACHER"
        ? "Giáo viên"
        : "Quản trị viên";

  const footer = (
    <>
      <ModalAction variant="secondary" onClick={onClose} disabled={loading}>
        Hủy
      </ModalAction>

      <ModalAction
        type="submit"
        form={formId}
        disabled={loading || name.trim() === user.name}
      >
        {loading ? (
          <>
            <Icon
              name="refresh"
              className={cx("loading-icon")}
              aria-hidden="true"
            />
            Đang lưu...
          </>
        ) : (
          <>
            <Icon name="success" aria-hidden="true" />
            Lưu thay đổi
          </>
        )}
      </ModalAction>
    </>
  );

  return (
    <>
      <Modal
        title="Chỉnh sửa người dùng"
        description="Cập nhật thông tin người dùng."
        onClose={onClose}
        loading={loading}
        footer={footer}
      >
        <form id={formId} className={cx("form")} onSubmit={handleSubmit}>
          <Input
            label="Họ và tên"
            type="text"
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            placeholder="Nhập họ và tên"
            maxLength={100}
            autoFocus
            autoComplete="name"
            disabled={loading}
            required
            containerClassName={cx("field")}
          />

          <Input
            label="Email"
            type="email"
            value={user.email}
            disabled
            readOnly
            containerClassName={cx("field")}
          />

          <Input
            label="Vai trò"
            type="text"
            value={roleLabel}
            disabled
            readOnly
            containerClassName={cx("field")}
          />
        </form>
      </Modal>

      {alert && <Alert alert={alert} clearAlert={clearAlert} />}
    </>
  );
}
