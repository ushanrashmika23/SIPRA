import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/backend";

export async function POST(request: NextRequest) {
  return proxyRequest(request, "/api/teachers/register", { requireAuth: true });
}
