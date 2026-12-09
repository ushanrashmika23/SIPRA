import { NextResponse } from "next/server";
import {
  attachAuthCookies,
  clearAuthCookies,
  getRefreshTokenCookie,
  proxyToBackend,
} from "@/lib/backend";

export async function POST() {
  const refreshToken = await getRefreshTokenCookie();
  if (!refreshToken) {
    const response = NextResponse.json(
      { status: 401, message: "Refresh token not found", data: null },
      { status: 401 }
    );
    clearAuthCookies(response);
    return response;
  }

  const { httpStatus, payload } = await proxyToBackend<{
    accessToken?: string;
    refreshToken?: string;
  }>("/api/auth/refresh-token", {
    method: "POST",
    body: { refreshToken },
    token: null,
  });

  if (httpStatus >= 200 && httpStatus < 300 && payload?.data?.accessToken) {
    const response = NextResponse.json(
      {
        status: payload.status,
        message: payload.message,
        data: { refreshed: true },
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

  const response = NextResponse.json(payload, { status: httpStatus });
  if (httpStatus === 401 || httpStatus === 403) {
    clearAuthCookies(response);
  }
  return response;
}
