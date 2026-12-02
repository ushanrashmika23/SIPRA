import axios from "axios";

/**
 * Shared Axios instance for frontend requests to Next.js API routes.
 */
export const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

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
