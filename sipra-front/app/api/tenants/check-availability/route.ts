import { NextRequest, NextResponse } from "next/server";
import { proxyToBackend } from "@/lib/backend";

export async function GET(request: NextRequest) {
  const qs = request.nextUrl.searchParams.toString();
  const { httpStatus, payload } = await proxyToBackend(
    `/api/tenants/check-availability${qs ? `?${qs}` : ""}`,
    { method: "GET" }
  );

  return NextResponse.json(payload, { status: httpStatus });
}
