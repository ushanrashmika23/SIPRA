import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/backend";

export async function GET(request: NextRequest) {
  return proxyRequest(request, "/api/classes", { requireAuth: true });
}

export async function POST(request: NextRequest) {
  return proxyRequest(request, "/api/classes", { requireAuth: true });
}

