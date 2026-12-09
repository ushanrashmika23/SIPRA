import { Suspense } from "react";
import { headers } from "next/headers";
import { extractSubdomain } from "@/lib/subdomain";
import { AuthLoginClient } from "../components/auth/AuthLoginClient";

async function LoginContent() {
  const headersList = await headers();
  const headerSubdomain = headersList.get("x-subdomain")?.trim().toLowerCase() || "";
  const host =
    headersList.get("x-forwarded-host") || headersList.get("host") || "";
  const subdomain = headerSubdomain || extractSubdomain(host);

  return <AuthLoginClient initialSubdomain={subdomain} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
