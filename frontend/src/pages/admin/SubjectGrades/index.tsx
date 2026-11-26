import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import classNames from "classnames/bind";

import Loading from "@/components/feedback/Loading";
import ErrorState from "@/components/feedback/ErrorState";
import DataState from "@/components/data-display/DataState";
import PageBreadcrumb from "@/components/navigation/PageBreadcrumb";
import Pagination from "@/components/navigation/Pagination";

import subjectGradeApi from "@/services/subjectGrade";
import courseApi, { type CourseListItem } from "@/services/course";

import type { SubjectGradeDetail } from "@/interfaces/subjectGrade";
import type { CourseStatus } from "@/interfaces/course";

import useApiQuery from "@/hooks/useApiQuery";
import useListParams from "@/hooks/useListParams";

import Header from "./components/Header";
import Toolbar, { type CourseStatusFilter } from "./components/Toolbar";
import CardGrid from "./components/CardGrid";
import CourseModal from "./components/CourseModal";

import styles from "./SubjectGrades.module.scss";

const cx = classNames.bind(styles);

const PAGE_SIZE = 6;

type CourseFilters = {
  status: CourseStatusFilter;
};

const GRADE_LABELS = {
  GRADE_10: "Khối 10",
  GRADE_11: "Khối 11",
  GRADE_12: "Khối 12",
} as const;

export default function SubjectGrades() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  /*
   * ==================== LIST PARAMS ====================
   */

  const list = useListParams<CourseFilters>({
    pageSize: PAGE_SIZE,
    debounceMs: 400,
    initialFilters: {
      status: "ALL",
    },
  });

  /*
   * ==================== STATE ====================
   */

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseListItem | null>(
    null,
  );

  const [courseActionError, setCourseActionError] = useState("");

  /*
   * ==================== SUBJECT GRADE QUERY ====================
   */

  const subjectGradeQuery = useApiQuery(
    ["subjectGrade", id],
    id,
    () => subjectGradeApi.getSubjectGradeById(id!),
    {
      enabled: Boolean(id),
    },
  );

  const subjectGrade: SubjectGradeDetail | null =
    subjectGradeQuery.data ?? null;

  const loading = subjectGradeQuery.isPending;

  const error = subjectGradeQuery.isError
    ? "Không thể tải thông tin môn học và khối lớp."
    : "";

  /*
   * ==================== COURSE QUERY ====================
   */

  const queryParams = {
    page: list.page,
    limit: list.pageSize,
    search: list.debouncedSearch.trim(),
    status: list.filters.status,
    subjectGradeId: id,
  };

  const coursesQuery = useApiQuery(
    ["courses", id],
    queryParams,
    () =>
      courseApi.getCourses({
        page: list.page,
        limit: list.pageSize,
        subjectGradeId: id!,
        search: list.debouncedSearch.trim() || undefined,
        status:
          list.filters.status === "ALL"
            ? undefined
            : (list.filters.status as CourseStatus),
        sortBy: "createdAt",
        order: "desc",
      }),
    {
      enabled: Boolean(id),
      placeholderData: (previousData) => previousData,
    },
  );

  const courses = coursesQuery.data?.courses ?? [];
  const result = coursesQuery.data ?? null;

  const courseLoading = coursesQuery.isPending;

  const courseError = coursesQuery.isError
    ? "Không thể tải danh sách khóa học."
    : courseActionError;

  /*
   * ==================== SEARCH ====================
   */

  const handleSearchChange = (value: string) => {
    list.setSearch(value);
    setCourseActionError("");
  };

  /*
   * ==================== STATUS FILTER ====================
   */

  const handleStatusChange = (value: CourseStatusFilter) => {
    list.updateFilter("status", value);
    setCourseActionError("");
  };

  /*
   * ==================== PAGINATION ====================
   */

  const handlePageChange = (page: number) => {
    const totalPages = result?.pagination.totalPages ?? 1;

    if (page < 1 || page > totalPages || page === list.page) {
      return;
    }

    setCourseActionError("");
    list.setPage(page);
  };

  /*
   * ==================== PAGE SIZE ====================
   */

  const handlePageSizeChange = (nextPageSize: number) => {
    setCourseActionError("");
    list.setPageSize(nextPageSize);
  };

  /*
   * ==================== RETRY ====================
   */

  const handleRetrySubjectGrade = () => {
    void subjectGradeQuery.refetch();
  };

  const handleRetryCourses = () => {
    setCourseActionError("");
    void coursesQuery.refetch();
  };

  /*
   * ==================== COURSE MODAL ====================
   */

  const handleOpenCourseModal = () => {
    setSelectedCourse(null);
    setShowCourseModal(true);
  };

  const handleEditCourse = (course: CourseListItem) => {
    setSelectedCourse(course);
    setShowCourseModal(true);
  };

  const handleCloseModal = () => {
    setShowCourseModal(false);
    setSelectedCourse(null);
  };

  const handleCourseSuccess = () => {
    const page = selectedCourse ? list.page : 1;

    list.setPage(page);

    void queryClient.invalidateQueries({
      queryKey: ["courses", id],
    });
  };

  /*
   * ==================== COURSE STATUS ====================
   */

  const handleTogglePublish = async (course: CourseListItem) => {
    if (course.status === "ARCHIVED") return;

    setCourseActionError("");

    try {
      if (course.status === "PUBLISHED") {
        await courseApi.unpublishCourse(course.id);
      } else {
        await courseApi.publishCourse(course.id);
      }

      await queryClient.invalidateQueries({
        queryKey: ["courses", id],
      });
    } catch {
      setCourseActionError(
        course.status === "PUBLISHED"
          ? "Không thể gỡ xuất bản khóa học."
          : "Không thể xuất bản khóa học.",
      );
    }
  };

  /*
   * ==================== INVALID ROUTE ====================
   */

  if (!id) {
    return (
      <main className={cx("wrapper")}>
        <PageBreadcrumb
          items={[
            { label: "Quản lý" },
            { label: "Môn học", to: "/admin/subjects" },
          ]}
        />

        <ErrorState
          message="Không tìm thấy thông tin khối lớp."
          onRetry={() => navigate("/admin/subjects")}
        />
      </main>
    );
  }

  /*
   * ==================== SUBJECT LOADING ====================
   */

  if (loading) {
    return (
      <main className={cx("wrapper")}>
        <PageBreadcrumb
          items={[
            { label: "Quản lý" },
            { label: "Môn học", to: "/admin/subjects" },
          ]}
        />

        <div className={cx("page-state")}>
          <Loading />
        </div>
      </main>
    );
  }

  /*
   * ==================== SUBJECT ERROR ====================
   */

  if (error || !subjectGrade) {
    return (
      <main className={cx("wrapper")}>
        <PageBreadcrumb
          items={[
            { label: "Quản lý" },
            { label: "Môn học", to: "/admin/subjects" },
          ]}
        />

        <ErrorState
          message={error || "Không tìm thấy thông tin khối lớp."}
          onRetry={handleRetrySubjectGrade}
          loading={subjectGradeQuery.isFetching}
        />
      </main>
    );
  }

  /*
   * ==================== DATA ====================
   */

  const { subject, grade } = subjectGrade;
  const gradeLabel = GRADE_LABELS[grade];

  /*
   * ==================== RENDER ====================
   */

  return (
    <main className={cx("wrapper")}>
      {/* BREADCRUMB */}
      <PageBreadcrumb
        items={[
          { label: "Quản lý" },
          { label: "Môn học", to: "/admin/subjects" },
          { label: subject.title },
          { label: gradeLabel },
        ]}
      />

      {/* HEADER */}
      <Header
        subjectCode={subject.code}
        subjectTitle={subject.title}
        subjectIcon={subject.icon}
        gradeLabel={gradeLabel}
        onBack={() => navigate("/admin/subjects")}
      />

      {/* COURSE SECTION */}
      <section className={cx("course-section")}>
        <div className={cx("section-heading")}>
          <div>
            <h2>Danh sách khóa học</h2>
            <p>
              {result?.pagination.total ?? 0} khóa học thuộc{" "}
              {gradeLabel.toLowerCase()}.
            </p>
          </div>
        </div>

        {/* TOOLBAR */}
        <Toolbar
          search={list.search}
          status={list.filters.status}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onAddCourse={handleOpenCourseModal}
        />

        {/* COURSE LIST */}
        <section className={cx("list-container")}>
          <DataState
            loading={courseLoading}
            hasData={Boolean(result)}
            error={courseError || null}
            onRetry={handleRetryCourses}
          >
            <CardGrid
              courses={courses}
              loading={coursesQuery.isFetching && !coursesQuery.isPending}
              onEdit={handleEditCourse}
              onTogglePublish={handleTogglePublish}
              onOpen={(course) => navigate(`/admin/courses/${course.id}`)}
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
            pageSizeOptions={[3, 6]}
            itemLabel="khóa học"
            ariaLabel="Phân trang khóa học"
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </section>

      {/* ADD / EDIT COURSE MODAL */}
      {showCourseModal && (
        <CourseModal
          key={selectedCourse?.id ?? "create"}
          course={selectedCourse}
          subjectGradeId={id}
          onClose={handleCloseModal}
          onSuccess={handleCourseSuccess}
        />
      )}
    </main>
  );
}
