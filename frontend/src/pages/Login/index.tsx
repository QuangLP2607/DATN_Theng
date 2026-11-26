import { useRef, useState } from "react";
import classNames from "classnames/bind";

import LoginIntro from "./components/LoginIntro";
import LoginForm from "./components/LoginForm";

import authApi from "@/services/auth";
import type { SignInPayload } from "@/services/auth";
import { useAuth } from "@/app/providers/Auth/useAuth";
import Alert, { type AlertData } from "@/components/feedback/Alert";

import type { Role } from "@/interfaces/user";

import styles from "./Login.module.scss";

const cx = classNames.bind(styles);

export default function LoginPage() {
  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState<Role>("STUDENT");
  const [alert, setAlert] = useState<AlertData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submittingRef = useRef(false);

  const clearAlert = () => setAlert(null);

  const handleRoleChange = (role: Role) => {
    setSelectedRole(role);
    clearAlert();
  };

  const handleLogin = async (
    credentials: Pick<SignInPayload, "email" | "password">,
  ) => {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setIsLoading(true);
    clearAlert();

    try {
      const response = await authApi.signIn({
        ...credentials,
        role: selectedRole,
      });

      await login(response.accessToken);
    } catch (error) {
      setAlert({
        type: "error",
        title: "Đăng nhập thất bại",
        content:
          error instanceof Error
            ? error.message
            : "Đăng nhập thất bại. Vui lòng thử lại.",
        duration: 3000,
      });
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <main className={cx("login-page")}>
      <div className={cx("container")}>
        <LoginIntro />

        <LoginForm
          selectedRole={selectedRole}
          onRoleChange={handleRoleChange}
          onLogin={handleLogin}
          isLoading={isLoading}
        />
      </div>

      {alert && <Alert alert={alert} clearAlert={clearAlert} />}
    </main>
  );
}
