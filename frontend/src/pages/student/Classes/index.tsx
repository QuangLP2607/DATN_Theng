import classNames from "classnames/bind";

import Pagination from "@/components/navigation/Pagination";
import DataState from "@/components/data-display/DataState";
import ClassCard from "./components/ClassCard";
import Toolbar from "./components/Toolbar";

import classApi from "@/services/class";
import type { GetClassesResponse } from "@/services/class";

import useApiQuery from "@/hooks/useApiQuery";
import useListParams from "@/hooks/useListParams";

import styles from "./Classes.module.scss";

const cx = classNames.bind(styles);

const PAGE_SIZE = 8;

export default function Classes() {
  /*
   * ==================== LIST PARAMS ====================
   */

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    debouncedSearch,
    setSearch,
  } = useListParams({
    pageSize: PAGE_SIZE,
    initialFilters: {},
  });

  /*
   * ==================== FETCH CLASSES ====================
   */

  const params = {
    page,
    limit: pageSize,
    search: debouncedSearch.trim() || undefined,
  };

  const classesQuery = useApiQuery(["classes"], params, () =>
    classApi.getClasses(params),
  );

  const result: GetClassesResponse | undefined = classesQuery.data;
  const classes = result?.classes ?? [];

  /*
   * ==================== SEARCH ====================
   */

  const handleSearchChange = (value: string) => {
    setSearch(value);
  };

  /*
   * ==================== PAGINATION ====================
   */

  const handlePageChange = (nextPage: number) => {
    const totalPages = result?.pagination.totalPages ?? 1;

    if (nextPage < 1 || nextPage > totalPages || nextPage === page) {
      return;
    }

    setPage(nextPage);
  };

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
  };

  /*
   * ==================== RETRY ====================
   */

  const handleRetry = () => {
    void classesQuery.refetch();
  };

  /*
   * ==================== RENDER ====================
   */

  return (
    <main className={cx("wrapper")}>
      {/* TOOLBAR */}
      <Toolbar search={search} onSearchChange={handleSearchChange} />

      {/* CLASS CARDS */}

      <DataState
        loading={classesQuery.isPending}
        hasData={Boolean(result)}
        error={classesQuery.isError ? "Không thể tải danh sách lớp học." : null}
        onRetry={handleRetry}
      >
        {classes.length > 0 ? (
          <ClassCard classes={classes} />
        ) : (
          <div className={cx("empty")}>Không tìm thấy lớp học nào.</div>
        )}
      </DataState>

      {/* PAGINATION */}
      {result && result.pagination.total > 0 && (
        <Pagination
          currentPage={page}
          totalPages={result.pagination.totalPages}
          totalItems={result.pagination.total}
          pageSize={result.pagination.limit}
          itemLabel="lớp học"
          ariaLabel="Phân trang lớp học"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </main>
  );
}
