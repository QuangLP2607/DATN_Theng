export interface ApiResponse<T = unknown> {
  code: number;
  success: boolean;
  message: string;
  time: string;
  data?: T;
  meta?: unknown;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type SortOrder = "asc" | "desc";
