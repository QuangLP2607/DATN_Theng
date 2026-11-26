import classNames from "classnames/bind";
import type { FormEvent } from "react";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";

import styles from "./Security.module.scss";

const cx = classNames.bind(styles);

interface SecurityProps {
  email: string;
  isEmailVerified: boolean;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onChangePassword: () => void;
  isSaving?: boolean;
}

const Security = ({
  email,
  isEmailVerified,
  currentPassword,
  newPassword,
  confirmPassword,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onChangePassword,
  isSaving = false,
}: SecurityProps) => {
  const isPasswordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPasswordMismatch || isSaving) {
      return;
    }

    onChangePassword();
  };

  return (
    <section className={cx("section")}>
      <div className={cx("sectionHeader")}>
        <div className={cx("sectionIcon")}>
          <Icon name="key" />
        </div>

        <div>
          <h2>Security</h2>
          <p>Manage your account security and password.</p>
        </div>
      </div>

      <div className={cx("sectionBody")}>
        {/* Email verification */}
        <div className={cx("verificationRow")}>
          <div className={cx("verificationInfo")}>
            <div className={cx("verificationIcon")}>
              <Icon name="success" />
            </div>

            <div>
              <h3>Email verification</h3>
              <p>{email}</p>
            </div>
          </div>

          <span
            className={cx("verificationBadge", {
              verified: isEmailVerified,
              unverified: !isEmailVerified,
            })}
          >
            <Icon name={isEmailVerified ? "success" : "alertCircle"} />
            {isEmailVerified ? "Verified" : "Unverified"}
          </span>
        </div>

        {/* Change password */}
        <div className={cx("passwordSection")}>
          <div className={cx("passwordHeading")}>
            <h3>Change password</h3>
            <p>Choose a strong password to keep your account secure.</p>
          </div>

          <form className={cx("passwordForm")} onSubmit={handleSubmit}>
            <Input
              label="Current password"
              type="password"
              leftIcon="key"
              value={currentPassword}
              onChange={(event) => onCurrentPasswordChange(event.target.value)}
              placeholder="Enter current password"
              required
            />

            <Input
              label="New password"
              type="password"
              leftIcon="key"
              value={newPassword}
              onChange={(event) => onNewPasswordChange(event.target.value)}
              placeholder="Enter new password"
              minLength={8}
              required
            />

            <Input
              label="Confirm new password"
              type="password"
              leftIcon="key"
              value={confirmPassword}
              onChange={(event) => onConfirmPasswordChange(event.target.value)}
              placeholder="Confirm new password"
              minLength={8}
              error={isPasswordMismatch ? "Passwords do not match." : undefined}
              required
            />

            <div className={cx("passwordFooter")}>
              <span className={cx("passwordHint")}>
                <Icon name="alertCircle" />
                Password must be at least 8 characters.
              </span>

              <button
                type="submit"
                className={cx("primaryButton")}
                disabled={isSaving || isPasswordMismatch}
              >
                {isSaving ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Security;
