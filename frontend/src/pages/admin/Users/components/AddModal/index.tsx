import { useId, useState } from "react";
import classNames from "classnames/bind";
import axios from "axios";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Modal, { ModalAction } from "@/components/feedback/Modal";
import Select, { type SelectOption } from "@/components/common/Select";
import Alert, { type AlertData } from "@/components/feedback/Alert";

import type { Role } from "@/interfaces/user";
import authApi from "@/services/auth";

import styles from "./AddModal.module.scss";

const cx = classNames.bind(styles);

interface AddUserModalProps {
  onClose: () => void;
  onSuccess: (email: string) => void;
}

type FormSubmitHandler = NonNullable<React.ComponentProps<"form">["onSubmit"]>;

const roleOptions: SelectOption<Role>[] = [
  { label: "Học sinh", value: "STUDENT" },
  { label: "Giáo viên", value: "TEACHER" },
  { label: "Quản trị viên", value: "ADMIN" },
];

export default function AddUserModal({
  onClose,
  onSuccess,
}: AddUserModalProps) {
  const id = useId();

  const formId = `${id}-form`;
  const roleId = `${id}-role`;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("STUDENT");
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<AlertData | null>(null);

  const clearAlert = () => {
    setAlert(null);
  };

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();

    if (loading) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      setAlert({
        type: "error",
        title: "Dữ liệu không hợp lệ",
        content: "Vui lòng nhập đầy đủ họ tên và email.",
        duration: 4000,
      });
      return;
    }

    setAlert(null);
    setLoading(true);

    try {
      await authApi.createAccount({
        name: trimmedName,
        email: trimmedEmail,
        role,
      });

      onSuccess(trimmedEmail);
    } catch (error) {
      let message = "Không thể tạo tài khoản. Vui lòng thử lại.";

      if (axios.isAxiosError(error)) {
        const responseMessage = error.response?.data?.message;

        if (typeof responseMessage === "string" && responseMessage.trim()) {
          message = responseMessage;
        }
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }

      setAlert({
        type: "error",
        title: "Tạo tài khoản thất bại",
        content: message,
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      <ModalAction variant="secondary" onClick={onClose} disabled={loading}>
        Hủy
      </ModalAction>

      <ModalAction type="submit" form={formId} disabled={loading}>
        {loading ? (
          <>
            <Icon name="refresh" className={cx("loading-icon")} />
            Đang gửi...
          </>
        ) : (
          <>
            <Icon name="arrowRight" />
            Tạo và gửi email
          </>
        )}
      </ModalAction>
    </>
  );

  return (
    <>
      <Modal
        title="Thêm người dùng"
        description="Tạo tài khoản và gửi liên kết kích hoạt qua email."
        onClose={onClose}
        loading={loading}
        footer={footer}
      >
        <form id={formId} className={cx("form")} onSubmit={handleSubmit}>
          <Input
            label="Họ và tên"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nhập họ và tên"
            maxLength={100}
            autoComplete="name"
            autoFocus
            required
            disabled={loading}
            containerClassName={cx("field")}
          />

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="example@email.com"
            maxLength={255}
            autoComplete="email"
            required
            disabled={loading}
            containerClassName={cx("field")}
          />

          <div className={cx("field")}>
            <label id={roleId}>Vai trò</label>

            <Select<Role>
              options={roleOptions}
              value={role}
              onChange={setRole}
              labelId={roleId}
              placeholder="Chọn vai trò"
              disabled={loading}
              fullWidth
            />
          </div>

          <div className={cx("email-note")}>
            <Icon name="help" aria-hidden="true" />

            <span>
              Người dùng sẽ nhận được email chứa liên kết kích hoạt có thời hạn
              và tự thiết lập mật khẩu.
            </span>
          </div>
        </form>
      </Modal>

      {alert && <Alert alert={alert} clearAlert={clearAlert} />}
    </>
  );
}
