import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const hostname =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || "";

  const rootDomain = "sipra.lk";
  const normalizedHost = hostname.split(":")[0].toLowerCase();

  let subdomain: string | null = null;

  if (
    normalizedHost !== rootDomain &&
    normalizedHost !== `www.${rootDomain}` &&
    normalizedHost.endsWith(`.${rootDomain}`)
  ) {
    subdomain = normalizedHost.slice(0, -`.${rootDomain}`.length);
  } else if (normalizedHost !== "localhost" && normalizedHost.endsWith(".localhost")) {
    subdomain = normalizedHost.slice(0, -".localhost".length);
  }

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
