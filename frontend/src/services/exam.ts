import type {
  ApiResponse,
  Pagination,
  PaginationParams,
  SortOrder,
} from "@/interfaces/common";

import type { Exam, ExamQuestion, ExamStatus } from "@/interfaces/exam";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

export type ExamSortBy = "createdAt" | "updatedAt" | "scheduledAt" | "title";

export interface GetExamsParams extends PaginationParams {
  classId?: string;
  status?: ExamStatus;
  sortBy?: ExamSortBy;
  sortOrder?: SortOrder;
}

export interface GetExamsResponse {
  exams: Exam[];
  pagination: Pagination;
}

export interface CreateExamPayload {
  classId: string;
  title: string;
  description?: string | null;
  durationMinutes: number;
  scheduledAt?: string | null;
  maxAttempts?: number;
}

export interface UpdateExamPayload {
  title?: string;
  description?: string | null;
  durationMinutes?: number;
  scheduledAt?: string | null;
  maxAttempts?: number;
}

export interface AddExamQuestionItem {
  questionId: string;
  points: number;
  position: number;
}

export interface AddExamQuestionsPayload {
  questions: AddExamQuestionItem[];
}

export interface UpdateExamQuestionPayload {
  points?: number;
  position?: number;
}

/*
 * ==================== API ====================
 */

const examApi = {
  async getExams(params?: GetExamsParams): Promise<GetExamsResponse> {
    const response = await apiClient.get<ApiResponse<GetExamsResponse>>(
      "/exams",
      { params },
    );

    return response.data.data!;
  },

  async createExam(payload: CreateExamPayload): Promise<Exam> {
    const response = await apiClient.post<ApiResponse<Exam>>("/exams", payload);

    return response.data.data!;
  },

  async getExamById(id: string): Promise<Exam> {
    const response = await apiClient.get<ApiResponse<Exam>>(`/exams/${id}`);

    return response.data.data!;
  },

  async updateExam(id: string, payload: UpdateExamPayload): Promise<Exam> {
    const response = await apiClient.patch<ApiResponse<Exam>>(
      `/exams/${id}`,
      payload,
    );

    return response.data.data!;
  },

  async deleteExam(id: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(`/exams/${id}`);
  },

  async addExamQuestions(
    id: string,
    payload: AddExamQuestionsPayload,
  ): Promise<ExamQuestion[]> {
    const response = await apiClient.post<ApiResponse<ExamQuestion[]>>(
      `/exams/${id}/questions`,
      payload,
    );

    return response.data.data!;
  },

  async updateExamQuestion(
    examId: string,
    questionId: string,
    payload: UpdateExamQuestionPayload,
  ): Promise<ExamQuestion> {
    const response = await apiClient.patch<ApiResponse<ExamQuestion>>(
      `/exams/${examId}/questions/${questionId}`,
      payload,
    );

    return response.data.data!;
  },

  async removeExamQuestion(examId: string, questionId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/exams/${examId}/questions/${questionId}`,
    );
  },

  async publishExam(id: string): Promise<Exam> {
    const response = await apiClient.patch<ApiResponse<Exam>>(
      `/exams/${id}/publish`,
    );

    return response.data.data!;
  },

  async closeExam(id: string): Promise<Exam> {
    const response = await apiClient.patch<ApiResponse<Exam>>(
      `/exams/${id}/close`,
    );

    return response.data.data!;
  },
};

export default examApi;
