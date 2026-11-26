import classNames from "classnames/bind";

import Icon, { type IconName } from "@/components/common/Icon";

import type { ChapterListItem } from "@/interfaces/chapter";
import type { LessonListItem, LessonType } from "@/interfaces/lesson";

import styles from "./Sidebar.module.scss";

const cx = classNames.bind(styles);

interface SidebarProps {
  courseTitle: string;
  className: string;
  chapters: ChapterListItem[];
  lessons: Record<string, LessonListItem[]>;
  selectedLessonId: string | null;
  collapsedChapters: string[];
  open: boolean;
  totalLessons: number;
  onToggle: () => void;
  onToggleChapter: (chapterId: string) => void;
  onSelectLesson: (lessonId: string, chapterId: string) => void;
}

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

function Sidebar({
  courseTitle,
  className,
  chapters,
  lessons,
  selectedLessonId,
  collapsedChapters,
  open,
  totalLessons,
  onToggle,
  onToggleChapter,
  onSelectLesson,
}: SidebarProps) {
  return (
    <aside className={cx("sidebar", { "sidebar--closed": !open })}>
      {/* Header */}
      <header className={cx("sidebar__header")}>
        <div className={cx("header-top")}>
          <div className={cx("header-label")}>
            <Icon name="library" />
            <span>LEARNING SPACE</span>
          </div>

          <button
            type="button"
            className={cx("sidebar__toggle")}
            onClick={onToggle}
            aria-label="Đóng danh sách bài giảng"
            title="Thu gọn nội dung học"
          >
            <Icon name="sidebarClose" />
          </button>
        </div>

        <div className={cx("course-info")}>
          <h2>{courseTitle}</h2>

          <p className={cx("class-info")}>
            <Icon name="users" />
            <span>{className}</span>
          </p>
        </div>

        <div className={cx("course-summary")}>
          <div className={cx("summary-item")}>
            <Icon name="notebook" />
            <span>{chapters.length} chương</span>
          </div>

          <span className={cx("summary-divider")} />

          <div className={cx("summary-item")}>
            <Icon name="play" />
            <span>{totalLessons} bài học</span>
          </div>
        </div>
      </header>

      {/* Curriculum */}
      <div className={cx("curriculum")}>
        <div className={cx("curriculum__heading")}>
          <span>LỘ TRÌNH HỌC</span>
          <span className={cx("curriculum__count")}>
            {String(chapters.length).padStart(2, "0")}
          </span>
        </div>

        {chapters.length === 0 ? (
          <div className={cx("curriculum__empty")}>
            <div className={cx("empty-icon")}>
              <Icon name="library" />
            </div>

            <p>Chưa có chương học nào</p>
            <span>Nội dung khóa học sẽ được cập nhật sớm.</span>
          </div>
        ) : (
          <div className={cx("chapter-list")}>
            {chapters.map((chapter, chapterIndex) => {
              const chapterLessons = lessons[chapter.id] ?? [];
              const collapsed = collapsedChapters.includes(chapter.id);

              const chapterHasActiveLesson = chapterLessons.some(
                (lesson) => lesson.id === selectedLessonId,
              );

              return (
                <section
                  className={cx("chapter", {
                    "chapter--active": chapterHasActiveLesson,
                  })}
                  key={chapter.id}
                >
                  <button
                    type="button"
                    className={cx("chapter__header")}
                    onClick={() => onToggleChapter(chapter.id)}
                    aria-expanded={!collapsed}
                  >
                    <span className={cx("chapter__number")}>
                      {String(chapterIndex + 1).padStart(2, "0")}
                    </span>

                    <span className={cx("chapter__info")}>
                      <span className={cx("chapter__title")}>
                        {chapter.title}
                      </span>

                      <span className={cx("chapter__meta")}>
                        {chapterLessons.length} bài học
                      </span>
                    </span>

                    <Icon
                      className={cx("chapter__chevron", {
                        "chapter__chevron--expanded": !collapsed,
                      })}
                      name="chevronDown"
                    />
                  </button>

                  {!collapsed && (
                    <div className={cx("lesson-list")}>
                      {chapterLessons.length === 0 ? (
                        <div className={cx("lesson-empty")}>
                          <Icon name="fileText" />
                          <span>Chưa có bài học</span>
                        </div>
                      ) : (
                        chapterLessons.map((lesson, lessonIndex) => {
                          const active = lesson.id === selectedLessonId;

                          return (
                            <button
                              type="button"
                              key={lesson.id}
                              className={cx("lesson", {
                                "lesson--active": active,
                              })}
                              onClick={() =>
                                onSelectLesson(lesson.id, chapter.id)
                              }
                              aria-current={active ? "page" : undefined}
                            >
                              <span
                                className={cx("lesson__icon", {
                                  "lesson__icon--active": active,
                                })}
                              >
                                <Icon name={LESSON_TYPE_ICONS[lesson.type]} />
                              </span>

                              <span className={cx("lesson__info")}>
                                <span className={cx("lesson__title")}>
                                  {lesson.title}
                                </span>

                                <span className={cx("lesson__meta")}>
                                  {LESSON_TYPE_LABELS[lesson.type]}
                                  {lesson.duration
                                    ? ` · ${lesson.duration} phút`
                                    : ""}
                                </span>
                              </span>

                              <span
                                className={cx("lesson__index", {
                                  "lesson__index--active": active,
                                })}
                              >
                                {active ? (
                                  <Icon name="success" />
                                ) : (
                                  String(lessonIndex + 1).padStart(2, "0")
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
