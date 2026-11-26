import classNames from "classnames/bind";

import Icon, { type IconName } from "@/components/common/Icon";
import UserAvatar from "@/components/common/UserAvatar";
import DataTable, {
  type DataTableColumn,
  type DataTableSort,
} from "@/components/data-display/DataTable";
import type { User } from "@/interfaces/user";

import styles from "./UserTable.module.scss";

const cx = classNames.bind(styles);

interface UserTableProps {
  users: User[];
  loading?: boolean;
  sort: DataTableSort | null;
  onSortChange: (sort: DataTableSort | null) => void;
  onEdit: (user: User) => void;
  onToggleStatus: (user: User) => void;
}

function formatDate(date?: string): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("vi-VN").format(parsedDate);
}

export default function UserTable({
  users,
  loading = false,
  sort,
  onSortChange,
  onEdit,
  onToggleStatus,
}: UserTableProps) {
  const columns: DataTableColumn<User>[] = [
    {
      key: "user",
      title: "Người dùng",
      width: "220px",
      render: (user) => (
        <div className={cx("user")}>
          <UserAvatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            role={user.role}
            size={32}
            shape="square"
          />

          <span className={cx("name")} title={user.name}>
            {user.name}
          </span>
        </div>
      ),
    },
    {
      key: "email",
      title: "Email",
      width: "250px",
      truncate: true,
      copyable: (user) => user.email,
      render: (user) => user.email,
    },
    {
      key: "role",
      title: "Vai trò",
      width: "140px",
      align: "center",
      render: (user) => {
        const isTeacher = user.role === "TEACHER";
        const isStudent = user.role === "STUDENT";

        const roleIcon: IconName = isTeacher
          ? "book"
          : isStudent
            ? "graduation"
            : "verified";

        const roleLabel = isTeacher
          ? "Giáo viên"
          : isStudent
            ? "Học sinh"
            : "Quản trị viên";

        return (
          <span
            className={cx("badge", {
              teacher: isTeacher,
              student: isStudent,
              admin: user.role === "ADMIN",
            })}
          >
            <Icon name={roleIcon} aria-hidden="true" />
            {roleLabel}
          </span>
        );
      },
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "130px",
      align: "center",
      render: (user) => {
        const isActive = user.status === "ACTIVE";

        return (
          <span
            className={cx("status", {
              active: isActive,
              inactive: !isActive,
            })}
          >
            <span className={cx("status-dot")} />
            {isActive ? "Hoạt động" : "Không HĐ"}
          </span>
        );
      },
    },
    {
      key: "createdAt",
      title: "Ngày tham gia",
      width: "140px",
      align: "center",
      sortable: true,
      render: (user) => (
        <span className={cx("date")}>{formatDate(user.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      title: "Thao tác",
      width: "160px",
      align: "center",
      render: (user) => {
        const isActive = user.status === "ACTIVE";

        return (
          <div className={cx("actions")}>
            <button
              className={cx("edit")}
              type="button"
              onClick={() => onEdit(user)}
            >
              <Icon name="edit" aria-hidden="true" />
              Sửa
            </button>

            <button
              className={cx(isActive ? "lock" : "unlock")}
              type="button"
              onClick={() => onToggleStatus(user)}
            >
              <Icon name={isActive ? "lock" : "unlock"} aria-hidden="true" />
              {isActive ? "Khóa" : "Mở"}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className={cx("wrapper")}>
      <DataTable
        columns={columns}
        data={users}
        rowKey={(user) => user.id}
        loading={loading}
        emptyMessage="Không có người dùng nào."
        emptyIcon="users"
        minWidth={900}
        sort={sort}
        onSortChange={onSortChange}
      />
    </div>
  );
}
