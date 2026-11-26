import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import classNames from "classnames/bind";

import Pagination from "@/components/navigation/Pagination";
import ErrorState from "@/components/feedback/ErrorState";
import PageBreadcrumb from "@/components/navigation/PageBreadcrumb";

import subjectApi, { type SubjectSortBy } from "@/services/subject";

import type { Subject } from "@/interfaces/subject";
import type { SortOrder } from "@/interfaces/common";

import useApiQuery from "@/hooks/useApiQuery";
import useListParams from "@/hooks/useListParams";

import Toolbar, { type SubjectSortOption } from "./components/Toolbar";
import CardGrid from "./components/CardGrid";
import SubjectModal from "./components/SubjectModal";

import styles from "./Subjects.module.scss";

const cx = classNames.bind(styles);

const PAGE_SIZE = 6;

type SubjectFilters = {
  sortOption: SubjectSortOption;
};

const INITIAL_SORT: SubjectSortOption = "newest";

function getSortParams(sort: SubjectSortOption): {
  sortBy: SubjectSortBy;
  sortOrder: SortOrder;
} {
  switch (sort) {
    case "oldest":
      return {
        sortBy: "createdAt",
        sortOrder: "asc",
      };

    case "nameAsc":
      return {
        sortBy: "title",
        sortOrder: "asc",
      };

    case "nameDesc":
      return {
        sortBy: "title",
        sortOrder: "desc",
      };

    case "newest":
    default:
      return {
        sortBy: "createdAt",
        sortOrder: "desc",
      };
  }
}

export default function Subjects() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const list = useListParams<SubjectFilters>({
    pageSize: PAGE_SIZE,
    debounceMs: 400,
    initialFilters: {
      sortOption: INITIAL_SORT,
    },
  });

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  /*
   * ==================== SUBJECT QUERY ====================
   */

  const queryParams = {
    page: list.page,
    limit: list.pageSize,
    search: list.debouncedSearch.trim(),
    sort: list.filters.sortOption,
  };

  const subjectsQuery = useApiQuery(
    ["subjects"],
    queryParams,
    () => {
      const { sortBy, sortOrder } = getSortParams(list.filters.sortOption);

      return subjectApi.getSubjects({
        page: list.page,
        limit: list.pageSize,
        search: list.debouncedSearch.trim() || undefined,
        sortBy,
        sortOrder,
      });
    },
    {
      placeholderData: (previousData) => previousData,
    },
  );

  const subjects = subjectsQuery.data?.subjects ?? [];
  const result = subjectsQuery.data ?? null;

  const loading = subjectsQuery.isPending;

  const error = subjectsQuery.isError ? "Không thể tải danh sách môn học." : "";

  /*
   * ==================== SEARCH ====================
   */

  const handleSearchChange = (value: string) => {
    list.setSearch(value);
  };

  /*
   * ==================== SORT ====================
   */

  const handleSortChange = (value: SubjectSortOption) => {
    list.updateFilter("sortOption", value);
  };

  /*
   * ==================== PAGINATION ====================
   */

  const handlePageChange = (page: number) => {
    const totalPages = result?.pagination.totalPages ?? 1;

    if (page < 1 || page > totalPages || page === list.page) {
      return;
    }

    list.setPage(page);
  };

  /*
   * ==================== RETRY ====================
   */

  const handleRetry = () => {
    void subjectsQuery.refetch();
  };

  /*
   * ==================== ADD / EDIT SUBJECT ====================
   */

  const handleOpenCreateModal = () => {
    setSelectedSubject(null);
    setShowSubjectModal(true);
  };

  const handleEditSubject = (subject: Subject) => {
    setSelectedSubject(subject);
    setShowSubjectModal(true);
  };

  const handleCloseModal = () => {
    setShowSubjectModal(false);
    setSelectedSubject(null);
  };

  const handleSubjectSuccess = () => {
    void queryClient.invalidateQueries({
      queryKey: ["subjects"],
    });
  };

  /*
   * ==================== SUBJECT GRADE NAVIGATION ====================
   */

  const handleSelectGrade = (subjectGradeId: string) => {
    navigate(`/admin/subject-grades/${subjectGradeId}`);
  };

  /*
   * ==================== RENDER ====================
   */

  return (
    <main className={cx("wrapper")}>
      {/* BREADCRUMB */}
      <PageBreadcrumb
        items={[
          {
            label: "Quản lý",
          },
          {
            label: "Môn học",
          },
        ]}
      />

      {/* TOOLBAR */}
      <Toolbar
        search={list.search}
        sort={list.filters.sortOption}
        onSearchChange={handleSearchChange}
        onSortChange={handleSortChange}
        onAddSubject={handleOpenCreateModal}
      />

      {/* SUBJECT LIST */}
      <section className={cx("list-container")}>
        <CardGrid
          subjects={subjects}
          loading={loading}
          onEdit={handleEditSubject}
          onSelectGrade={handleSelectGrade}
        />

        {error && (
          <ErrorState
            message={error}
            onRetry={handleRetry}
            loading={subjectsQuery.isFetching}
          />
        )}
      </section>

      {/* PAGINATION */}
      {result && result.pagination.total > 0 && (
        <Pagination
          currentPage={list.page}
          totalPages={result.pagination.totalPages}
          totalItems={result.pagination.total}
          pageSize={list.pageSize}
          pageSizeOptions={[6, 9, 12]}
          itemLabel="môn học"
          ariaLabel="Phân trang môn học"
          onPageChange={handlePageChange}
          onPageSizeChange={list.setPageSize}
        />
      )}

      {/* ADD / EDIT SUBJECT MODAL */}
      {showSubjectModal && (
        <SubjectModal
          key={selectedSubject?.id ?? "create"}
          subject={selectedSubject}
          onClose={handleCloseModal}
          onSuccess={handleSubjectSuccess}
        />
      )}
    </main>
  );
}
