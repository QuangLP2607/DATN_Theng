import {
  useEffect,
  useId,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Icon } from "@iconify/react";
import classNames from "classnames/bind";

import styles from "./Modal.module.scss";

const cx = classNames.bind(styles);

export type ModalVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "outline-danger";

export type ModalSize = "sm" | "md" | "lg" | "xl";

interface ModalActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ModalVariant;
}

export function ModalAction({
  variant = "primary",
  type = "button",
  children,
  ...props
}: ModalActionProps) {
  return (
    <button
      {...props}
      type={type}
      className={cx("action-button", `button-${variant}`)}
    >
      {children}
    </button>
  );
}

interface ModalProps {
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;

  size?: ModalSize;
  bodyClassName?: string;

  loading?: boolean;

  success?: boolean;
  successTitle?: string;
  successDescription?: string;
  successContent?: ReactNode;

  closeOnOverlay?: boolean;

  footer?: ReactNode;

  confirm?: boolean;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: ModalVariant;
  onConfirm?: () => void;
}

export default function Modal({
  title,
  description,
  children,
  onClose,
  size = "md",
  bodyClassName,
  loading = false,
  success = false,
  successTitle,
  successDescription,
  successContent,
  closeOnOverlay = false,
  footer,
  confirm = false,
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  confirmVariant = "primary",
  onConfirm,
}: ModalProps) {
  const id = useId();

  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  const currentTitle = success ? successTitle || title : title;
  const currentDescription = success ? successDescription : description;

  const handleOverlayMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (closeOnOverlay && event.target === event.currentTarget && !loading) {
      onClose();
    }
  };

  const handleConfirm = () => {
    if (!loading) {
      onConfirm?.();
    }
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onClose]);

  return (
    <div className={cx("overlay")} onMouseDown={handleOverlayMouseDown}>
      <section
        className={cx("modal", `modal-${size}`)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={currentDescription ? descriptionId : undefined}
      >
        <div className={cx("header")}>
          <div className={cx("header-content")}>
            <h2 id={titleId}>{currentTitle}</h2>

            {currentDescription && (
              <p id={descriptionId}>{currentDescription}</p>
            )}
          </div>

          <button
            className={cx("close-button")}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            disabled={loading}
          >
            <Icon icon="lucide:x" aria-hidden="true" />
          </button>
        </div>

        {!success && children && (
          <div className={cx("body", bodyClassName)}>{children}</div>
        )}

        {success && successContent && (
          <div className={cx("body", bodyClassName)}>{successContent}</div>
        )}

        {!success && confirm && (
          <div className={cx("footer")}>
            <ModalAction
              variant="secondary"
              onClick={onClose}
              disabled={loading}
            >
              {cancelText}
            </ModalAction>

            <ModalAction
              variant={confirmVariant}
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Icon
                    icon="lucide:loader-circle"
                    className={cx("loading-icon")}
                    aria-hidden="true"
                  />
                  Đang xử lý...
                </>
              ) : (
                confirmText
              )}
            </ModalAction>
          </div>
        )}

        {!confirm && footer && <div className={cx("footer")}>{footer}</div>}
      </section>
    </div>
  );
}
