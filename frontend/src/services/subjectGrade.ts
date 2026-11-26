import type { ApiResponse } from "@/interfaces/common";

import type {
  SubjectGrade,
  SubjectGradeDetail,
} from "@/interfaces/subjectGrade";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

export interface GetSubjectGradesParams {
  subjectId: string;
}

export interface GetSubjectGradesResponse {
  subjectGrades: SubjectGrade[];
}

/*
 * ==================== API ====================
 */

const subjectGradeApi = {
  async getSubjectGrades(
    params: GetSubjectGradesParams,
  ): Promise<GetSubjectGradesResponse> {
    const response = await apiClient.get<ApiResponse<GetSubjectGradesResponse>>(
      "/subject-grades",
      {
        params,
      },
    );

    return response.data.data!;
  },

  async getSubjectGradeById(id: string): Promise<SubjectGradeDetail> {
    const response = await apiClient.get<ApiResponse<SubjectGradeDetail>>(
      `/subject-grades/${id}`,
    );

    return response.data.data!;
  },
};

export default subjectGradeApi;
