import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/backend";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyRequest(
    request,
    `/api/classes/${encodeURIComponent(id)}/deactivate`,
    { requireAuth: true }
  );
}

