import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/backend";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { httpStatus, payload } = await proxyToBackend("/api/auth/register", {
    method: "POST",
    body,
  });
  return NextResponse.json(payload, { status: httpStatus });
}
