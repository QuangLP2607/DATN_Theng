import type { ApiResponse, Pagination } from "@/interfaces/common";

import type {
  Chapter,
  ChapterDetail,
  ChapterListItem,
} from "@/interfaces/chapter";

import type { ContentStatus } from "@/interfaces/lesson";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

// Get chapters
export interface GetChaptersParams {
  status?: ContentStatus;
}

export interface GetChaptersResponse {
  chapters: ChapterListItem[];
  pagination: Pagination;
}

// Create chapter
export interface CreateChapterPayload {
  title: string;
  description?: string | null;
  position: number;
}

// Update chapter
export interface UpdateChapterPayload {
  title?: string;
  description?: string | null;
  position?: number;
  status?: ContentStatus;
}

/*
 * ==================== API ====================
 */

const chapterApi = {
  // Get chapters by course
  async getChapters(
    courseId: string,
    params?: GetChaptersParams,
  ): Promise<GetChaptersResponse> {
    const response = await apiClient.get<ApiResponse<GetChaptersResponse>>(
      `/courses/${courseId}/chapters`,
      { params },
    );

    return response.data.data!;
  },

  // Get chapter detail
  async getChapterById(id: string): Promise<ChapterDetail> {
    const response = await apiClient.get<ApiResponse<ChapterDetail>>(
      `/chapters/${id}`,
    );

    return response.data.data!;
  },

  // Create chapter
  async createChapter(
    courseId: string,
    payload: CreateChapterPayload,
  ): Promise<Chapter> {
    const response = await apiClient.post<ApiResponse<Chapter>>(
      `/courses/${courseId}/chapters`,
      payload,
    );

    return response.data.data!;
  },

  // Update chapter
  async updateChapter(
    id: string,
    payload: UpdateChapterPayload,
  ): Promise<Chapter> {
    const response = await apiClient.patch<ApiResponse<Chapter>>(
      `/chapters/${id}`,
      payload,
    );

    return response.data.data!;
  },

  // Delete chapter
  async deleteChapter(id: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(`/chapters/${id}`);
  },
};

export default chapterApi;
