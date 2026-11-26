import * as XLSX from "xlsx";

import userApi from "@/services/users";
import type { Role } from "@/interfaces/user";

const EXPORT_PAGE_SIZE = 100;

type RoleFilter = Role | "ALL";

interface ExportUsersParams {
  search: string;
  selectedRole: RoleFilter;
}

interface SaveFileHandle {
  createWritable: () => Promise<{
    write: (data: ArrayBuffer) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

type SaveFilePicker = (options: {
  suggestedName: string;
  types: {
    description: string;
    accept: Record<string, string[]>;
  }[];
}) => Promise<SaveFileHandle>;

function getLocalDate(): string {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default async function exportUsersToExcel({
  search,
  selectedRole,
}: ExportUsersParams): Promise<void> {
  const pickerWindow = window as Window & {
    showSaveFilePicker?: SaveFilePicker;
  };

  const showSaveFilePicker = pickerWindow.showSaveFilePicker;

  if (!showSaveFilePicker) {
    throw new Error(
      "Trình duyệt không hỗ trợ chọn vị trí lưu file. Vui lòng sử dụng Chrome hoặc Edge phiên bản mới.",
    );
  }

  const date = getLocalDate();

  // Mở hộp thoại chọn vị trí lưu ngay khi người dùng nhấn Export.
  const fileHandle = await showSaveFilePicker.call(pickerWindow, {
    suggestedName: `danh-sach-nguoi-dung-${date}.xlsx`,
    types: [
      {
        description: "Excel Workbook",
        accept: {
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
            ".xlsx",
          ],
        },
      },
    ],
  });

  // Chuẩn bị tham số truy vấn.
  const params = {
    limit: EXPORT_PAGE_SIZE,
    search: search.trim() || undefined,
    role: selectedRole === "ALL" ? undefined : selectedRole,
  };

  // Lấy trang đầu tiên.
  const firstResponse = await userApi.getUsers({
    ...params,
    page: 1,
  });

  const allUsers = [...firstResponse.users];
  const totalPages = firstResponse.pagination.totalPages;

  // Lấy các trang còn lại.
  for (let page = 2; page <= totalPages; page += 1) {
    const response = await userApi.getUsers({
      ...params,
      page,
    });

    allUsers.push(...response.users);
  }

  if (allUsers.length === 0) {
    throw new Error("Không có dữ liệu để xuất Excel.");
  }

  // Chuyển dữ liệu sang định dạng Excel.
  const rows = allUsers.map((user, index) => ({
    STT: index + 1,
    "Họ và tên": user.name,
    Email: user.email,
    "Vai trò":
      user.role === "TEACHER"
        ? "Giáo viên"
        : user.role === "STUDENT"
          ? "Học sinh"
          : "Quản trị viên",
    "Trạng thái": user.status === "ACTIVE" ? "Hoạt động" : "Không hoạt động",
    "Ngày tham gia": user.createdAt
      ? new Date(user.createdAt).toLocaleDateString("vi-VN")
      : "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 32 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, "Người dùng");

  // Chuyển workbook thành ArrayBuffer.
  const fileData = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array",
  }) as ArrayBuffer;

  // Ghi file vào vị trí người dùng đã chọn.
  const writable = await fileHandle.createWritable();

  await writable.write(fileData);
  await writable.close();
}
