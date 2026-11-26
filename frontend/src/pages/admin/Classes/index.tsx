import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import classNames from "classnames/bind";

import useApiQuery from "@/hooks/useApiQuery";
import useListParams from "@/hooks/useListParams";

import Pagination from "@/components/navigation/Pagination";
import DataState from "@/components/data-display/DataState";
import PageBreadcrumb from "@/components/navigation/PageBreadcrumb";
import type { DataTableSort } from "@/components/data-display/DataTable";

import courseApi from "@/services/course";
import classApi, {
  type ClassListItem,
  type ClassSortBy,
} from "@/services/class";

import type { ClassStatus } from "@/interfaces/class";
import type { SortOrder } from "@/interfaces/common";

import Toolbar, {
  type ClassSortOption,
  type ClassStatusFilter,
} from "./components/Toolbar";

import ClassTable from "./components/ClassTable";
import ClassModal from "./components/ClassModal";

import styles from "./Classes.module.scss";

const cx = classNames.bind(styles);

const PAGE_SIZE = 10;

const INITIAL_SORT: ClassSortOption = "newest";

const SORT_CONFIG: Record<
  ClassSortOption,
  {
    sortBy: ClassSortBy;
    order: SortOrder;
  }
> = {
  newest: {
    sortBy: "createdAt",
    order: "desc",
  },
  oldest: {
    sortBy: "createdAt",
    order: "asc",
  },
  nameAsc: {
    sortBy: "name",
    order: "asc",
  },
  nameDesc: {
    sortBy: "name",
    order: "desc",
  },
};

const TABLE_SORT_CONFIG: Record<
  string,
  {
    sortBy: ClassSortBy;
    order: SortOrder;
  }
> = {
  name: {
    sortBy: "name",
    order: "asc",
  },
  startAt: {
    sortBy: "startAt",
    order: "asc",
  },
};

type ClassFilters = {
  courseId: string;
  status: ClassStatusFilter;
  sortOption: ClassSortOption;
};

export default function Classes() {
  const queryClient = useQueryClient();

  // ==================== LIST STATE ====================

  const list = useListParams<ClassFilters>({
    pageSize: PAGE_SIZE,
    debounceMs: 400,
    initialFilters: {
      courseId: "",
      status: "ALL",
      sortOption: INITIAL_SORT,
    },
  });

  // ==================== UI STATE ====================

  const [showModal, setShowModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassListItem | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState("");

  // ==================== FETCH CLASSES ====================

  const sortConfig = list.sort
    ? TABLE_SORT_CONFIG[list.sort.key]
    : SORT_CONFIG[list.filters.sortOption];

  const queryParams = {
    page: list.page,
    limit: list.pageSize,
    search: list.debouncedSearch.trim(),
    courseId: list.filters.courseId,
    status: list.filters.status,
    sort: list.filters.sortOption,
    tableSort: list.sort,
  };

  const classesQuery = useApiQuery(
    ["classes"],
    queryParams,
    () =>
      classApi.getClasses({
        page: list.page,
        limit: list.pageSize,
        search: list.debouncedSearch.trim() || undefined,
        sortBy: sortConfig.sortBy,
        order: sortConfig.order,
        courseId: list.filters.courseId || undefined,
        status:
          list.filters.status === "ALL"
            ? undefined
            : (list.filters.status as ClassStatus),
      }),
    {
      placeholderData: (previousData) => previousData,
    },
  );

  const classes = classesQuery.data?.classes ?? [];
  const result = classesQuery.data ?? null;

  const loading = classesQuery.isPending;
  const error = classesQuery.isError
    ? "Không thể tải danh sách lớp học."
    : deleteError;

  // ==================== FETCH COURSES ====================

  const coursesQuery = useApiQuery(
    ["courses"],
    {
      page: 1,
      limit: 100,
      sortBy: "title",
      order: "asc",
    },
    () =>
      courseApi.getCourses({
        page: 1,
        limit: 100,
        sortBy: "title",
        order: "asc",
      }),
  );

  const courses = coursesQuery.data?.courses ?? [];
  const courseLoading = coursesQuery.isPending;

  // ==================== INVALIDATE ====================

  const refreshClasses = () =>
    queryClient.invalidateQueries({
      queryKey: ["classes"],
    });

  // ==================== RETRY ====================

  const handleRetry = () => {
    void classesQuery.refetch();
  };

  // ==================== SEARCH ====================

  const handleSearchChange = (value: string) => {
    list.setSearch(value);
    list.setSort(null);
  };

  // ==================== TOOLBAR SORT ====================

  const handleSortChange = (value: ClassSortOption) => {
    list.updateFilter("sortOption", value);
    list.setSort(null);
  };

  // ==================== TABLE SORT ====================

  const handleTableSortChange = (value: DataTableSort | null) => {
    list.setSort(value);
  };

  // ==================== COURSE FILTER ====================

  const handleCourseChange = (value: string) => {
    list.updateFilter("courseId", value);
    list.setSort(null);
  };

  // ==================== STATUS FILTER ====================

  const handleStatusChange = (value: ClassStatusFilter) => {
    list.updateFilter("status", value);
    list.setSort(null);
  };

  // ==================== CLEAR FILTERS ====================

  const handleClearFilters = () => {
    list.setFilters({
      courseId: "",
      status: "ALL",
      sortOption: list.filters.sortOption,
    });
    list.setSort(null);
  };

  // ==================== PAGINATION ====================

  const handlePageChange = (page: number) => {
    const totalPages = result?.pagination.totalPages ?? 1;

    if (page < 1 || page > totalPages || page === list.page) {
      return;
    }

    list.setPage(page);
  };

  // ==================== PAGE SIZE ====================

  const handlePageSizeChange = (nextPageSize: number) => {
    list.setPageSize(nextPageSize);
  };

  // ==================== ADD CLASS ====================

  const handleOpenCreateModal = () => {
    setSelectedClass(null);
    setShowModal(true);
  };

  const handleAddSuccess = () => {
    void refreshClasses();
  };

  // ==================== EDIT CLASS ====================

  const handleEditClass = (item: ClassListItem) => {
    setSelectedClass(item);
    setShowModal(true);
  };

  // const handleEditSuccess = () => {
  //   void refreshClasses();
  // };

  // ==================== CLOSE MODAL ====================

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedClass(null);
  };

  // ==================== DELETE CLASS ====================

  const handleDeleteClass = async (item: ClassListItem) => {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa lớp "${item.name}" không?`,
    );

    if (!confirmed) return;

    setDeleteError("");

    try {
      await classApi.deleteClass(item.id);

      const nextPage =
        classes.length === 1 && list.page > 1 ? list.page - 1 : list.page;

      if (nextPage !== list.page) {
        list.setPage(nextPage);
      } else {
        void refreshClasses();
      }
    } catch {
      setDeleteError("Không thể xóa lớp học. Vui lòng thử lại.");
    }
  };

  // ==================== RENDER ====================

  return (
    <main className={cx("wrapper")}>
      {/* BREADCRUMB */}
      <PageBreadcrumb items={[{ label: "Quản lý" }, { label: "Lớp học" }]} />

      {/* TOOLBAR */}
      <Toolbar
        search={list.search}
        sort={list.filters.sortOption}
        courseId={list.filters.courseId}
        status={list.filters.status}
        courses={courses}
        courseLoading={courseLoading}
        onSearchChange={handleSearchChange}
        onSortChange={handleSortChange}
        onCourseChange={handleCourseChange}
        onStatusChange={handleStatusChange}
        onClearFilters={handleClearFilters}
        onAddClass={handleOpenCreateModal}
      />

      {/* CLASS LIST */}
      <section className={cx("list-container")}>
        <DataState
          loading={loading}
          hasData={Boolean(result)}
          error={error || null}
          onRetry={handleRetry}
        >
          <ClassTable
            classes={classes}
            loading={classesQuery.isFetching && !classesQuery.isPending}
            sort={list.sort}
            onSortChange={handleTableSortChange}
            onEdit={handleEditClass}
            onDelete={handleDeleteClass}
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
          itemLabel="lớp học"
          ariaLabel="Phân trang lớp học"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}

      {/* ADD / EDIT CLASS MODAL */}
      {showModal && (
        <ClassModal
          key={selectedClass?.id ?? "create"}
          classItem={selectedClass}
          courses={courses}
          onClose={handleCloseModal}
          onSuccess={handleAddSuccess}
        />
      )}
    </main>
  );
}
