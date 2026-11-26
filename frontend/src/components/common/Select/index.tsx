import { useId, useState } from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";
import Input from "@/components/common/Input";
import Dropdown from "@/components/common/Dropdown";

import styles from "./Select.module.scss";

const cx = classNames.bind(styles);

export interface SelectOption<T extends string | number> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface SelectProps<T extends string | number> {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  error?: string;
  fullWidth?: boolean;
  searchable?: boolean;
  ariaLabel?: string;
  labelId?: string;
  leadingIcon?: string;
  className?: string;
  menuClassName?: string;
}

function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export default function Select<T extends string | number>({
  options,
  value,
  onChange,
  placeholder = "Chọn một giá trị",
  searchPlaceholder = "Tìm kiếm...",
  emptyMessage = "Không tìm thấy kết quả.",
  disabled = false,
  error,
  fullWidth = true,
  searchable = false,
  ariaLabel,
  labelId,
  leadingIcon,
  className,
  menuClassName,
}: SelectProps<T>) {
  const id = useId();

  const [search, setSearch] = useState("");

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions = searchable
    ? options.filter((option) =>
        normalizeText(option.label).includes(normalizeText(search.trim())),
      )
    : options;

  const containerClassName = [cx("container", { fullWidth }), className]
    .filter(Boolean)
    .join(" ");

  const dropdownMenuClassName = [cx("menu"), menuClassName]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClassName}>
      <Dropdown
        align="start"
        offset={6}
        matchTriggerWidth
        trigger={({ open, toggle }) => (
          <button
            className={cx("trigger", {
              open,
              hasError: Boolean(error),
            })}
            type="button"
            onClick={() => {
              if (!open && searchable) {
                setSearch("");
              }

              toggle();
            }}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-labelledby={labelId}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-invalid={Boolean(error)}
          >
            {leadingIcon && (
              <Icon
                className={cx("leading-icon")}
                name={leadingIcon as Parameters<typeof Icon>[0]["name"]}
                aria-hidden="true"
              />
            )}

            <span className={cx("value", { placeholder: !selectedOption })}>
              {selectedOption?.label ?? placeholder}
            </span>

            <Icon
              className={cx("chevron", { rotated: open })}
              name="chevronDown"
              aria-hidden="true"
            />
          </button>
        )}
      >
        {({ close }) => (
          <div
            className={dropdownMenuClassName}
            role="listbox"
            aria-label={ariaLabel}
            aria-labelledby={labelId}
          >
            {searchable && (
              <div className={cx("searchWrapper")}>
                <Input
                  id={`${id}-search`}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                  leftIcon="search"
                  containerClassName={cx("searchInputContainer")}
                  autoComplete="off"
                />
              </div>
            )}

            <div className={cx("options")}>
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => {
                  const selected = option.value === value;

                  return (
                    <button
                      key={String(option.value)}
                      className={cx("option", { selected })}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={option.disabled}
                      onClick={() => {
                        onChange(option.value);
                        setSearch("");
                        close();
                      }}
                    >
                      <span className={cx("optionLabel")}>{option.label}</span>

                      {selected && (
                        <Icon
                          className={cx("checkIcon")}
                          name="check"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              ) : (
                <div className={cx("empty")}>
                  <Icon name="search" aria-hidden="true" />
                  <span>{emptyMessage}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Dropdown>

      {error && (
        <p className={cx("error")} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
