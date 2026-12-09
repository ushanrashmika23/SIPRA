import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/backend";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyRequest(request, `/api/classes/${encodeURIComponent(id)}`, {
    requireAuth: true,
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyRequest(request, `/api/classes/${encodeURIComponent(id)}`, {
    requireAuth: true,
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyRequest(request, `/api/classes/${encodeURIComponent(id)}`, {
    requireAuth: true,
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyRequest(request, `/api/classes/${encodeURIComponent(id)}`, {
    requireAuth: true,
  });
}

