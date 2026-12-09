import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/backend";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ subdomain: string }> }
) {
  const { subdomain } = await context.params;
  return proxyRequest(
    request,
    `/api/tenants/subdomain/${encodeURIComponent(subdomain)}`
  );
}
