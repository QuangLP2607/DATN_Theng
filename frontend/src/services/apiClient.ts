import axios, { type InternalAxiosRequestConfig } from "axios";
import type { ApiResponse } from "@/interfaces/common";

interface RefreshTokenResponse {
  data: {
    accessToken: string;
  };
}

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const API_URL = import.meta.env.VITE_API_URL;

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// ========================================
// ERROR NORMALIZER
// ========================================

const normalizeError = (error: unknown): Error => {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return new Error(
      error.response?.data?.message ?? "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  }

  return error instanceof Error
    ? error
    : new Error("Đã xảy ra lỗi. Vui lòng thử lại.");
};

// ========================================
// AUTH FAILURE HANDLER
// ========================================

let onAuthFailure: (() => void) | null = null;

export const setAuthFailureHandler = (handler: () => void) => {
  onAuthFailure = handler;

  return () => {
    if (onAuthFailure === handler) {
      onAuthFailure = null;
    }
  };
};

// ========================================
// REFRESH TOKEN
// ========================================

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<RefreshTokenResponse>(
        "/auth/refresh-token",
        {},
        {
          baseURL: API_URL,
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        },
      )
      .then(({ data }) => {
        const newAccessToken = data.data.accessToken;

        localStorage.setItem("accessToken", newAccessToken);

        return newAccessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

// ========================================
// REQUEST INTERCEPTOR
// ========================================

apiClient.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    // FormData: Axios tự thiết lập Content-Type và multipart boundary.
    if (config.data instanceof FormData) {
      config.headers.delete("Content-Type");
    }

    return config;
  },
  (error: unknown) => Promise.reject(normalizeError(error)),
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

apiClient.interceptors.response.use(
  (response) => response,

  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(normalizeError(error));
    }

    const originalRequest = error.config as RetryableRequestConfig | undefined;

    const url = originalRequest?.url ?? "";

    // Không refresh nếu:
    // - Không phải 401
    // - Không có request gốc
    // - Request đã retry
    // - Request thuộc auth endpoint không cần refresh
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      url.startsWith("/auth/sign-in") ||
      url.startsWith("/auth/activate-account")
    ) {
      return Promise.reject(normalizeError(error));
    }

    originalRequest._retry = true;

    try {
      const newAccessToken = await refreshAccessToken();

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return apiClient(originalRequest);
    } catch {
      // Refresh thất bại: đồng bộ trạng thái đăng xuất.
      onAuthFailure?.();

      return Promise.reject(normalizeError(error));
    }
  },
);

export default apiClient;
