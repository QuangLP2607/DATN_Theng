const PAGE_TITLES: Record<string, string> = {
  "/admin": "Tổng quan",
  "/admin/users": "Người dùng",
  "/admin/subjects": "Môn học",
  "/admin/subject-grades": "Môn học",
  "/admin/courses": "Khóa học",
  "/admin/classes": "Lớp học",
  "/admin/statistics": "Thống kê",
  "/admin/settings": "Cài đặt",

  "/student": "Tổng quan",
  "/student/classes": "Lớp học",
  "/student/lectures": "Bài giảng",
  "/student/assignments": "Bài tập",
  "/student/exams": "Kiểm tra",
  "/student/grades": "Điểm số",
  "/student/notifications": "Thông báo",

  "/teacher": "Tổng quan",
  "/teacher/classes": "Lớp học",
  "/teacher/content": "Nội dung",
  "/teacher/exams": "Kiểm tra",
  "/teacher/grading": "Chấm bài",
  "/teacher/students": "Học sinh",
  "/teacher/notifications": "Thông báo",
};

export function getPageTitle(pathname: string): string {
  // Loại bỏ dấu / ở cuối
  let path = pathname.replace(/\/+$/, "") || "/";

  // Loại bỏ Vite base path
  path = path.replace(/^\/eduLearning(?=\/|$)/, "") || "/";

  // Ưu tiên tìm route chính xác
  if (PAGE_TITLES[path]) {
    return PAGE_TITLES[path];
  }

  // Tìm route cha gần nhất cho các trang chi tiết
  const segments = path.split("/");

  while (segments.length > 2) {
    segments.pop();

    const parentPath = segments.join("/");

    if (PAGE_TITLES[parentPath]) {
      return PAGE_TITLES[parentPath];
    }
  }

  return "EduLearning";
}
