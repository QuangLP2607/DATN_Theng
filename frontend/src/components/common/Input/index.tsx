import {
  useId,
  useState,
  type ComponentProps,
  type InputHTMLAttributes,
} from "react";
import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";

import styles from "./Input.module.scss";

const cx = classNames.bind(styles);

type IconName = ComponentProps<typeof Icon>["name"];

export interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: IconName;
  rightIcon?: IconName;
  containerClassName?: string;
  showCharacterCount?: boolean;
}

function Input({
  id,
  label,
  hint,
  error,
  leftIcon,
  rightIcon,
  className,
  containerClassName,
  required,
  disabled,
  readOnly,
  type = "text",
  maxLength,
  showCharacterCount = true,
  value,
  defaultValue,
  onChange,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const [showPassword, setShowPassword] = useState(false);

  const [currentLength, setCurrentLength] = useState(
    () => String(value ?? defaultValue ?? "").length,
  );

  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  const inputValue = value !== undefined ? String(value) : undefined;

  const describedBy =
    [
      ariaDescribedBy,
      hint ? `${inputId}-hint` : undefined,
      error ? `${inputId}-error` : undefined,
      maxLength !== undefined && showCharacterCount
        ? `${inputId}-count`
        : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const handleChange: InputHTMLAttributes<HTMLInputElement>["onChange"] = (
    event,
  ) => {
    setCurrentLength(event.target.value.length);
    onChange?.(event);
  };

  const togglePassword = () => {
    setShowPassword((current) => !current);
  };

  return (
    <div className={cx("container", containerClassName)}>
      {label && (
        <label className={cx("label")} htmlFor={inputId}>
          {label}
          {required && <span className={cx("required")}>*</span>}
        </label>
      )}

      <div
        className={cx("control", {
          hasError: !!error,
          disabled,
          readOnly,
        })}
      >
        {leftIcon && (
          <span className={cx("icon")} aria-hidden="true">
            <Icon name={leftIcon} />
          </span>
        )}

        <input
          {...props}
          id={inputId}
          type={inputType}
          className={cx("input", className)}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          value={inputValue}
          defaultValue={inputValue === undefined ? defaultValue : undefined}
          onChange={handleChange}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
          aria-describedby={describedBy}
        />

        {isPassword ? (
          <button
            type="button"
            className={cx("passwordToggle")}
            onClick={togglePassword}
            disabled={disabled || readOnly}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={showPassword}
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} />
          </button>
        ) : (
          rightIcon && (
            <span className={cx("icon")} aria-hidden="true">
              <Icon name={rightIcon} />
            </span>
          )
        )}
      </div>

      {hint && (
        <span id={`${inputId}-hint`} className={cx("hint")}>
          {hint}
        </span>
      )}

      {error && (
        <span id={`${inputId}-error`} className={cx("error")} role="alert">
          {error}
        </span>
      )}

      {maxLength !== undefined && showCharacterCount && (
        <span id={`${inputId}-count`} className={cx("character-count")}>
          {inputValue?.length ?? currentLength}/{maxLength}
        </span>
      )}
    </div>
  );
}

export default Input;
