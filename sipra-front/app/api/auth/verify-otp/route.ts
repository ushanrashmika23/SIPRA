import { NextRequest } from "next/server";
import { proxyAuthRequest } from "@/lib/backend";

export async function POST(request: NextRequest) {
  return proxyAuthRequest(request, "/api/auth/verify-otp");
}
