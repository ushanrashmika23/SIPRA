import axios, { type InternalAxiosRequestConfig } from "axios";
import { getGlobalSubdomain } from "./subdomain";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/login-otp",
  "/auth/register",
  "/auth/send-otp",
  "/auth/verify-otp",
  "/auth/refresh-token",
  "/auth/auto-login",
  "/auth/logout",
];

let refreshPromise: Promise<boolean> | null = null;

/**
 * Shared Axios instance for frontend requests to Next.js API routes.
 */
export const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const subdomain = getGlobalSubdomain();
  if (subdomain && !config.headers.has("X-Tenant-Subdomain")) {
    config.headers.set("X-Tenant-Subdomain", subdomain);
  }
  return config;
});

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/auth/refresh-token", {})
      .then((res) => res.status >= 200 && res.status < 300)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetryableRequestConfig | undefined;
    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";
    const shouldSkip = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.startsWith(path)
    );
    if (shouldSkip) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshed = await refreshSession();
    if (refreshed) {
      return api(originalRequest);
    }

    if (
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/workspace")
    ) {
      window.location.replace("/auth");
    }

    return Promise.reject(error);
  }
);

/**
 * Extracts a user-facing error message from an Axios error or unknown exception.
 */
export function getApiErrorMessage(
  err: unknown,
  fallback: string,
  networkFallback?: string
): string {
  if (axios.isAxiosError<{ message?: string }>(err)) {
    if (!err.response && networkFallback) {
      return networkFallback;
    }
    return err.response?.data?.message || fallback;
  }
  return fallback;
}
