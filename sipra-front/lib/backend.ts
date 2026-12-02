import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const BACKEND_URL = process.env.BACKEND_API_URL || "http://localhost:3000";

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
 * Proxies a JSON request to the Express backend and parses the ResponseEntity payload.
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
  const { method = "GET", body, token, headers = {} } = options;

  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({
    status: res.status,
    message: "Invalid response from backend",
    data: null,
  }));

  return { httpStatus: res.status, payload: data };
}
