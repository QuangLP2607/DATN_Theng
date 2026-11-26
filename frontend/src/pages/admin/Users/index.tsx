import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import classNames from "classnames/bind";

import useApiQuery from "@/hooks/useApiQuery";
import useListParams from "@/hooks/useListParams";

import Pagination from "@/components/navigation/Pagination";
import DataState from "@/components/data-display/DataState";
import Modal from "@/components/feedback/Modal";
import Alert, { type AlertData } from "@/components/feedback/Alert";

import Stats from "./components/Stats";
import Toolbar from "./components/Toolbar";
import UserTable from "./components/UserTable";
import AddModal from "./components/AddModal";
import EditModal from "./components/EditModal";

import exportUsersToExcel from "./utils/exportUsers";

import userApi from "@/services/users";
import statsApi, { type UserStats } from "@/services/stats";

import type { User, Role } from "@/interfaces/user";

import styles from "./Users.module.scss";

const cx = classNames.bind(styles);

type RoleFilter = Role | "ALL";

const INITIAL_STATS: UserStats = {
  totalUsers: 0,
  totalTeachers: 0,
  totalStudents: 0,
};

export default function Users() {
  const queryClient = useQueryClient();

  // ==================== LIST STATE ====================

  const list = useListParams({
    pageSize: 10,
    debounceMs: 400,
    initialFilters: {
      role: "ALL" as RoleFilter,
    },
  });

  // ==================== UI STATE ====================

  const [alert, setAlert] = useState<AlertData | null>(null);
  const [exporting, setExporting] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirmUser, setConfirmUser] = useState<User | null>(null);

  // ==================== FETCH USERS ====================

  const usersQuery = useApiQuery(
    ["users"],
    {
      page: list.page,
      limit: list.pageSize,
      search: list.debouncedSearch.trim(),
      role: list.filters.role,
      sort: list.sort,
    },
    () =>
      userApi.getUsers({
        page: list.page,
        limit: list.pageSize,
        search: list.debouncedSearch.trim() || undefined,
        role: list.filters.role === "ALL" ? undefined : list.filters.role,
        sortBy: list.sort?.key === "createdAt" ? "createdAt" : undefined,
        sortOrder:
          list.sort?.key === "createdAt" ? list.sort.direction : undefined,
      }),
    {
      placeholderData: (previousData) => previousData,
    },
  );

  const users = usersQuery.data?.users ?? [];
  const result = usersQuery.data ?? null;

  const loading = usersQuery.isPending;
  const error = usersQuery.isError ? "Không thể tải danh sách người dùng." : "";

  // ==================== FETCH STATS ====================

  const statsQuery = useApiQuery(["userStats"], null, () =>
    statsApi.getUserStats(),
  );

  const stats = statsQuery.data ?? INITIAL_STATS;

  const statsLoading = statsQuery.isPending;
  const statsError = statsQuery.isError
    ? "Không thể tải thống kê người dùng."
    : "";

  // ==================== INVALIDATE QUERIES ====================

  const refreshUsers = () =>
    queryClient.invalidateQueries({
      queryKey: ["users"],
    });

  const refreshStats = () =>
    queryClient.invalidateQueries({
      queryKey: ["userStats"],
    });

  const refreshUserData = () => Promise.all([refreshUsers(), refreshStats()]);

  // ==================== RETRY ====================

  const handleRetryUsers = () => {
    void usersQuery.refetch();
  };

  const handleRetryStats = () => {
    void statsQuery.refetch();
  };

  // ==================== ALERT ====================

  const showAlert = (alertData: AlertData) => {
    setAlert(alertData);
  };

  const clearAlert = () => {
    setAlert(null);
  };

  // ==================== ADD USER ====================

  const handleAddUserSuccess = (email: string) => {
    setShowAddModal(false);

    showAlert({
      type: "success",
      title: "Tạo tài khoản thành công",
      content: `Đã gửi email kích hoạt đến ${email}.`,
      duration: 4000,
    });

    void refreshUserData();
  };

  // ==================== EDIT USER ====================

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
  };

  const handleEditSuccess = () => {
    void refreshUserData();
  };

  // ==================== TOGGLE USER STATUS ====================

  const toggleStatusMutation = useMutation({
    mutationFn: async (user: User) => {
      const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

      await userApi.updateUser(user.id, {
        status: nextStatus,
      });

      return nextStatus;
    },

    onSuccess: async (nextStatus) => {
      setConfirmUser(null);

      showAlert({
        type: "success",
        title: "Cập nhật thành công",
        content:
          nextStatus === "INACTIVE"
            ? "Đã khóa tài khoản người dùng."
            : "Đã mở khóa tài khoản người dùng.",
      });

      await refreshUserData();
    },

    onError: (error) => {
      showAlert({
        type: "error",
        title: "Cập nhật thất bại",
        content:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật trạng thái người dùng.",
      });
    },
  });

  const actionLoading = toggleStatusMutation.isPending;

  const handleToggleStatus = (user: User) => {
    setConfirmUser(user);
  };

  const handleConfirmToggleStatus = () => {
    if (!confirmUser || toggleStatusMutation.isPending) return;

    toggleStatusMutation.mutate(confirmUser);
  };

  // ==================== PAGINATION ====================

  const handlePageChange = (page: number) => {
    const totalPages = result?.pagination.totalPages ?? 1;

    if (page < 1 || page > totalPages || page === list.page) {
      return;
    }

    list.setPage(page);
  };

  // ==================== EXPORT EXCEL ====================

  const handleExport = async () => {
    if (exporting) return;

    setExporting(true);

    try {
      await exportUsersToExcel({
        search: list.search,
        selectedRole: list.filters.role,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      const message =
        error instanceof Error
          ? error.message
          : "Không thể xuất Excel. Vui lòng thử lại.";

      window.alert(message);
    } finally {
      setExporting(false);
    }
  };

  // ==================== RENDER ====================

  return (
    <main className={cx("wrapper")}>
      {/* STATS */}
      <section className={cx("stats-container")}>
        <DataState
          loading={statsLoading}
          hasData={!statsLoading && !statsError}
          error={statsError || null}
          onRetry={handleRetryStats}
        >
          <Stats
            totalUsers={stats.totalUsers}
            teachers={stats.totalTeachers}
            students={stats.totalStudents}
          />
        </DataState>
      </section>

      {/* TOOLBAR */}
      <Toolbar
        search={list.search}
        selectedRole={list.filters.role}
        onSearchChange={list.setSearch}
        onRoleChange={(role) => list.updateFilter("role", role)}
        onAddUser={() => setShowAddModal(true)}
        onExport={handleExport}
      />

      {exporting && (
        <p className={cx("export-status")} role="status" aria-live="polite">
          Đang xuất file Excel, vui lòng chờ...
        </p>
      )}

      {/* USER LIST */}
      <section className={cx("list-container")}>
        <DataState
          loading={loading}
          hasData={Boolean(result)}
          error={error || null}
          onRetry={handleRetryUsers}
        >
          <UserTable
            users={users}
            loading={usersQuery.isFetching && !usersQuery.isPending}
            sort={list.sort}
            onSortChange={list.setSort}
            onEdit={handleEditUser}
            onToggleStatus={handleToggleStatus}
          />
        </DataState>
      </section>

      {/* PAGINATION */}
      {result && result.pagination.total > 0 && (
        <Pagination
          currentPage={list.page}
          totalPages={result.pagination.totalPages}
          totalItems={result.pagination.total}
          pageSize={list.pageSize}
          itemLabel="người dùng"
          ariaLabel="Phân trang người dùng"
          onPageChange={handlePageChange}
          onPageSizeChange={list.setPageSize}
        />
      )}

      {/* ADD USER MODAL */}
      {showAddModal && (
        <AddModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAddUserSuccess}
        />
      )}

      {/* EDIT USER MODAL */}
      {selectedUser && (
        <EditModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* CONFIRM TOGGLE STATUS MODAL */}
      {confirmUser && (
        <Modal
          title={
            confirmUser.status === "ACTIVE"
              ? "Khóa tài khoản"
              : "Mở khóa tài khoản"
          }
          description={
            confirmUser.status === "ACTIVE"
              ? `Bạn có chắc muốn khóa tài khoản "${confirmUser.name}"? Người dùng sẽ không thể đăng nhập cho đến khi được mở khóa.`
              : `Bạn có chắc muốn mở khóa tài khoản "${confirmUser.name}"? Người dùng sẽ có thể đăng nhập và sử dụng hệ thống trở lại.`
          }
          onClose={() => setConfirmUser(null)}
          loading={actionLoading}
        >
          <div className={cx("modal-actions")}>
            <button
              type="button"
              className={cx("cancel-button")}
              onClick={() => setConfirmUser(null)}
              disabled={actionLoading}
            >
              Hủy
            </button>

            <button
              type="button"
              className={cx(
                "confirm-button",
                confirmUser.status === "ACTIVE" ? "danger" : "primary",
              )}
              onClick={handleConfirmToggleStatus}
              disabled={actionLoading}
            >
              {actionLoading
                ? "Đang xử lý..."
                : confirmUser.status === "ACTIVE"
                  ? "Khóa tài khoản"
                  : "Mở khóa"}
            </button>
          </div>
        </Modal>
      )}

      {/* ALERT */}
      {alert && <Alert alert={alert} clearAlert={clearAlert} />}
    </main>
  );
}
