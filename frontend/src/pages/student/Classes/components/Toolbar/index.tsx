import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";

import styles from "./Toolbar.module.scss";

const cx = classNames.bind(styles);

interface ToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
}

export default function Toolbar({ search, onSearchChange }: ToolbarProps) {
  return (
    <div className={cx("wrapper")}>
      <div className={cx("search-wrapper")}>
        <Icon className={cx("search-icon")} name="search" aria-hidden="true" />

        <input
          className={cx("search")}
          type="search"
          placeholder="Tìm kiếm lớp học..."
          aria-label="Tìm kiếm lớp học"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
    </div>
  );
}
