import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookies, proxyToBackend } from "@/lib/backend";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { httpStatus, payload } = await proxyToBackend("/api/auth/verify-otp", {
    method: "POST",
    body,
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
    attachAuthCookies(response, payload.data.accessToken, payload.data.refreshToken);
    return response;
  }

  return NextResponse.json(payload, { status: httpStatus });
}
