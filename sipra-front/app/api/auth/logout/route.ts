import { NextResponse } from "next/server";
import { clearAuthCookies, getAccessTokenCookie, proxyToBackend } from "@/lib/backend";

export async function POST() {
  const token = await getAccessTokenCookie();
  if (token) {
    await proxyToBackend("/api/auth/logout", {
      method: "POST",
      token,
    }).catch(() => null);
  }

  const response = NextResponse.json({
    status: 200,
    message: "Logged out successfully",
    data: null,
  });
  clearAuthCookies(response);
  return response;
}
