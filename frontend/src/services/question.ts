import type {
  ApiResponse,
  Pagination,
  PaginationParams,
  SortOrder,
} from "@/interfaces/common";

import type { Question, QuestionType } from "@/interfaces/question";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

export type QuestionSortBy = "createdAt" | "updatedAt";

export interface QuestionOptionPayload {
  content: string;
  isCorrect?: boolean;
  position: number;
}

export interface GetQuestionsParams extends PaginationParams {
  type?: QuestionType;
  sortBy?: QuestionSortBy;
  sortOrder?: SortOrder;
}

export interface GetQuestionsResponse {
  questions: Question[];
  pagination: Pagination;
}

export interface CreateQuestionPayload {
  content: string;
  type: QuestionType;
  explanation?: string | null;
  options?: QuestionOptionPayload[];
}

export interface UpdateQuestionPayload {
  content?: string;
  type?: QuestionType;
  explanation?: string | null;
  options?: QuestionOptionPayload[];
}

/*
 * ==================== API ====================
 */

const questionApi = {
  async getQuestions(
    params?: GetQuestionsParams,
  ): Promise<GetQuestionsResponse> {
    const response = await apiClient.get<ApiResponse<GetQuestionsResponse>>(
      "/questions",
      { params },
    );

    return response.data.data!;
  },

  async getQuestionById(id: string): Promise<Question> {
    const response = await apiClient.get<ApiResponse<Question>>(
      `/questions/${id}`,
    );

    return response.data.data!;
  },

  async createQuestion(payload: CreateQuestionPayload): Promise<Question> {
    const response = await apiClient.post<ApiResponse<Question>>(
      "/questions",
      payload,
    );

    return response.data.data!;
  },

  async updateQuestion(
    id: string,
    payload: UpdateQuestionPayload,
  ): Promise<Question> {
    const response = await apiClient.patch<ApiResponse<Question>>(
      `/questions/${id}`,
      payload,
    );

    return response.data.data!;
  },

  async deleteQuestion(id: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(`/questions/${id}`);
  },
};

export default questionApi;
