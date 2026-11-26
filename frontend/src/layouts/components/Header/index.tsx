import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import classNames from "classnames/bind";

import NotificationMenu from "./components/NotificationMenu";
import UserMenu from "./components/UserMenu";

import type { MenuItem } from "./components/UserMenu";
import type { NotificationItem } from "./components/NotificationMenu";
import type { User } from "@/interfaces/user";

import { getPageTitle } from "../../navigation";

import styles from "./Header.module.scss";

const cx = classNames.bind(styles);

const SETTINGS_PATHS = {
  ADMIN: "/admin/settings",
  TEACHER: "/teacher/settings",
  STUDENT: "/student/settings",
} as const;

const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notification-1",
    title: "Bài học mới được đăng tải",
    description:
      "Giáo viên Nguyễn Văn A vừa đăng bài học mới trong khóa học ReactJS.",
    type: "LESSON",
    href: "/student/lessons",
    isRead: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: "notification-2",
    title: "Bài tập sắp đến hạn",
    description:
      "Bài tập JavaScript cơ bản sẽ hết hạn vào ngày mai. Hãy hoàn thành đúng hạn.",
    type: "ASSIGNMENT",
    href: "/student/assignments",
    isRead: false,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
  {
    id: "notification-3",
    title: "Kết quả kiểm tra đã có",
    description:
      "Bạn đã nhận được kết quả bài kiểm tra HTML & CSS. Nhấn để xem điểm chi tiết.",
    type: "GRADE",
    href: "/student/grades",
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "notification-4",
    title: "Thông báo từ giáo viên",
    description: "Lịch học tuần này có một số thay đổi. Vui lòng kiểm tra lại.",
    type: "SYSTEM",
    href: "/student/notifications",
    isRead: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "notification-5",
    title: "Bài kiểm tra mới",
    description:
      "Giáo viên đã tạo bài kiểm tra giữa kỳ cho khóa học Tiếng Nhật N4.",
    type: "EXAM",
    href: "/student/exams",
    isRead: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "notification-6",
    title: "Chào mừng đến với EduLearning",
    description: "Hoàn thiện hồ sơ cá nhân để có trải nghiệm học tập tốt hơn.",
    type: "SYSTEM",
    isRead: true,
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export interface HeaderProps {
  user: User;
  menuItems?: MenuItem[];
  notifications?: NotificationItem[];
  extraRight?: ReactNode;
  title?: string;
}

export default function Header({
  user,
  menuItems = [],
  notifications = MOCK_NOTIFICATIONS,
  extraRight,
  title,
}: HeaderProps) {
  const { pathname } = useLocation();

  const pageTitle = title ?? getPageTitle(pathname);

  const settingsPath = SETTINGS_PATHS[user.role];

  const resolvedMenuItems: MenuItem[] = [
    ...menuItems.filter((item) => item.label !== "Cài đặt"),
    {
      icon: "settings",
      label: "Cài đặt",
      href: settingsPath,
    },
  ];

  return (
    <header className={cx("header")}>
      <div className={cx("header__left")}>
        <span className={cx("header__title")} title={pageTitle}>
          {pageTitle}
        </span>
      </div>

      <div className={cx("header__actions")}>
        {extraRight && <div className={cx("header__extra")}>{extraRight}</div>}

        <NotificationMenu notifications={notifications} />

        <UserMenu user={user} menuItems={resolvedMenuItems} />
      </div>
    </header>
  );
}
