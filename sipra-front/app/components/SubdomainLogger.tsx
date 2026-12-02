"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function SubdomainLogger({ subdomain }: { subdomain: string }) {
  const pathname = usePathname();

  useEffect(() => {
    console.log(`[Subdomain] page=${pathname} subdomain=${subdomain || "(root)"}`);
  }, [pathname, subdomain]);

  return null;
}
