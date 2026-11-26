import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import UserAvatar from "@/components/common/UserAvatar";

import styles from "./PersonalInformation.module.scss";

const cx = classNames.bind(styles);

interface PersonalInformationProps {
  name: string;
  email: string;
  role: string;
  status: string;
  avatarUrl?: string | null;
  hasPendingAvatar: boolean;
  hasUnsavedChanges: boolean;
  onNameChange: (name: string) => void;
  onSave: () => void;
  onChangeAvatar: (file: File) => void;
  isSaving?: boolean;
  isUploadingAvatar?: boolean;
}

const roleLabels: Record<string, string> = {
  ADMIN: "Quản trị viên",
  TEACHER: "Giáo viên",
  STUDENT: "Học sinh",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Ngừng hoạt động",
};

const PersonalInformation = ({
  name,
  email,
  role,
  status,
  avatarUrl,
  hasPendingAvatar,
  hasUnsavedChanges,
  onNameChange,
  onSave,
  onChangeAvatar,
  isSaving = false,
  isUploadingAvatar = false,
}: PersonalInformationProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleSelectAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedMimeTypes.includes(file.type)) {
      onChangeAvatar(file);
      event.target.value = "";
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const newPreviewUrl = URL.createObjectURL(file);

    previewUrlRef.current = newPreviewUrl;
    setPreviewUrl(newPreviewUrl);

    onChangeAvatar(file);

    event.target.value = "";
  };

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  return (
    <section className={cx("section")}>
      {/* Header */}
      <div className={cx("sectionHeader")}>
        <div className={cx("sectionIcon")}>
          <Icon name="user" />
        </div>

        <div>
          <h2>Thông tin cá nhân</h2>
          <p>Cập nhật thông tin cá nhân và ảnh đại diện của bạn.</p>
        </div>
      </div>

      <div className={cx("sectionBody")}>
        {/* Unsaved changes notice */}
        {hasUnsavedChanges && (
          <div className={cx("unsavedNotice")}>
            <Icon name="alertCircle" />

            <span>
              Bạn có thay đổi chưa được lưu. Nhấn "Lưu thay đổi" để áp dụng.
            </span>
          </div>
        )}

        {/* Avatar */}
        <div className={cx("avatarWrapper")}>
          <UserAvatar
            name={name}
            avatarUrl={previewUrl || avatarUrl}
            size={80}
            shape="circle"
            fallback="initials"
          />

          <div className={cx("avatarInfo")}>
            <h3>Ảnh đại diện</h3>

            <p>
              Ảnh đại diện của bạn sẽ hiển thị với giáo viên và các bạn cùng
              lớp.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleSelectAvatar}
            />

            <button
              type="button"
              className={cx("uploadButton")}
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving || isUploadingAvatar}
            >
              <Icon name="upload" />
              {hasPendingAvatar ? "Chọn ảnh khác" : "Đổi ảnh đại diện"}
            </button>
          </div>
        </div>

        {/* Personal information */}
        <div className={cx("formGrid")}>
          <div className={cx("formGroup")}>
            <Input
              label="Họ và tên"
              leftIcon="user"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Nhập họ và tên"
              maxLength={100}
              showCharacterCount={false}
            />
          </div>

          <div className={cx("formGroup")}>
            <Input
              label="Địa chỉ email"
              leftIcon="user"
              rightIcon="key"
              value={email}
              disabled
            />
          </div>

          <div className={cx("formGroup")}>
            <label>Vai trò</label>

            <div className={cx("readonlyField")}>
              <span>{roleLabels[role] ?? role}</span>

              <span className={cx("roleBadge")}>
                {roleLabels[role] ?? role}
              </span>
            </div>
          </div>

          <div className={cx("formGroup")}>
            <label>Trạng thái tài khoản</label>

            <div className={cx("readonlyField")}>
              <span
                className={cx("status", status === "ACTIVE" && "statusActive")}
              >
                <span className={cx("statusDot")} />
                {statusLabels[status] ?? status}
              </span>
            </div>
          </div>
        </div>

        {/* Save */}
        <div className={cx("sectionFooter")}>
          <button
            type="button"
            className={cx("primaryButton")}
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default PersonalInformation;
