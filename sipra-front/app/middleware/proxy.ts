import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
    const hostname = request.headers.get("host") || "";

    const rootDomain = "sipra.lk";

    // Extract subdomain
    const normalizedHost = hostname.split(":")[0];

    let subdomain: string | null = null;

    if (
        normalizedHost !== rootDomain &&
        normalizedHost !== `www.${rootDomain}` &&
        normalizedHost.endsWith(`.${rootDomain}`)
    ) {
        subdomain = normalizedHost.replace(`.${rootDomain}`, "");
    }

    // Store subdomain in request headers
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