import { memo } from "react";
import { Icon } from "@iconify/react";
import classNames from "classnames/bind";

import Dropdown from "@/components/common/Dropdown";

import styles from "./Pagination.module.scss";

const cx = classNames.bind(styles);

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions?: number[];
  itemLabel?: string;
  ariaLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  pageSizeOptions = [5, 10, 20],
  itemLabel = "kết quả",
  ariaLabel = "Phân trang",
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endItem = Math.min(currentPage * pageSize, totalItems);

  const safeTotalPages = Math.max(totalPages, 1);

  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  return (
    <div className={cx("wrapper")}>
      <div className={cx("info")}>
        <Dropdown
          align="start"
          offset={6}
          trigger={({ open, toggle }) => (
            <button
              type="button"
              className={cx("page-size-trigger", { open })}
              onClick={toggle}
              aria-label="Số dòng mỗi trang"
              aria-haspopup="listbox"
              aria-expanded={open}
            >
              <span>{pageSize}</span>
            </button>
          )}
        >
          {({ close }) => (
            <div className={cx("page-size-menu")} role="listbox">
              {pageSizeOptions.map((size) => {
                const selected = size === pageSize;

                return (
                  <button
                    key={size}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={cx("page-size-option", { selected })}
                    onClick={() => {
                      onPageSizeChange(size);
                      close();
                    }}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          )}
        </Dropdown>

        <span className={cx("per-page")}>/ trang</span>

        <span className={cx("separator")}>·</span>

        <p className={cx("status")} role="status">
          <strong>
            {startItem}–{endItem}
          </strong>{" "}
          trong {totalItems} {itemLabel}
        </p>
      </div>

      <nav className={cx("pagination")} aria-label={ariaLabel}>
        <span className={cx("page-indicator")}>
          {currentPage} / {safeTotalPages}
        </span>

        <div className={cx("navigation")}>
          <button
            type="button"
            className={cx("button")}
            aria-label="Trang trước"
            disabled={!canGoPrevious}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <Icon icon="lucide:chevron-left" aria-hidden="true" />
          </button>

          <button
            type="button"
            className={cx("button")}
            aria-label="Trang sau"
            disabled={!canGoNext}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <Icon icon="lucide:chevron-right" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
}

export default memo(Pagination);
