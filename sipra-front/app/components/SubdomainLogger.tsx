"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { setGlobalSubdomain } from "@/lib/subdomain";

export function SubdomainLogger({ subdomain }: { subdomain: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (subdomain) {
      setGlobalSubdomain(subdomain);
    }
    console.log(`[Subdomain] page=${pathname} subdomain=${subdomain || "(root)"}`);
  }, [pathname, subdomain]);

  return null;
}
