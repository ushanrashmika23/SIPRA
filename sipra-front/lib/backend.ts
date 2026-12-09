import axios from "axios";
import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { extractSubdomain } from "./subdomain";

export const BACKEND_URL = process.env.BACKEND_API_URL || "http://localhost:3000";

const backendClient = axios.create({
  baseURL: BACKEND_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
  validateStatus: () => true,
});

export const ACCESS_TOKEN_COOKIE = "sipra_access_token";
export const REFRESH_TOKEN_COOKIE = "sipra_refresh_token";

const isProd = process.env.NODE_ENV === "production";

export interface ApiPayload<T = unknown> {
  status: number;
  message: string;
  data: T;
}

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
 * Reads the refreshToken from httpOnly cookies.
 */
export async function getRefreshTokenCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value || null;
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
 * Proxies a JSON request to the Express backend via Axios and normalizes errors/responses.
 * Automatically forwards the Bearer token (from httpOnly cookie if not provided)
 * and the `X-Tenant-Subdomain` header when available.
 */
export async function proxyToBackend<T = unknown>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    headers?: Record<string, string>;
  } = {}
): Promise<{ httpStatus: number; payload: ApiPayload<T | null> }> {
  const { method = "GET", body, token, headers: customHeaders = {} } = options;

  const resolvedToken =
    token !== undefined ? token : await getAccessTokenCookie().catch(() => null);
  const resolvedSubdomain = await getRequestSubdomain();

  try {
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

    const data: ApiPayload<T | null> =
      typeof res.data === "object" && res.data !== null
        ? res.data
        : {
            status: res.status,
            message: "Invalid response from backend",
            data: null,
          };

    return { httpStatus: res.status, payload: data };
  } catch (err) {
    const isTimeout = axios.isAxiosError(err) && err.code === "ECONNABORTED";
    const status = isTimeout ? 504 : 502;
    return {
      httpStatus: status,
      payload: {
        status,
        message: isTimeout
          ? "Backend request timed out"
          : "Backend service unavailable",
        data: null,
      },
    };
  }
}

async function parseJsonBody(
  request: NextRequest
): Promise<{ body: unknown; errorResponse: NextResponse | null }> {
  try {
    return { body: await request.json(), errorResponse: null };
  } catch {
    return {
      body: undefined,
      errorResponse: NextResponse.json(
        { status: 400, message: "Invalid JSON request body", data: null },
        { status: 400 }
      ),
    };
  }
}

/**
 * Standard route handler helper that proxies a NextRequest to the backend via Axios.
 */
export async function proxyRequest(
  request: NextRequest,
  backendPath: string,
  options: { requireAuth?: boolean } = {}
): Promise<NextResponse> {
  const { requireAuth = false } = options;

  let token: string | null | undefined;
  if (requireAuth) {
    token = await getAccessTokenCookie();
    if (!token) {
      return NextResponse.json(
        { status: 401, message: "Authentication required", data: null },
        { status: 401 }
      );
    }
  }

  const method = request.method.toUpperCase();
  let body: unknown;
  if (method !== "GET" && method !== "HEAD" && method !== "DELETE") {
    const parsed = await parseJsonBody(request);
    if (parsed.errorResponse) return parsed.errorResponse;
    body = parsed.body;
  }

  const qs = request.nextUrl.searchParams.toString();
  const targetPath = qs ? `${backendPath}?${qs}` : backendPath;

  const { httpStatus, payload } = await proxyToBackend(targetPath, {
    method,
    body,
    token,
  });

  return NextResponse.json(payload, { status: httpStatus });
}

/**
 * Route handler helper for auth endpoints that issue accessToken/refreshToken cookies.
 */
export async function proxyAuthRequest(
  request: NextRequest,
  backendPath: string
): Promise<NextResponse> {
  const parsed = await parseJsonBody(request);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { httpStatus, payload } = await proxyToBackend<{
    accessToken?: string;
    refreshToken?: string;
    user?: unknown;
  }>(backendPath, {
    method: "POST",
    body: parsed.body,
    token: null,
  });

  if (httpStatus >= 200 && httpStatus < 300 && payload?.data?.accessToken) {
    const response = NextResponse.json(
      {
        status: payload.status,
        message: payload.message,
        data: { user: payload.data.user },
      },
      { status: httpStatus }
    );
    attachAuthCookies(
      response,
      payload.data.accessToken,
      payload.data.refreshToken
    );
    return response;
  }

  return NextResponse.json(payload, { status: httpStatus });
}
