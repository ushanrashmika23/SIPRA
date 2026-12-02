import { NextRequest, NextResponse } from "next/server";
import { getAccessTokenCookie, proxyToBackend } from "@/lib/backend";

export async function POST(request: NextRequest) {
  const token = await getAccessTokenCookie();
  if (!token) {
    return NextResponse.json(
      { status: 401, message: "Authentication required", data: null },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { httpStatus, payload } = await proxyToBackend("/api/teachers/register", {
    method: "POST",
    body,
    token,
  });

  return NextResponse.json(payload, { status: httpStatus });
}
