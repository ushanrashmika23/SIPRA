import { NextRequest, NextResponse } from "next/server";
import { extractSubdomain } from "@/lib/subdomain";

export function proxy(request: NextRequest) {
  const hostname =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || "";

  const subdomain = extractSubdomain(hostname);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-subdomain", subdomain || "");

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
