import { useState } from "react";
import { useNavigate } from "react-router-dom";
import classNames from "classnames/bind";

import Dropdown from "@/components/common/Dropdown";
import Icon from "@/components/common/Icon";

import styles from "./NotificationMenu.module.scss";

const cx = classNames.bind(styles);

export type NotificationType =
  | "LESSON"
  | "ASSIGNMENT"
  | "EXAM"
  | "GRADE"
  | "SYSTEM";

export interface NotificationItem {
  id: string | number;
  title: string;
  description?: string;
  type: NotificationType;
  href?: string;
  isRead: boolean;
  createdAt: string;
}

type NotificationFilter = "ALL" | "UNREAD" | "READ";

interface NotificationMenuProps {
  notifications?: NotificationItem[];
}

const FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "UNREAD", label: "Chưa đọc" },
  { value: "READ", label: "Đã đọc" },
];

const TYPE_LABELS: Record<NotificationType, string> = {
  LESSON: "Bài học",
  ASSIGNMENT: "Bài tập",
  EXAM: "Kiểm tra",
  GRADE: "Điểm số",
  SYSTEM: "Hệ thống",
};

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff = Date.now() - date.getTime();

  if (diff < 0) {
    return "Vừa xong";
  }

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (days < 7) return `${days} ngày trước`;

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export default function NotificationMenu({
  notifications = [],
}: NotificationMenuProps) {
  const navigate = useNavigate();

  const [items, setItems] = useState(notifications);
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>("ALL");

  const unreadCount = items.filter((item) => !item.isRead).length;
  const readCount = items.length - unreadCount;

  const filteredNotifications = items.filter((item) => {
    if (activeFilter === "UNREAD") return !item.isRead;
    if (activeFilter === "READ") return item.isRead;

    return true;
  });

  const handleToggleRead = (id: NotificationItem["id"]) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, isRead: !item.isRead } : item,
      ),
    );
  };

  const handleMarkAllRead = () => {
    setItems((current) =>
      current.map((item) => ({
        ...item,
        isRead: true,
      })),
    );
  };

  const handleDelete = (id: NotificationItem["id"]) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const handleDeleteAll = () => {
    setItems([]);
    setActiveFilter("ALL");
  };

  const handleNotificationClick = (
    notification: NotificationItem,
    close: () => void,
  ) => {
    if (!notification.isRead) {
      setItems((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      );
    }

    close();

    if (notification.href) {
      navigate(notification.href);
    }
  };

  return (
    <Dropdown
      align="end"
      offset={8}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          className={cx("notification__trigger", {
            "notification__trigger--active": open,
          })}
          onClick={toggle}
          aria-label={`Thông báo${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ""}`}
          aria-expanded={open}
        >
          <Icon
            name="notification"
            className={cx("notification__trigger-icon")}
          />

          {unreadCount > 0 && (
            <span className={cx("notification__badge")}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      )}
    >
      {({ close }) => (
        <div className={cx("notification__content")}>
          <div className={cx("notification__header")}>
            <div className={cx("notification__heading")}>
              <span className={cx("notification__title")}>Thông báo</span>

              {unreadCount > 0 && (
                <span className={cx("notification__count")}>
                  {unreadCount} chưa đọc
                </span>
              )}
            </div>

            {items.length > 0 && (
              <div className={cx("notification__header-actions")}>
                <button
                  type="button"
                  className={cx("notification__text-button")}
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0}
                >
                  Đánh dấu tất cả đã đọc
                </button>

                <button
                  type="button"
                  className={cx("notification__icon-button")}
                  onClick={handleDeleteAll}
                  aria-label="Xóa tất cả thông báo"
                  title="Xóa tất cả thông báo"
                >
                  <Icon name="delete" />
                </button>
              </div>
            )}
          </div>

          <div className={cx("notification__filters")}>
            {FILTERS.map((filter) => {
              const count =
                filter.value === "ALL"
                  ? items.length
                  : filter.value === "UNREAD"
                    ? unreadCount
                    : readCount;

              return (
                <button
                  key={filter.value}
                  type="button"
                  className={cx("notification__filter", {
                    "notification__filter--active":
                      activeFilter === filter.value,
                  })}
                  onClick={() => setActiveFilter(filter.value)}
                >
                  {filter.label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          {filteredNotifications.length === 0 ? (
            <div className={cx("notification__empty")}>
              <div className={cx("notification__empty-icon")}>
                <Icon name="notificationOff" />
              </div>

              <span className={cx("notification__empty-title")}>
                {items.length === 0
                  ? "Chưa có thông báo"
                  : activeFilter === "UNREAD"
                    ? "Bạn đã đọc hết thông báo"
                    : "Không có thông báo đã đọc"}
              </span>

              <span className={cx("notification__empty-description")}>
                {items.length === 0
                  ? "Các thông báo mới sẽ xuất hiện tại đây."
                  : "Các thông báo phù hợp sẽ xuất hiện tại đây."}
              </span>
            </div>
          ) : (
            <div className={cx("notification__list")}>
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cx("notification__item", {
                    "notification__item--unread": !notification.isRead,
                  })}
                >
                  <button
                    type="button"
                    className={cx("notification__item-main")}
                    onClick={() => handleNotificationClick(notification, close)}
                  >
                    <span className={cx("notification__item-icon")}>
                      <Icon name="notification" />
                    </span>

                    <span className={cx("notification__item-body")}>
                      <span className={cx("notification__item-heading")}>
                        <span className={cx("notification__item-title")}>
                          {notification.title}
                        </span>

                        {!notification.isRead && (
                          <span
                            className={cx("notification__unread-dot")}
                            aria-label="Chưa đọc"
                          />
                        )}
                      </span>

                      {notification.description && (
                        <span className={cx("notification__item-description")}>
                          {notification.description}
                        </span>
                      )}

                      <span className={cx("notification__item-meta")}>
                        <span>{TYPE_LABELS[notification.type]}</span>
                        <span className={cx("notification__meta-dot")}>·</span>
                        <span>{formatTimeAgo(notification.createdAt)}</span>
                      </span>
                    </span>
                  </button>

                  <div className={cx("notification__item-actions")}>
                    <button
                      type="button"
                      className={cx("notification__icon-button")}
                      title={
                        notification.isRead
                          ? "Đánh dấu chưa đọc"
                          : "Đánh dấu đã đọc"
                      }
                      aria-label={
                        notification.isRead
                          ? "Đánh dấu chưa đọc"
                          : "Đánh dấu đã đọc"
                      }
                      onClick={() => handleToggleRead(notification.id)}
                    >
                      <Icon
                        name={notification.isRead ? "notification" : "success"}
                      />
                    </button>

                    <button
                      type="button"
                      className={cx(
                        "notification__icon-button",
                        "notification__icon-button--delete",
                      )}
                      title="Xóa thông báo"
                      aria-label="Xóa thông báo"
                      onClick={() => handleDelete(notification.id)}
                    >
                      <Icon name="delete" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {items.length > 0 && (
            <div className={cx("notification__footer")}>
              <span>
                Hiển thị {filteredNotifications.length} / {items.length} thông
                báo
              </span>
            </div>
          )}
        </div>
      )}
    </Dropdown>
  );
}
