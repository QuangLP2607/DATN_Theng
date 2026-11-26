import { Icon } from "@iconify/react";
import classNames from "classnames/bind";

import Dropdown from "@/components/common/Dropdown";

import type { CourseDetail as CourseDetailType } from "@/services/course";

import styles from "./CourseInfo.module.scss";

const cx = classNames.bind(styles);

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Đã lưu trữ",
};

function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

interface CourseInfoProps {
  course: CourseDetailType;
  chapterCount: number;
  onEdit: () => void;
  onTogglePublish: () => void;
}

function CourseInfo({
  course,
  chapterCount,
  onEdit,
  onTogglePublish,
}: CourseInfoProps) {
  const isPublished = course.status === "PUBLISHED";

  return (
    <section className={cx("course-info")}>
      <div className={cx("course-info__main")}>
        <div className={cx("course-icon")}>
          <Icon icon="solar:book-2-linear" />
        </div>

        <div className={cx("course-info__content")}>
          <div className={cx("course-info__top")}>
            <span className={cx("course-code")}>{course.code}</span>

            <span
              className={cx("status", `status--${course.status.toLowerCase()}`)}
            >
              {getStatusLabel(course.status)}
            </span>
          </div>

          <h1 className={cx("course-title")}>{course.title}</h1>

          <p className={cx("course-subtitle")}>
            {course.subjectGrade.subject.title}
            {course.targetYear ? ` · Năm học ${course.targetYear}` : ""}
          </p>
        </div>

        <Dropdown
          align="end"
          offset={6}
          trigger={({ toggle, open }) => (
            <button
              type="button"
              className={cx("menu-trigger")}
              onClick={toggle}
              aria-label="Tùy chọn khóa học"
              aria-expanded={open}
            >
              <Icon icon="solar:menu-dots-bold" />
            </button>
          )}
        >
          {({ close }) => (
            <div className={cx("menu")}>
              <button
                type="button"
                className={cx("menu-item")}
                onClick={() => {
                  close();
                  onEdit();
                }}
              >
                <Icon icon="solar:pen-linear" />
                <span>Chỉnh sửa</span>
              </button>

              {course.status !== "ARCHIVED" && (
                <button
                  type="button"
                  className={cx("menu-item")}
                  onClick={() => {
                    close();
                    onTogglePublish();
                  }}
                >
                  <Icon
                    icon={
                      isPublished
                        ? "solar:eye-closed-linear"
                        : "solar:eye-linear"
                    }
                  />
                  <span>{isPublished ? "Gỡ xuất bản" : "Xuất bản"}</span>
                </button>
              )}
            </div>
          )}
        </Dropdown>
      </div>

      {course.description && (
        <p className={cx("course-description")}>{course.description}</p>
      )}

      <div className={cx("course-stats")}>
        <div>
          <Icon icon="solar:folder-with-files-linear" />
          <span>{chapterCount} chương</span>
        </div>

        <div>
          <Icon icon="solar:users-group-rounded-linear" />
          <span>{course._count.classes} lớp học</span>
        </div>

        <div>
          <Icon icon="solar:user-linear" />
          <span>{course.createdBy.name}</span>
        </div>
      </div>
    </section>
  );
}

export default CourseInfo;
