import { useState } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";

import styles from "./UserAvatar.module.scss";

const cx = classNames.bind(styles);

type UserRole = "STUDENT" | "TEACHER" | "ADMIN";

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  role?: UserRole;
  size?: number;
  shape?: "square" | "circle";
  fallback?: "initials" | "icon";
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "U";

  const words = name.trim().split(/\s+/);

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export default function UserAvatar({
  name,
  avatarUrl,
  role,
  size = 32,
  shape = "circle",
  fallback = "initials",
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const fontSize = Math.max(size * 0.38, 10);

  const handleImageError = () => {
    if (avatarUrl) {
      setFailedUrl(avatarUrl);
    }
  };

  return (
    <span
      className={cx("avatar", `avatar--${shape}`, {
        [`avatar--${role?.toLowerCase()}`]: role,
      })}
      style={{ width: size, height: size, fontSize }}
      role="img"
      aria-label={`Ảnh đại diện của ${name?.trim() || "người dùng"}`}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt=""
          className={cx("avatar-image")}
          onError={handleImageError}
        />
      ) : fallback === "initials" ? (
        <span className={cx("avatar-initials")}>{getInitials(name)}</span>
      ) : (
        <Icon name="user" className={cx("avatar-icon")} />
      )}
    </span>
  );
}
