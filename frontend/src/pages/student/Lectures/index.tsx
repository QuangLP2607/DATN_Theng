import { useCallback, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import classNames from "classnames/bind";

import DataState from "@/components/data-display/DataState";
import useApiQuery from "@/hooks/useApiQuery";

import classApi from "@/services/class";
import chapterApi from "@/services/chapter";
import lessonApi from "@/services/lesson";

import type { ChapterListItem } from "@/interfaces/chapter";
import type { LessonDetail, LessonListItem } from "@/interfaces/lesson";

// import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Content from "./components/Content";
import Navigation from "./components/Navigation";

import styles from "./Lectures.module.scss";

const cx = classNames.bind(styles);

interface LectureData {
  className: string;
  courseTitle: string;
  chapters: ChapterListItem[];
  lessons: Record<string, LessonListItem[]>;
}

interface LectureItem {
  chapterId: string;
  chapterTitle: string;
  lesson: LessonListItem;
}

export default function Lectures() {
  const { id: classId } = useParams<{ id: string }>();

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [collapsedChapters, setCollapsedChapters] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // ==================== CURRICULUM QUERY ====================

  const curriculumQuery = useApiQuery(
    ["studentLectures"],
    classId,
    async (): Promise<LectureData> => {
      if (!classId) {
        throw new Error("Không tìm thấy mã lớp học.");
      }

      const classData = await classApi.getClassById(classId);

      const chapterData = await chapterApi.getChapters(classData.course.id, {
        status: "PUBLISHED",
      });

      const chapters = [...chapterData.chapters].sort(
        (a, b) => a.position - b.position,
      );

      const lessonResults = await Promise.all(
        chapters.map(async (chapter) => {
          const lessons = await lessonApi.getLessons(chapter.id, {
            status: "PUBLISHED",
          });

          return {
            chapterId: chapter.id,
            lessons: [...lessons].sort((a, b) => a.position - b.position),
          };
        }),
      );

      const lessons: Record<string, LessonListItem[]> = {};

      lessonResults.forEach(({ chapterId, lessons: chapterLessons }) => {
        lessons[chapterId] = chapterLessons;
      });

      return {
        className: classData.name,
        courseTitle: classData.course.title,
        chapters,
        lessons,
      };
    },
    {
      enabled: Boolean(classId),
    },
  );

  const lectureData = curriculumQuery.data;

  // ==================== ALL LESSONS ====================

  const allLessons = useMemo<LectureItem[]>(() => {
    if (!lectureData) {
      return [];
    }

    return lectureData.chapters.flatMap((chapter) =>
      (lectureData.lessons[chapter.id] ?? []).map((lesson) => ({
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        lesson,
      })),
    );
  }, [lectureData]);

  // ==================== CURRENT LESSON ====================

  const currentItem = useMemo(() => {
    if (allLessons.length === 0) {
      return null;
    }

    return (
      allLessons.find((item) => item.lesson.id === selectedLessonId) ??
      allLessons[0]
    );
  }, [allLessons, selectedLessonId]);

  const currentLessonId = currentItem?.lesson.id ?? null;

  const currentIndex = currentItem
    ? allLessons.findIndex((item) => item.lesson.id === currentItem.lesson.id)
    : -1;

  // ==================== LESSON DETAIL QUERY ====================

  const lessonDetailQuery = useApiQuery(
    ["studentLessonDetail"],
    currentLessonId,
    () => lessonApi.getLessonById(currentLessonId!),
    {
      enabled: Boolean(currentLessonId),
    },
  );

  const currentLesson: LessonDetail | undefined = lessonDetailQuery.data;

  // ==================== HANDLERS ====================

  const handleToggleChapter = useCallback((chapterId: string) => {
    setCollapsedChapters((previous) =>
      previous.includes(chapterId)
        ? previous.filter((id) => id !== chapterId)
        : [...previous, chapterId],
    );
  }, []);

  const handleSelectLesson = useCallback(
    (lessonId: string, chapterId: string) => {
      setSelectedLessonId(lessonId);

      setCollapsedChapters((previous) =>
        previous.filter((id) => id !== chapterId),
      );
    },
    [],
  );

  const handlePrevious = useCallback(() => {
    if (currentIndex <= 0) {
      return;
    }

    const previous = allLessons[currentIndex - 1];

    handleSelectLesson(previous.lesson.id, previous.chapterId);
  }, [allLessons, currentIndex, handleSelectLesson]);

  const handleNext = useCallback(() => {
    if (currentIndex < 0 || currentIndex >= allLessons.length - 1) {
      return;
    }

    const next = allLessons[currentIndex + 1];

    handleSelectLesson(next.lesson.id, next.chapterId);
  }, [allLessons, currentIndex, handleSelectLesson]);

  const handleRetry = useCallback(() => {
    void curriculumQuery.refetch();
  }, [curriculumQuery]);

  // ==================== RENDER ====================

  return (
    <main className={cx("wrapper")}>
      <DataState
        loading={curriculumQuery.isPending}
        hasData={Boolean(lectureData)}
        error={
          curriculumQuery.isError ? "Không thể tải nội dung lớp học." : null
        }
        onRetry={handleRetry}
      >
        {lectureData && (
          <div
            className={cx("learning-layout", {
              "sidebar-collapsed": !sidebarOpen,
            })}
          >
            <Sidebar
              courseTitle={lectureData.courseTitle}
              className={lectureData.className}
              chapters={lectureData.chapters}
              lessons={lectureData.lessons}
              selectedLessonId={currentLessonId}
              collapsedChapters={collapsedChapters}
              open={sidebarOpen}
              totalLessons={allLessons.length}
              onToggle={() => setSidebarOpen((previous) => !previous)}
              onToggleChapter={handleToggleChapter}
              onSelectLesson={handleSelectLesson}
            />

            <section className={cx("main-content")}>
              {!sidebarOpen && (
                <button
                  type="button"
                  className={cx("open-sidebar")}
                  onClick={() => setSidebarOpen(true)}
                >
                  <span>Nội dung học</span>
                </button>
              )}

              {allLessons.length === 0 ? (
                <div className={cx("no-lesson")}>
                  <h2>Chưa có bài giảng</h2>
                  <p>Lớp học hiện chưa có nội dung học tập.</p>
                </div>
              ) : (
                <Content
                  lesson={currentLesson}
                  loading={
                    lessonDetailQuery.isPending && Boolean(currentLessonId)
                  }
                  error={
                    lessonDetailQuery.isError
                      ? "Không thể tải nội dung bài giảng."
                      : null
                  }
                  onRetry={() => void lessonDetailQuery.refetch()}
                />
              )}

              {allLessons.length > 0 && (
                <Navigation
                  current={currentIndex + 1}
                  total={allLessons.length}
                  previousTitle={
                    currentIndex > 0
                      ? allLessons[currentIndex - 1].lesson.title
                      : undefined
                  }
                  nextTitle={
                    currentIndex >= 0 && currentIndex < allLessons.length - 1
                      ? allLessons[currentIndex + 1].lesson.title
                      : undefined
                  }
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                />
              )}
            </section>
          </div>
        )}
      </DataState>
    </main>
  );
}
