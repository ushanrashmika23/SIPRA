import axios from "axios";
import { getGlobalSubdomain } from "./subdomain";

/**
 * Shared Axios instance for frontend requests to Next.js API routes.
 */
export const api = axios.create({
  baseURL: "/api",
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
