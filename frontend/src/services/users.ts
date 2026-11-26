import axios from "axios";

import type {
  ApiResponse,
  Pagination,
  PaginationParams,
  SortOrder,
} from "@/interfaces/common";

import type { User, Role, UserStatus, AvatarMimeType } from "@/interfaces/user";

import apiClient from "./apiClient";

/*
 * ==================== TYPES ====================
 */

// User sorting
export type UserSortBy =
  | "name"
  | "email"
  | "role"
  | "status"
  | "createdAt"
  | "updatedAt";

// User list
export interface GetUsersParams extends PaginationParams {
  search?: string;
  role?: Role;
  status?: UserStatus;
  sortBy?: UserSortBy;
  sortOrder?: SortOrder;
}

export interface GetUsersResponse {
  users: User[];
  pagination: Pagination;
}

// Update profile
export interface UpdateProfileInput {
  name?: string;
  avatarKey?: string | null;
}

// Update user (Admin)
export interface UpdateUserInput extends UpdateProfileInput {
  role?: Role;
  status?: UserStatus;
}

// Avatar upload
export interface CreateAvatarUploadInput {
  fileName: string;
  mimeType: AvatarMimeType;
  size: number;
}

export interface CreateAvatarUploadResponse {
  sessionId: string;
  url: string;
  fields: Record<string, string>;
  expiresIn: number;
}

export interface CompleteAvatarUploadInput {
  sessionId: string;
}

/*
 * ==================== API ====================
 */

const userService = {
  // Get users
  async getUsers(params?: GetUsersParams): Promise<GetUsersResponse> {
    const response = await apiClient.get<ApiResponse<GetUsersResponse>>(
      "/users",
      { params },
    );

    return response.data.data!;
  },

  // Get current user
  async getMe(): Promise<User> {
    const response = await apiClient.get<ApiResponse<User>>("/users/me");

    return response.data.data!;
  },

  // Update current user profile
  async updateMe(data: UpdateProfileInput): Promise<User> {
    const response = await apiClient.patch<ApiResponse<User>>(
      "/users/me",
      data,
    );

    return response.data.data!;
  },

  // Create avatar upload session
  async createAvatarUpload(
    data: CreateAvatarUploadInput,
  ): Promise<CreateAvatarUploadResponse> {
    const response = await apiClient.post<
      ApiResponse<CreateAvatarUploadResponse>
    >("/users/me/avatar/upload", data);

    return response.data.data!;
  },

  // Upload avatar directly to S3
  async uploadAvatarFile(
    url: string,
    fields: Record<string, string>,
    file: File,
  ): Promise<void> {
    const formData = new FormData();

    Object.entries(fields).forEach(([key, value]) => {
      formData.append(key, value);
    });

    formData.append("file", file);

    await axios.post(url, formData);
  },

  // Complete avatar upload
  async completeAvatarUpload(data: CompleteAvatarUploadInput): Promise<User> {
    const response = await apiClient.post<ApiResponse<User>>(
      "/users/me/avatar/complete",
      data,
    );

    return response.data.data!;
  },

  // Get user by ID
  async getUserById(id: string): Promise<User> {
    const response = await apiClient.get<ApiResponse<User>>(`/users/${id}`);

    return response.data.data!;
  },

  // Update user (Admin)
  async updateUser(id: string, data: UpdateUserInput): Promise<User> {
    const response = await apiClient.patch<ApiResponse<User>>(
      `/users/${id}`,
      data,
    );

    return response.data.data!;
  },
};

export default userService;
