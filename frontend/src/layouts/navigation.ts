import type { Role } from "@/interfaces/user";
import type { IconName } from "@/components/common/Icon";

export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: "Học sinh",
  TEACHER: "Giáo viên",
  ADMIN: "Quản trị viên",
};

interface NavigationItem {
  path: string;
  label: string;
  icon: IconName | null;
}

export const NAVIGATION: Record<Role, NavigationItem[]> = {
  STUDENT: [
    {
      path: "/student",
      label: "Tổng quan",
      icon: "dashboard",
    },
    {
      path: "/student/classes",
      label: "Lớp học",
      icon: "book",
    },

    {
      path: "/student/assignments",
      label: "Bài tập",
      icon: "edit",
    },
    {
      path: "/student/exams",
      label: "Kiểm tra",
      icon: "clipboardCheck",
    },
    {
      path: "/student/grades",
      label: "Điểm số",
      icon: "chart",
    },
    {
      path: "/student/notifications",
      label: "Thông báo",
      icon: "notification",
    },
  ],

  TEACHER: [
    {
      path: "/teacher",
      label: "Tổng quan",
      icon: "dashboard",
    },
    {
      path: "/teacher/classes",
      label: "Lớp học",
      icon: "users",
    },
    {
      path: "/teacher/content",
      label: "Nội dung",
      icon: "book",
    },
    {
      path: "/teacher/exams",
      label: "Kiểm tra",
      icon: "clipboardCheck",
    },
    {
      path: "/teacher/grading",
      label: "Chấm bài",
      icon: "fileCheck",
    },
    {
      path: "/teacher/students",
      label: "Học sinh",
      icon: "users",
    },
    {
      path: "/teacher/notifications",
      label: "Thông báo",
      icon: "notification",
    },
  ],

  ADMIN: [
    {
      path: "/admin",
      label: "Tổng quan",
      icon: "dashboard",
    },
    {
      path: "/admin/users",
      label: "Người dùng",
      icon: "user",
    },
    {
      path: "/admin/subjects",
      label: "Môn học",
      icon: "book",
    },
    {
      path: "/admin/courses",
      label: "Khóa học",
      icon: "library",
    },
    {
      path: "/admin/classes",
      label: "Lớp học",
      icon: "users",
    },
    {
      path: "/admin/statistics",
      label: "Thống kê",
      icon: "chart",
    },
    {
      path: "/admin/settings",
      label: "Cài đặt",
      icon: "settings",
    },

    // Trang chỉ dùng để hiển thị tiêu đề Header
    {
      path: "/admin/subject-grades",
      label: "Môn học",
      icon: null,
    },
  ],
};

/**
 * Chuẩn hóa pathname theo BASE_URL của Vite.
 */
function normalizePath(pathname: string): string {
  let path = pathname.split(/[?#]/)[0];

  const basePath = import.meta.env.BASE_URL.replace(/\/+$/, "");

  if (
    basePath &&
    basePath !== "/" &&
    (path === basePath || path.startsWith(`${basePath}/`))
  ) {
    path = path.slice(basePath.length);
  }

  return path.replace(/\/+$/, "") || "/";
}

/**
 * Lấy tiêu đề trang theo route.
 */
export function getPageTitle(pathname: string): string {
  const path = normalizePath(pathname);

  const pages = Object.values(NAVIGATION).flat();

  const page = pages
    .filter((item) => path === item.path || path.startsWith(`${item.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];

  return page?.label ?? "EduLearning";
}
