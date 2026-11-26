import { useCallback, useState, type ComponentProps } from "react";
import { Link, useSearchParams } from "react-router-dom";
import classNames from "classnames/bind";

import Alert, { type AlertData } from "@/components/feedback/Alert";
import Input from "@/components/common/Input";
import authApi, { type ActivateAccountPayload } from "@/services/auth";

import Logo from "@/assets/images/logo_text.svg";

import styles from "./ActivateAccount.module.scss";

const cx = classNames.bind(styles);

type ActivationStatus = "idle" | "success";

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;

function ActivateAccount() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<ActivationStatus>("idle");
  const [alert, setAlert] = useState<AlertData | null>(null);

  const clearAlert = useCallback(() => {
    setAlert(null);
  }, []);

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (password !== confirmPassword) {
      setAlert({
        type: "error",
        title: "Xác thực thất bại",
        content: "Mật khẩu xác nhận không khớp.",
      });
      return;
    }

    try {
      setSubmitting(true);
      clearAlert();

      const payload: ActivateAccountPayload = {
        token,
        password,
      };

      await authApi.activateAccount(payload);

      setStatus("success");
      setPassword("");
      setConfirmPassword("");
    } catch (error: unknown) {
      setAlert({
        type: "error",
        title: "Kích hoạt thất bại",
        content:
          error instanceof Error
            ? error.message
            : "Không thể kích hoạt tài khoản. Vui lòng thử lại.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={cx("page")}>
      <section className={cx("card")}>
        <Link to="/" className={cx("brand")}>
          <img src={Logo} alt="EduLearning" />
        </Link>

        {status === "success" ? (
          <div className={cx("result")}>
            <div className={cx("statusIcon", "successIcon")}>
              <span aria-hidden="true">✓</span>
            </div>

            <h1>Kích hoạt thành công!</h1>

            <p>
              Tài khoản của bạn đã được kích hoạt. Bạn có thể đăng nhập bằng mật
              khẩu vừa tạo.
            </p>

            <Link to="/" className={cx("submitButton", "linkButton")}>
              Đến trang đăng nhập
            </Link>
          </div>
        ) : (
          <>
            <div className={cx("statusIcon")}>
              <span aria-hidden="true">✉</span>
            </div>

            <h1>Kích hoạt tài khoản</h1>

            <p className={cx("description")}>
              Tạo mật khẩu để hoàn tất việc kích hoạt tài khoản EduLearning của
              bạn.
            </p>

            {!token && (
              <Alert
                alert={{
                  type: "error",
                  title: "Liên kết không hợp lệ",
                  content:
                    "Liên kết không có mã kích hoạt. Vui lòng mở lại đường dẫn trong email.",
                  duration: 5000,
                }}
                clearAlert={() => {}}
              />
            )}

            <form onSubmit={handleSubmit} className={cx("form")}>
              <Input
                id="password"
                label="Mật khẩu mới"
                type="password"
                autoComplete="new-password"
                placeholder="Nhập mật khẩu mới"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearAlert();
                }}
                minLength={6}
                required
                disabled={submitting || !token}
                hint="Mật khẩu tối thiểu 6 ký tự."
              />

              <Input
                id="confirmPassword"
                label="Xác nhận mật khẩu"
                type="password"
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearAlert();
                }}
                required
                disabled={submitting || !token}
              />

              <button
                type="submit"
                className={cx("submitButton")}
                disabled={submitting || !token}
              >
                {submitting ? "Đang kích hoạt..." : "Kích hoạt tài khoản"}
              </button>
            </form>

            <div className={cx("footer")}>
              Đã có tài khoản? <Link to="/">Đăng nhập</Link>
            </div>
          </>
        )}
      </section>

      {alert && <Alert alert={alert} clearAlert={clearAlert} />}

      <p className={cx("copyright")}>
        © {new Date().getFullYear()} EduLearning
      </p>
    </main>
  );
}

export default ActivateAccount;
