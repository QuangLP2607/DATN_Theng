import classNames from "classnames/bind";

import Icon from "@/components/common/Icon";

import type { ChapterListItem } from "@/interfaces/chapter";
import type {
  LessonDetail,
  LessonListItem,
  LessonType,
} from "@/interfaces/lesson";

import type { IconName } from "@/components/common/Icon";

import styles from "./Curriculum.module.scss";

const cx = classNames.bind(styles);

const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  PDF: "PDF",
  SLIDE: "Slide",
  TEXT: "Văn bản",
};

const LESSON_TYPE_ICONS: Record<LessonType, IconName> = {
  VIDEO: "play",
  PDF: "fileText",
  SLIDE: "library",
  TEXT: "fileText",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Đã lưu trữ",
};

function getLessonTypeLabel(type: LessonType): string {
  return LESSON_TYPE_LABELS[type] ?? type;
}

function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

interface CurriculumHandlers {
  onCreateChapter: () => void;
  onToggleChapter: (chapterId: string) => void | Promise<void>;
  onCreateLesson: (chapterId: string) => void;
  onEditChapter: (chapter: ChapterListItem) => void;
  onDeleteChapter: (chapter: ChapterListItem) => void | Promise<void>;
  onLoadLessonDetail: (lessonId: string) => void | Promise<void>;
  onEditLesson: (lesson: LessonListItem) => void;
  onDeleteLesson: (lesson: LessonListItem) => void | Promise<void>;
}

interface CurriculumProps {
  chapters: ChapterListItem[];
  lessonLists: Record<string, LessonListItem[]>;
  expandedChapters: string[];
  selectedLesson: LessonDetail | null;
  handlers: CurriculumHandlers;
}

function Curriculum({
  chapters,
  lessonLists,
  expandedChapters,
  selectedLesson,
  handlers,
}: CurriculumProps) {
  return (
    <section className={cx("curriculum")}>
      <div className={cx("section-heading")}>
        <div>
          <h2>Nội dung khóa học</h2>
          <p>Quản lý chương và bài học của khóa học.</p>
        </div>

        <button
          type="button"
          className={cx("button", "button--primary")}
          onClick={handlers.onCreateChapter}
        >
          <Icon name="add" />
          Thêm chương
        </button>
      </div>

      {chapters.length === 0 ? (
        <div className={cx("empty-state")}>
          <div className={cx("empty-state__icon")}>
            <Icon name="library" />
          </div>

          <h3>Chưa có chương học</h3>

          <p>Thêm chương đầu tiên để bắt đầu xây dựng nội dung khóa học.</p>

          <button
            type="button"
            className={cx("button", "button--primary")}
            onClick={handlers.onCreateChapter}
          >
            <Icon name="add" />
            Thêm chương đầu tiên
          </button>
        </div>
      ) : (
        <div className={cx("chapter-list")}>
          {chapters.map((chapter) => {
            const isExpanded = expandedChapters.includes(chapter.id);
            const lessons = lessonLists[chapter.id] ?? [];

            return (
              <article className={cx("chapter")} key={chapter.id}>
                <div className={cx("chapter__header")}>
                  <button
                    type="button"
                    className={cx("chapter__toggle")}
                    onClick={() => void handlers.onToggleChapter(chapter.id)}
                    aria-expanded={isExpanded}
                  >
                    <Icon name={isExpanded ? "chevronDown" : "arrowRight"} />

                    <span className={cx("chapter__number")}>
                      {chapter.position}
                    </span>

                    <span className={cx("chapter__title")}>
                      {chapter.title}
                    </span>

                    <span className={cx("chapter__count")}>
                      {chapter._count.lessons} bài học
                    </span>
                  </button>

                  <div className={cx("chapter__actions")}>
                    <button
                      type="button"
                      title="Thêm bài học"
                      aria-label="Thêm bài học"
                      onClick={() => handlers.onCreateLesson(chapter.id)}
                    >
                      <Icon name="add" />
                    </button>

                    <button
                      type="button"
                      title="Sửa chương"
                      aria-label="Sửa chương"
                      onClick={() => handlers.onEditChapter(chapter)}
                    >
                      <Icon name="edit" />
                    </button>

                    <button
                      type="button"
                      title="Xóa chương"
                      aria-label="Xóa chương"
                      onClick={() => void handlers.onDeleteChapter(chapter)}
                    >
                      <Icon name="delete" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className={cx("chapter__body")}>
                    {chapter.description && (
                      <p className={cx("chapter__description")}>
                        {chapter.description}
                      </p>
                    )}

                    {lessons.length === 0 ? (
                      <div className={cx("lesson-empty")}>
                        <span>Chương này chưa có bài học.</span>

                        <button
                          type="button"
                          onClick={() => handlers.onCreateLesson(chapter.id)}
                        >
                          Thêm bài học
                        </button>
                      </div>
                    ) : (
                      <div className={cx("lesson-list")}>
                        {lessons.map((lesson) => (
                          <div
                            className={cx("lesson", {
                              "lesson--active":
                                selectedLesson?.id === lesson.id,
                            })}
                            key={lesson.id}
                          >
                            <button
                              type="button"
                              className={cx("lesson__main")}
                              onClick={() =>
                                void handlers.onLoadLessonDetail(lesson.id)
                              }
                            >
                              <Icon
                                className={cx("lesson__icon")}
                                name={LESSON_TYPE_ICONS[lesson.type]}
                              />

                              <span className={cx("lesson__info")}>
                                <strong>{lesson.title}</strong>

                                <small>
                                  {getLessonTypeLabel(lesson.type)}
                                  {lesson.duration
                                    ? ` · ${lesson.duration} phút`
                                    : ""}
                                  {` · ${lesson._count.attachments} tài liệu`}
                                </small>
                              </span>

                              <span
                                className={cx(
                                  "status",
                                  `status--${lesson.status.toLowerCase()}`,
                                )}
                              >
                                {getStatusLabel(lesson.status)}
                              </span>
                            </button>

                            <div className={cx("lesson__actions")}>
                              <button
                                type="button"
                                title="Sửa bài học"
                                aria-label="Sửa bài học"
                                onClick={() => handlers.onEditLesson(lesson)}
                              >
                                <Icon name="edit" />
                              </button>

                              <button
                                type="button"
                                title="Xóa bài học"
                                aria-label="Xóa bài học"
                                onClick={() =>
                                  void handlers.onDeleteLesson(lesson)
                                }
                              >
                                <Icon name="delete" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className={cx("add-lesson")}
                      onClick={() => handlers.onCreateLesson(chapter.id)}
                    >
                      <Icon name="add" />
                      Thêm bài học
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Curriculum;
