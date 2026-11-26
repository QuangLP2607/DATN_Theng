import { useState, type ComponentProps } from "react";
import classNames from "classnames/bind";

import Icon, { type IconName } from "@/components/common/Icon";
import Input from "@/components/common/Input";

import type { SignInPayload } from "@/services/auth";
import type { Role } from "@/interfaces/user";

import styles from "./LoginForm.module.scss";

const cx = classNames.bind(styles);

interface LoginFormProps {
  selectedRole: Role;
  onRoleChange: (role: Role) => void;
  onLogin: (credentials: Pick<SignInPayload, "email" | "password">) => void;
  isLoading: boolean;
}

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;

interface RoleOption {
  value: Role;
  label: string;
  icon: IconName;
  title: string;
  description: string;
}

const roles: RoleOption[] = [
  {
    value: "STUDENT",
    label: "Học sinh",
    icon: "graduation",
    title: "Chào mừng bạn trở lại",
    description: "Đăng nhập để tiếp tục lớp học và theo dõi tiến độ của bạn.",
  },
  {
    value: "TEACHER",
    label: "Giáo viên",
    icon: "book",
    title: "Cổng thông tin giáo viên",
    description: "Quản lý lớp học, nội dung giảng dạy và kết quả học tập.",
  },
  {
    value: "ADMIN",
    label: "Quản trị",
    icon: "settings",
    title: "Quản trị hệ thống",
    description: "Đăng nhập bằng tài khoản quản trị được nhà trường cấp.",
  },
];

export default function LoginForm({
  selectedRole,
  onRoleChange,
  onLogin,
  isLoading,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const activeRole = roles.find((role) => role.value === selectedRole)!;

  const handleSubmit: FormSubmitHandler = (event) => {
    event.preventDefault();

    if (isLoading) return;

    onLogin({
      email: email.trim(),
      password,
    });
  };

  return (
    <section className={cx("login-form")}>
      <header className={cx("login-form__header")}>
        <h2 className={cx("login-form__title")}>{activeRole.title}</h2>
        <p className={cx("login-form__subtitle")}>{activeRole.description}</p>
      </header>

      <div
        className={cx("login-form__role-selector")}
        role="group"
        aria-label="Chọn vai trò đăng nhập"
      >
        {roles.map((role) => (
          <button
            key={role.value}
            type="button"
            className={cx("login-form__role-option", {
              "login-form__role-option--active": selectedRole === role.value,
            })}
            aria-pressed={selectedRole === role.value}
            onClick={() => onRoleChange(role.value)}
            disabled={isLoading}
          >
            <Icon name={role.icon} />
            <span>{role.label}</span>
          </button>
        ))}
      </div>

      <form className={cx("login-form__form")} onSubmit={handleSubmit}>
        <Input
          id="login-email"
          label="Email"
          type="email"
          name="email"
          placeholder="yourname@edu.vn"
          autoComplete="username"
          leftIcon="user"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isLoading}
          required
          containerClassName={cx("login-form__input")}
        />

        <Input
          id="login-password"
          label="Mật khẩu"
          type="password"
          name="password"
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          leftIcon="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={isLoading}
          required
          containerClassName={cx("login-form__input")}
        />

        <button
          className={cx("login-form__submit-button")}
          type="submit"
          disabled={isLoading}
        >
          <span className={cx("login-form__submit-text")}>
            {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
          </span>

          <span className={cx("login-form__submit-icon")}>
            <Icon name="arrowRight" />
          </span>
        </button>
      </form>

      <footer className={cx("login-form__footer")}>
        Bằng việc đăng nhập, bạn đồng ý tuân thủ quy định sử dụng hệ thống của
        nhà trường.
      </footer>
    </section>
  );
}
