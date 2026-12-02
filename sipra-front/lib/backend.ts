import axios from "axios";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { extractSubdomain } from "./subdomain";

export const BACKEND_URL = process.env.BACKEND_API_URL || "http://localhost:3000";

const backendClient = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
  validateStatus: () => true,
});

export const ACCESS_TOKEN_COOKIE = "sipra_access_token";
export const REFRESH_TOKEN_COOKIE = "sipra_refresh_token";

const isProd = process.env.NODE_ENV === "production";

/**
 * Sets accessToken and refreshToken in secure httpOnly cookies on a NextResponse.
 */
export function attachAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken?: string
) {
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15, // 15 minutes
  });

  if (refreshToken) {
    response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
  }
}

/**
 * Clears auth cookies on logout.
 */
export function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
}

/**
 * Reads the accessToken from httpOnly cookies.
 */
export async function getAccessTokenCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value || null;
}

/**
 * Resolves the tenant subdomain from incoming request headers or host.
 */
async function getRequestSubdomain(): Promise<string | null> {
  try {
    const reqHeaders = await headers();
    const explicit =
      reqHeaders.get("x-tenant-subdomain") || reqHeaders.get("x-subdomain");
    if (explicit && explicit.trim()) {
      return explicit.trim().toLowerCase();
    }
    const host =
      reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "";
    return extractSubdomain(host);
  } catch {
    return null;
  }
}

/**
 * Proxies a JSON request to the Express backend and parses the ResponseEntity payload.
 * Automatically forwards the Bearer token (from httpOnly cookie if not provided)
 * and the `X-Tenant-Subdomain` header when available.
 */
export async function proxyToBackend(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    headers?: Record<string, string>;
  } = {}
) {
  const { method = "GET", body, token, headers: customHeaders = {} } = options;

  const resolvedToken =
    token !== undefined ? token : await getAccessTokenCookie().catch(() => null);
  const resolvedSubdomain = await getRequestSubdomain();

  const res = await backendClient.request({
    url: path,
    method,
    headers: {
      ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
      ...(resolvedSubdomain ? { "X-Tenant-Subdomain": resolvedSubdomain } : {}),
      ...customHeaders,
    },
    ...(body !== undefined ? { data: body } : {}),
  });

  const data =
    typeof res.data === "object" && res.data !== null
      ? res.data
      : {
          status: res.status,
          message: "Invalid response from backend",
          data: null,
        };

  return { httpStatus: res.status, payload: data };
}
