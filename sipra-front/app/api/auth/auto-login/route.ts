import { NextResponse } from "next/server";
import {
  attachAuthCookies,
  clearAuthCookies,
  getAccessTokenCookie,
  getRefreshTokenCookie,
  proxyToBackend,
} from "@/lib/backend";

export async function POST() {
  const [accessToken, refreshToken] = await Promise.all([
    getAccessTokenCookie(),
    getRefreshTokenCookie(),
  ]);

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { status: 401, message: "No active session", data: null },
      { status: 401 }
    );
  }

  const { httpStatus, payload } = await proxyToBackend<{
    authenticated?: boolean;
    refreshed?: boolean;
    accessToken?: string;
    refreshToken?: string;
    user?: unknown;
  }>("/api/auth/auto-login", {
    method: "POST",
    body: refreshToken ? { refreshToken } : {},
    token: accessToken,
  });

  if (httpStatus >= 200 && httpStatus < 300 && payload?.data?.authenticated) {
    const response = NextResponse.json(
      {
        status: payload.status,
        message: payload.message,
        data: {
          authenticated: true,
          refreshed: Boolean(payload.data.refreshed),
          user: payload.data.user ?? null,
        },
      },
      { status: httpStatus }
    );

    if (payload.data.refreshed && payload.data.accessToken) {
      attachAuthCookies(
        response,
        payload.data.accessToken,
        payload.data.refreshToken
      );
    }

    return response;
  }

  const response = NextResponse.json(payload, { status: httpStatus });
  if (httpStatus === 401 || httpStatus === 403) {
    clearAuthCookies(response);
  }
  return response;
}
