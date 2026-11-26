import axios from "axios";
import { useCallback, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import Icon, { type IconName } from "@/components/common/Icon";
import classNames from "classnames/bind";

import DataState from "@/components/data-display/DataState";
import Modal from "@/components/feedback/Modal";
import PageBreadcrumb from "@/components/navigation/PageBreadcrumb";

import { useUploadProgress } from "@/app/providers/UploadProgress";

import CourseInfo from "./components/CourseInfo";
import CourseModal from "./components/CourseModal";
import Curriculum from "./components/Curriculum";
import LessonPanel from "./components/LessonPanel";
import ChapterModal, {
  type ChapterFormValues,
} from "./components/ChapterModal";
import LessonModal, { type LessonFormValues } from "./components/LessonModal";
import AttachmentModal from "./components/AttachmentModal";
import AttachmentPreview from "./components/AttachmentPreview";

import type { CourseDetail as CourseDetailType } from "@/services/course";
import type { CourseListItem } from "@/services/course";
import type { ChapterListItem } from "@/interfaces/chapter";
import type {
  LessonDetail,
  LessonListItem,
  LessonType,
} from "@/interfaces/lesson";
import type { LessonAttachment } from "@/interfaces/lessonAttachment";
import type { Subject } from "@/interfaces/subject";

import courseApi from "@/services/course";
import chapterApi from "@/services/chapter";
import lessonApi from "@/services/lesson";
import lessonAttachmentApi from "@/services/lessonAttachment";
import subjectApi from "@/services/subject";

import useApiQuery from "@/hooks/useApiQuery";

import styles from "./CourseDetail.module.scss";

const cx = classNames.bind(styles);

interface CourseDetailResult {
  course: CourseDetailType;
  chapters: ChapterListItem[];
}

type PendingDelete =
  | {
      type: "chapter";
      item: ChapterListItem;
    }
  | {
      type: "lesson";
      item: LessonListItem;
    }
  | {
      type: "attachment";
      item: LessonAttachment;
    };

type AttachmentModalType = "link" | "attachment" | null;

const INITIAL_CHAPTER_FORM: ChapterFormValues = {
  title: "",
  description: "",
};

const INITIAL_LESSON_FORM: LessonFormValues = {
  title: "",
  type: "VIDEO",
  content: "",
  duration: "",
};

const LESSON_TYPE_ICONS: Record<LessonType, IconName> = {
  VIDEO: "play",
  PDF: "fileText",
  SLIDE: "library",
  TEXT: "fileText",
};

const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  PDF: "PDF",
  SLIDE: "Slide",
  TEXT: "Văn bản",
};

const LESSON_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã xuất bản",
  CLOSED: "Đã đóng",
};

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { startUpload } = useUploadProgress();

  /*
   * ==================== COURSE QUERY ====================
   */

  const courseDetailQuery = useApiQuery(
    ["courseDetail"],
    id,
    async (): Promise<CourseDetailResult> => {
      if (!id) {
        throw new Error("Không tìm thấy mã khóa học.");
      }

      const [courseData, chapterData] = await Promise.all([
        courseApi.getCourseById(id),
        chapterApi.getChapters(id),
      ]);

      return {
        course: courseData,
        chapters: chapterData.chapters,
      };
    },
    {
      enabled: Boolean(id),
    },
  );

  /*
   * ==================== SUBJECT QUERY ====================
   */

  const subjectsQuery = useApiQuery(
    ["subjects"],
    {
      page: 1,
      limit: 100,
      sortBy: "title",
      sortOrder: "asc",
    },
    () =>
      subjectApi.getSubjects({
        page: 1,
        limit: 100,
        sortBy: "title",
        sortOrder: "asc",
      }),
  );

  const course = courseDetailQuery.data?.course ?? null;
  const chapters = courseDetailQuery.data?.chapters ?? [];
  const subjects: Subject[] = subjectsQuery.data?.subjects ?? [];

  const loading = courseDetailQuery.isPending;
  const error = courseDetailQuery.isError
    ? "Không thể tải thông tin khóa học."
    : "";

  /*
   * ==================== LESSON STATE ====================
   */

  const [lessonLists, setLessonLists] = useState<
    Record<string, LessonListItem[]>
  >({});

  const [selectedLesson, setSelectedLesson] = useState<LessonDetail | null>(
    null,
  );

  const [expandedChapters, setExpandedChapters] = useState<string[]>([]);

  /*
   * ==================== PAGE STATE ====================
   */

  const [submitting, setSubmitting] = useState(false);

  /*
   * ==================== COURSE MODAL ====================
   */

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseListItem | null>(
    null,
  );

  /*
   * ==================== CHAPTER MODAL ====================
   */

  const [showChapterModal, setShowChapterModal] = useState(false);
  const [editingChapter, setEditingChapter] = useState<ChapterListItem | null>(
    null,
  );

  const [chapterForm, setChapterForm] =
    useState<ChapterFormValues>(INITIAL_CHAPTER_FORM);

  /*
   * ==================== LESSON MODAL ====================
   */

  const [showLessonModal, setShowLessonModal] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonListItem | null>(
    null,
  );

  const [lessonChapterId, setLessonChapterId] = useState("");
  const [lessonForm, setLessonForm] =
    useState<LessonFormValues>(INITIAL_LESSON_FORM);

  /*
   * ==================== ATTACHMENT STATE ====================
   */

  const [attachmentModalType, setAttachmentModalType] =
    useState<AttachmentModalType>(null);

  const [editingAttachment, setEditingAttachment] =
    useState<LessonAttachment | null>(null);

  const [previewAttachment, setPreviewAttachment] =
    useState<LessonAttachment | null>(null);

  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [attachmentTitle, setAttachmentTitle] = useState("");

  /*
   * ==================== DELETE MODAL ====================
   */

  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );

  /*
   * ==================== PUBLISH STATE ====================
   */

  const [publishTarget, setPublishTarget] = useState<CourseDetailType | null>(
    null,
  );

  const [publishing, setPublishing] = useState(false);

  /*
   * ==================== HELPERS ====================
   */

  const getLessonTypeLabel = useCallback((type: LessonType) => {
    return LESSON_TYPE_LABELS[type] ?? type;
  }, []);

  const getStatusLabel = useCallback((status: string) => {
    return LESSON_STATUS_LABELS[status] ?? status;
  }, []);

  const formatFileSize = useCallback((size: number | null) => {
    if (size === null || size === undefined) {
      return "Không rõ dung lượng";
    }

    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }, []);

  /*
   * ==================== REFRESH COURSE DETAIL ====================
   */

  const refreshCourseDetail = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["courseDetail", id],
      exact: true,
    });
  }, [queryClient, id]);

  /*
   * ==================== RETRY ====================
   */

  const handleRetry = () => {
    void courseDetailQuery.refetch();
  };
  /*
   * ==================== LESSON API ====================
   */

  const loadLessons = useCallback(
    async (chapterId: string) => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ["lessons", chapterId],
          queryFn: () => lessonApi.getLessons(chapterId),
          staleTime: 60 * 1000,
        });

        setLessonLists((previous) => ({
          ...previous,
          [chapterId]: data,
        }));
      } catch {
        // Không hiển thị thông báo riêng.
      }
    },
    [queryClient],
  );

  const refreshLessons = useCallback(
    async (chapterId: string) => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ["lessons", chapterId],
          queryFn: () => lessonApi.getLessons(chapterId),
          staleTime: 0,
        });

        setLessonLists((previous) => ({
          ...previous,
          [chapterId]: data,
        }));
      } catch {
        // Giữ dữ liệu hiện tại nếu refresh thất bại.
      }
    },
    [queryClient],
  );

  const toggleChapter = useCallback(
    async (chapterId: string) => {
      const isExpanded = expandedChapters.includes(chapterId);

      if (isExpanded) {
        setExpandedChapters((previous) =>
          previous.filter((item) => item !== chapterId),
        );

        return;
      }

      setExpandedChapters((previous) => [...previous, chapterId]);

      if (!lessonLists[chapterId]) {
        await loadLessons(chapterId);
      }
    },
    [expandedChapters, lessonLists, loadLessons],
  );

  const loadLessonDetail = useCallback(async (lessonId: string) => {
    try {
      const data = await lessonApi.getLessonById(lessonId);
      setSelectedLesson(data);
    } catch {
      setSelectedLesson(null);
    }
  }, []);

  const refreshSelectedLesson = useCallback(async (lessonId: string) => {
    const data = await lessonApi.getLessonById(lessonId);

    setSelectedLesson((previous) =>
      previous?.id === lessonId ? data : previous,
    );
  }, []);

  const closeLessonPanel = useCallback(() => {
    setSelectedLesson(null);
    setPreviewAttachment(null);
  }, []);

  /*
   * ==================== CHAPTER MODAL ====================
   */

  const handleCreateChapter = useCallback(() => {
    setEditingChapter(null);
    setChapterForm(INITIAL_CHAPTER_FORM);
    setShowChapterModal(true);
  }, []);

  const handleEditChapter = useCallback((chapter: ChapterListItem) => {
    setEditingChapter(chapter);

    setChapterForm({
      title: chapter.title,
      description: chapter.description ?? "",
    });

    setShowChapterModal(true);
  }, []);

  const handleCloseChapterModal = useCallback(() => {
    if (submitting) return;

    setShowChapterModal(false);
    setEditingChapter(null);
    setChapterForm(INITIAL_CHAPTER_FORM);
  }, [submitting]);

  const handleSubmitChapter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!id || submitting) return;

    const title = chapterForm.title.trim();
    const description = chapterForm.description.trim();

    if (!title) return;

    setSubmitting(true);

    try {
      if (editingChapter) {
        await chapterApi.updateChapter(editingChapter.id, {
          title,
          description: description || null,
        });
      } else {
        const nextPosition =
          chapters.reduce(
            (max, chapter) => Math.max(max, chapter.position),
            0,
          ) + 1;

        await chapterApi.createChapter(id, {
          title,
          description: description || null,
          position: nextPosition,
        });
      }

      await refreshCourseDetail();

      setShowChapterModal(false);
      setEditingChapter(null);
      setChapterForm(INITIAL_CHAPTER_FORM);
    } catch {
      // Giữ nguyên modal và dữ liệu hiện tại khi thao tác thất bại.
    } finally {
      setSubmitting(false);
    }
  };

  /*
   * ==================== DELETE CHAPTER ====================
   */

  const handleDeleteChapter = useCallback((chapter: ChapterListItem) => {
    setPendingDelete({
      type: "chapter",
      item: chapter,
    });
  }, []);

  /*
   * ==================== LESSON MODAL ====================
   */

  const handleCreateLesson = useCallback((chapterId: string) => {
    setLessonChapterId(chapterId);
    setEditingLesson(null);
    setLessonForm(INITIAL_LESSON_FORM);
    setShowLessonModal(true);
  }, []);

  const handleEditLesson = useCallback((lesson: LessonListItem) => {
    setLessonChapterId(lesson.chapterId);
    setEditingLesson(lesson);

    setLessonForm({
      title: lesson.title,
      type: lesson.type,
      content: lesson.content ?? "",
      duration: lesson.duration?.toString() ?? "",
    });

    setShowLessonModal(true);
  }, []);

  const handleCloseLessonModal = useCallback(() => {
    if (submitting) return;

    setShowLessonModal(false);
    setEditingLesson(null);
    setLessonChapterId("");
    setLessonForm(INITIAL_LESSON_FORM);
  }, [submitting]);

  const handleSubmitLesson = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!lessonChapterId || submitting) return;

    const title = lessonForm.title.trim();
    const content = lessonForm.content.trim();

    const duration = lessonForm.duration.trim()
      ? Number(lessonForm.duration)
      : null;

    if (!title) return;

    if (duration !== null && (!Number.isFinite(duration) || duration <= 0)) {
      return;
    }

    setSubmitting(true);

    try {
      if (editingLesson) {
        await lessonApi.updateLesson(editingLesson.id, {
          title,
          type: lessonForm.type,
          content: content || null,
          duration,
        });
      } else {
        const currentLessons = lessonLists[lessonChapterId] ?? [];

        const nextPosition =
          currentLessons.reduce(
            (max, lesson) => Math.max(max, lesson.position),
            0,
          ) + 1;

        await lessonApi.createLesson(lessonChapterId, {
          title,
          type: lessonForm.type,
          content: content || null,
          duration,
          position: nextPosition,
        });
      }

      await refreshLessons(lessonChapterId);

      if (editingLesson && editingLesson.id === selectedLesson?.id) {
        await refreshSelectedLesson(editingLesson.id);
      }

      await refreshCourseDetail();

      setShowLessonModal(false);
      setEditingLesson(null);
      setLessonChapterId("");
      setLessonForm(INITIAL_LESSON_FORM);
    } catch {
      // Giữ nguyên modal và dữ liệu hiện tại khi thao tác thất bại.
    } finally {
      setSubmitting(false);
    }
  };

  /*
   * ==================== DELETE LESSON ====================
   */

  const handleDeleteLesson = useCallback((lesson: LessonListItem) => {
    setPendingDelete({
      type: "lesson",
      item: lesson,
    });
  }, []);

  /*
   * ==================== ATTACHMENT MODAL ====================
   */

  const resetAttachmentModal = useCallback(() => {
    if (submitting) return;

    setAttachmentModalType(null);
    setEditingAttachment(null);
    setLinkTitle("");
    setLinkUrl("");
    setAttachmentTitle("");
  }, [submitting]);

  const openCreateLink = useCallback(() => {
    if (!selectedLesson) return;

    setLinkTitle("");
    setLinkUrl("");
    setAttachmentModalType("link");
  }, [selectedLesson]);

  const openEditAttachment = useCallback((attachment: LessonAttachment) => {
    setEditingAttachment(attachment);
    setAttachmentTitle(attachment.title);
    setAttachmentModalType("attachment");
  }, []);

  /*
   * ==================== UPLOAD ATTACHMENT ====================
   */

  const handleUploadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const lessonId = selectedLesson?.id;

    event.target.value = "";

    if (!file || !lessonId) return;

    const upload = startUpload(file, "Đang chuẩn bị tải tài liệu lên");

    try {
      await lessonAttachmentApi.createFileAttachment(
        lessonId,
        file,
        upload.onProgress,
        upload.processing,
        upload.signal,
      );

      upload.complete();

      try {
        await refreshSelectedLesson(lessonId);
      } catch {
        // Upload đã thành công, không thay đổi trạng thái.
      }
    } catch (error: unknown) {
      if (upload.signal.aborted || axios.isCancel(error)) {
        return;
      }

      upload.fail(
        error instanceof Error
          ? error.message
          : "Không thể tải tài liệu lên. Vui lòng thử lại.",
      );
    }
  };

  /*
   * ==================== CREATE LINK ATTACHMENT ====================
   */

  const handleSaveLink = async () => {
    if (!selectedLesson || submitting) return;

    const title = linkTitle.trim();
    const externalUrl = linkUrl.trim();

    if (!title || !externalUrl) return;

    setSubmitting(true);

    try {
      await lessonAttachmentApi.createLinkAttachment(selectedLesson.id, {
        title,
        externalUrl,
      });

      await refreshSelectedLesson(selectedLesson.id);

      setAttachmentModalType(null);
      setLinkTitle("");
      setLinkUrl("");
    } catch {
      // Giữ nguyên modal và dữ liệu hiện tại khi thao tác thất bại.
    } finally {
      setSubmitting(false);
    }
  };

  /*
   * ==================== UPDATE ATTACHMENT ====================
   */

  const handleSaveAttachment = async () => {
    if (!editingAttachment || submitting) return;

    const title = attachmentTitle.trim();

    if (!title) return;

    setSubmitting(true);

    try {
      await lessonAttachmentApi.updateAttachment(editingAttachment.id, {
        title,
      });

      if (selectedLesson) {
        await refreshSelectedLesson(selectedLesson.id);
      }

      setAttachmentModalType(null);
      setEditingAttachment(null);
      setAttachmentTitle("");
    } catch {
      // Giữ nguyên modal và dữ liệu hiện tại khi thao tác thất bại.
    } finally {
      setSubmitting(false);
    }
  };

  /*
   * ==================== REPLACE ATTACHMENT FILE ====================
   */

  const handleReplaceFile = async (
    attachment: LessonAttachment,
    file: File,
  ) => {
    if (!selectedLesson) return;

    const lessonId = selectedLesson.id;

    const upload = startUpload(file, "Đang chuẩn bị thay thế tài liệu");

    try {
      await lessonAttachmentApi.replaceAttachmentFile(
        attachment.id,
        file,
        upload.onProgress,
        upload.processing,
        upload.signal,
      );

      upload.complete();

      try {
        await refreshSelectedLesson(lessonId);
      } catch {
        // Upload đã thành công, không thay đổi trạng thái.
      }
    } catch (error: unknown) {
      if (upload.signal.aborted || axios.isCancel(error)) {
        return;
      }

      upload.fail(
        error instanceof Error
          ? error.message
          : "Không thể thay thế file tài liệu. Vui lòng thử lại.",
      );
    }
  };

  /*
   * ==================== DELETE ATTACHMENT ====================
   */

  const handleDeleteAttachment = useCallback((attachment: LessonAttachment) => {
    setPendingDelete({
      type: "attachment",
      item: attachment,
    });
  }, []);

  /*
   * ==================== CONFIRM DELETE ====================
   */

  const handleCloseDeleteModal = useCallback(() => {
    if (submitting) return;

    setPendingDelete(null);
  }, [submitting]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete || submitting) return;

    setSubmitting(true);

    try {
      if (pendingDelete.type === "chapter") {
        const chapter = pendingDelete.item;

        await chapterApi.deleteChapter(chapter.id);

        setLessonLists((previous) => {
          const next = { ...previous };
          delete next[chapter.id];
          return next;
        });

        queryClient.removeQueries({
          queryKey: ["lessons", chapter.id],
          exact: true,
        });

        setExpandedChapters((previous) =>
          previous.filter((item) => item !== chapter.id),
        );

        if (selectedLesson?.chapterId === chapter.id) {
          setSelectedLesson(null);
        }

        await refreshCourseDetail();
      } else if (pendingDelete.type === "lesson") {
        const lesson = pendingDelete.item;

        await lessonApi.deleteLesson(lesson.id);

        setLessonLists((previous) => ({
          ...previous,
          [lesson.chapterId]: (previous[lesson.chapterId] ?? []).filter(
            (item) => item.id !== lesson.id,
          ),
        }));

        if (selectedLesson?.id === lesson.id) {
          setSelectedLesson(null);
        }

        await refreshCourseDetail();
      } else {
        const attachment = pendingDelete.item;

        await lessonAttachmentApi.deleteAttachment(attachment.id);

        if (selectedLesson) {
          await refreshSelectedLesson(selectedLesson.id);
        }

        if (previewAttachment?.id === attachment.id) {
          setPreviewAttachment(null);
        }
      }

      setPendingDelete(null);
    } catch {
      // Giữ modal xác nhận để người dùng có thể thử lại.
    } finally {
      setSubmitting(false);
    }
  };

  /*
   * ==================== ATTACHMENT PREVIEW ====================
   */

  const handlePreviewAttachment = useCallback(
    async (attachment: LessonAttachment) => {
      try {
        const latestAttachment = await lessonAttachmentApi.getAttachmentById(
          attachment.id,
        );

        setPreviewAttachment(latestAttachment);
      } catch (error) {
        console.error("Không thể lấy URL xem trước tài liệu:", error);

        setPreviewAttachment({
          ...attachment,
          fileUrl: null,
        });
      }
    },
    [],
  );

  /*
   * ==================== NAVIGATION ====================
   */

  const handleBack = useCallback(() => {
    navigate("/admin/courses");
  }, [navigate]);

  /*
   * ==================== COURSE MODAL ====================
   */

  const handleEditCourse = useCallback(() => {
    if (!course) return;

    setSelectedCourse(course);
    setShowCourseModal(true);
  }, [course]);

  const handleCloseCourseModal = useCallback(() => {
    setShowCourseModal(false);
    setSelectedCourse(null);
  }, []);

  const handleCourseSuccess = useCallback(() => {
    void refreshCourseDetail();
  }, [refreshCourseDetail]);

  /*
   * ==================== COURSE PUBLISH ====================
   */

  const handleTogglePublish = useCallback(() => {
    if (!course) return;

    setPublishTarget(course);
  }, [course]);

  const handleClosePublishModal = useCallback(() => {
    if (publishing) return;

    setPublishTarget(null);
  }, [publishing]);

  const handleConfirmPublish = async () => {
    if (!publishTarget || !id || publishing) return;

    const isPublished = publishTarget.status === "PUBLISHED";

    setPublishing(true);

    try {
      if (isPublished) {
        await courseApi.unpublishCourse(id);
      } else {
        await courseApi.publishCourse(id);
      }

      const updatedCourse = await courseApi.getCourseById(id);

      queryClient.setQueryData<CourseDetailResult>(
        ["courseDetail", id],
        (previous) =>
          previous
            ? {
                ...previous,
                course: updatedCourse,
              }
            : undefined,
      );

      setPublishTarget(null);
    } catch {
      // Giữ modal và trạng thái hiện tại khi thao tác thất bại.
    } finally {
      setPublishing(false);
    }
  };

  /*
   * ==================== INVALID ROUTE ====================
   */

  if (!id) {
    return (
      <div className={cx("page-state")}>
        <Icon name="error" />
        <p>Không tìm thấy mã khóa học.</p>

        <button type="button" onClick={handleBack}>
          Quay lại
        </button>
      </div>
    );
  }

  /*
   * ==================== RENDER ====================
   */

  return (
    <main className={cx("wrapper")}>
      <PageBreadcrumb
        items={[
          { label: "Quản lý" },
          { label: "Khóa học", to: "/admin/courses" },
          { label: course?.title || "" },
        ]}
      />

      <DataState
        loading={loading}
        hasData={Boolean(course)}
        error={error || null}
        onRetry={handleRetry}
        className={cx("course-content")}
        fallback={<div className={cx("course-fallback")} />}
      >
        {course && (
          <>
            <CourseInfo
              course={course}
              chapterCount={chapters.length}
              onEdit={handleEditCourse}
              onTogglePublish={handleTogglePublish}
            />

            <div className={cx("content-layout")}>
              <Curriculum
                chapters={chapters}
                lessonLists={lessonLists}
                expandedChapters={expandedChapters}
                selectedLesson={selectedLesson}
                handlers={{
                  onCreateChapter: handleCreateChapter,
                  onToggleChapter: toggleChapter,
                  onCreateLesson: handleCreateLesson,
                  onEditChapter: handleEditChapter,
                  onDeleteChapter: handleDeleteChapter,
                  onLoadLessonDetail: loadLessonDetail,
                  onEditLesson: handleEditLesson,
                  onDeleteLesson: handleDeleteLesson,
                }}
              />

              <LessonPanel
                selectedLesson={selectedLesson}
                submitting={submitting}
                lessonTypeIcons={LESSON_TYPE_ICONS}
                getLessonTypeLabel={getLessonTypeLabel}
                getStatusLabel={getStatusLabel}
                formatFileSize={formatFileSize}
                onClose={closeLessonPanel}
                onUploadFile={handleUploadFile}
                onCreateLink={openCreateLink}
                onPreviewAttachment={handlePreviewAttachment}
                onEditAttachment={openEditAttachment}
                onReplaceFile={handleReplaceFile}
                onDeleteAttachment={handleDeleteAttachment}
              />
            </div>
          </>
        )}
      </DataState>

      {/* Edit course */}
      {showCourseModal && selectedCourse && (
        <CourseModal
          key={selectedCourse.id}
          course={selectedCourse}
          subjects={subjects}
          onClose={handleCloseCourseModal}
          onSuccess={handleCourseSuccess}
        />
      )}

      {/* Create / edit chapter */}
      {showChapterModal && (
        <ChapterModal
          editing={Boolean(editingChapter)}
          values={chapterForm}
          submitting={submitting}
          onChange={setChapterForm}
          onClose={handleCloseChapterModal}
          onSubmit={(event) => void handleSubmitChapter(event)}
        />
      )}

      {/* Create / edit lesson */}
      {showLessonModal && (
        <LessonModal
          editing={Boolean(editingLesson)}
          values={lessonForm}
          submitting={submitting}
          onChange={setLessonForm}
          onClose={handleCloseLessonModal}
          onSubmit={(event) => void handleSubmitLesson(event)}
        />
      )}

      {/* Create link / edit attachment */}
      <AttachmentModal
        type={attachmentModalType}
        linkTitle={linkTitle}
        linkUrl={linkUrl}
        attachmentTitle={attachmentTitle}
        submitting={submitting}
        onLinkTitleChange={setLinkTitle}
        onLinkUrlChange={setLinkUrl}
        onAttachmentTitleChange={setAttachmentTitle}
        onSaveLink={() => void handleSaveLink()}
        onSaveAttachment={() => void handleSaveAttachment()}
        onClose={resetAttachmentModal}
      />

      {/* Preview attachment */}
      <AttachmentPreview
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      {/* Confirm delete */}
      {pendingDelete && (
        <Modal
          title={
            pendingDelete.type === "chapter"
              ? "Xóa chương học?"
              : pendingDelete.type === "lesson"
                ? "Xóa bài học?"
                : "Xóa tài liệu?"
          }
          description={
            pendingDelete.type === "chapter"
              ? `Bạn có chắc chắn muốn xóa chương "${pendingDelete.item.title}" không? Các bài học thuộc chương cũng có thể bị ảnh hưởng.`
              : pendingDelete.type === "lesson"
                ? `Bạn có chắc chắn muốn xóa bài học "${pendingDelete.item.title}" không?`
                : `Bạn có chắc chắn muốn xóa tài liệu "${pendingDelete.item.title}" không?`
          }
          onClose={handleCloseDeleteModal}
          loading={submitting}
          confirm
          confirmText="Xóa"
          cancelText="Hủy"
          confirmVariant="danger"
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* Confirm publish / unpublish */}
      {publishTarget && (
        <Modal
          title={
            publishTarget.status === "PUBLISHED"
              ? "Gỡ xuất bản khóa học?"
              : "Xuất bản khóa học?"
          }
          description={
            publishTarget.status === "PUBLISHED"
              ? `Bạn có chắc chắn muốn gỡ xuất bản khóa học "${publishTarget.title}" không?`
              : `Bạn có chắc chắn muốn xuất bản khóa học "${publishTarget.title}" không?`
          }
          onClose={handleClosePublishModal}
          loading={publishing}
          confirm
          confirmText={
            publishTarget.status === "PUBLISHED" ? "Gỡ xuất bản" : "Xuất bản"
          }
          cancelText="Hủy"
          confirmVariant={
            publishTarget.status === "PUBLISHED" ? "danger" : "primary"
          }
          onConfirm={handleConfirmPublish}
        />
      )}
    </main>
  );
}
