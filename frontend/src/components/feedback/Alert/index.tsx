import { useEffect } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";

import styles from "./Alert.module.scss";

const cx = classNames.bind(styles);

export type AlertType = "success" | "error" | "warning";

export interface AlertData {
  title?: string;
  content: string;
  type: AlertType;
  duration?: number;
}

export interface AlertProps {
  alert: AlertData;
  clearAlert: () => void;
}

const iconMap: Record<AlertType, "success" | "alertCircle" | "question"> = {
  success: "success",
  error: "alertCircle",
  warning: "question",
};

export default function Alert({ alert, clearAlert }: AlertProps) {
  const { type, title, content } = alert;
  const duration = alert.duration ?? 3000;

  useEffect(() => {
    const timer = setTimeout(clearAlert, duration);

    return () => clearTimeout(timer);
  }, [alert, clearAlert, duration]);

  return (
    <div
      className={cx("alert", `alert--${type}`, "alert--show")}
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
    >
      <Icon name={iconMap[type]} className={cx("alert__icon")} />

      <div className={cx("alert__wrapper")}>
        {title && <div className={cx("alert__title")}>{title}</div>}

        <p className={cx("alert__content")}>{content}</p>
      </div>

      <button
        className={cx("alert__close")}
        type="button"
        onClick={clearAlert}
        aria-label="Đóng thông báo"
      >
        <Icon name="close" />
      </button>

      <div
        className={cx("alert__progress")}
        style={{ animationDuration: `${duration}ms` }}
      />
    </div>
  );
}
