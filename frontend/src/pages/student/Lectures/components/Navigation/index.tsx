import classNames from "classnames/bind";
import { Icon } from "@iconify/react";

import styles from "./Navigation.module.scss";

const cx = classNames.bind(styles);

interface NavigationProps {
  previousTitle?: string;
  nextTitle?: string;
  current: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}

export default function Navigation({
  previousTitle,
  nextTitle,
  current,
  total,
  onPrevious,
  onNext,
}: NavigationProps) {
  return (
    <footer className={cx("lesson-navigation")}>
      <button
        type="button"
        className={cx("navigation-button", "previous")}
        disabled={!previousTitle}
        onClick={onPrevious}
      >
        <Icon icon="solar:arrow-left-linear" />

        <span className={cx("navigation-info")}>
          <small>Bài trước</small>
          <strong>{previousTitle ?? "Bài đầu tiên"}</strong>
        </span>
      </button>

      <span className={cx("lesson-counter")}>
        <span>{current}</span>
        <span className={cx("counter-divider")}>/</span>
        {total}
      </span>

      <button
        type="button"
        className={cx("navigation-button", "next")}
        disabled={!nextTitle}
        onClick={onNext}
      >
        <span className={cx("navigation-info")}>
          <small>Bài tiếp theo</small>
          <strong>{nextTitle ?? "Đã hoàn thành"}</strong>
        </span>

        <Icon icon="solar:arrow-right-linear" />
      </button>
    </footer>
  );
}
