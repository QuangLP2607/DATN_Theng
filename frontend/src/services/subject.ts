import type {
  ApiResponse,
  Pagination,
  PaginationParams,
  SortOrder,
} from "@/interfaces/common";

import type { Subject } from "@/interfaces/subject";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

export type SubjectSortBy = "code" | "title" | "createdAt" | "updatedAt";

export interface GetSubjectsParams extends PaginationParams {
  search?: string;
  sortBy?: SubjectSortBy;
  sortOrder?: SortOrder;
}

export interface GetSubjectsResponse {
  subjects: Subject[];
  pagination: Pagination;
}

export interface CreateSubjectPayload {
  code: string;
  title: string;
  description?: string | null;
  icon?: string;
}

export interface UpdateSubjectPayload {
  code?: string;
  title?: string;
  description?: string | null;
  icon?: string;
}

/*
 * ==================== API ====================
 */

const subjectApi = {
  async getSubjects(params?: GetSubjectsParams): Promise<GetSubjectsResponse> {
    const response = await apiClient.get<ApiResponse<GetSubjectsResponse>>(
      "/subjects",
      { params },
    );

    return response.data.data!;
  },

  async getSubjectById(id: string): Promise<Subject> {
    const response = await apiClient.get<ApiResponse<Subject>>(
      `/subjects/${id}`,
    );

    return response.data.data!;
  },

  async createSubject(payload: CreateSubjectPayload): Promise<Subject> {
    const response = await apiClient.post<ApiResponse<Subject>>(
      "/subjects",
      payload,
    );

    return response.data.data!;
  },

  async updateSubject(
    id: string,
    payload: UpdateSubjectPayload,
  ): Promise<Subject> {
    const response = await apiClient.patch<ApiResponse<Subject>>(
      `/subjects/${id}`,
      payload,
    );

    return response.data.data!;
  },
};

export default subjectApi;
