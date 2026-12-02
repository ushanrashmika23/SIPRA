import { headers } from "next/headers";
import { SubdomainLogger } from "./SubdomainLogger";

export async function SubdomainServerLogger() {
  const headersList = await headers();
  const subdomain = headersList.get("x-subdomain") || "";
  console.log(`[Subdomain][SSR] subdomain=${subdomain || "(root)"}`);

  return <SubdomainLogger subdomain={subdomain} />;
}
