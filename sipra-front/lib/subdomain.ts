const ROOT_DOMAIN = process.env.ROOT_DOMAIN || "sipra.lk";

declare global {
  var sipraSubdomain: string | null | undefined;
}

/**
 * Extracts the subdomain from a hostname (e.g. `<subdomain>.sipra.lk` or `<subdomain>.localhost`).
 * Returns `null` when on the root domain, `www`, or plain `localhost`.
 */
export function extractSubdomain(hostname: string): string | null {
  const normalizedHost = hostname.split(":")[0].trim().toLowerCase();
  if (!normalizedHost) return null;

  if (
    normalizedHost !== ROOT_DOMAIN &&
    normalizedHost !== `www.${ROOT_DOMAIN}` &&
    normalizedHost.endsWith(`.${ROOT_DOMAIN}`)
  ) {
    return normalizedHost.slice(0, -`.${ROOT_DOMAIN}`.length) || null;
  }

  if (normalizedHost !== "localhost" && normalizedHost.endsWith(".localhost")) {
    return normalizedHost.slice(0, -".localhost".length) || null;
  }

  return null;
}

/**
 * Sets the global subdomain variable (`globalThis.sipraSubdomain`).
 * Normalizes empty strings to `null`.
 */
export function setGlobalSubdomain(subdomain: string | null | undefined): void {
  const normalized = subdomain?.trim().toLowerCase() || null;
  globalThis.sipraSubdomain = normalized;
}

/**
 * Returns the global subdomain variable (`string | null`).
 * Lazily initializes from `window.location.hostname` in browser environments.
 */
export function getGlobalSubdomain(): string | null {
  if (globalThis.sipraSubdomain === undefined) {
    globalThis.sipraSubdomain =
      typeof window !== "undefined" ? extractSubdomain(window.location.hostname) : null;
  }
  return globalThis.sipraSubdomain;
}

// Initialize immediately on module load in the browser.
if (typeof window !== "undefined" && globalThis.sipraSubdomain === undefined) {
  globalThis.sipraSubdomain = extractSubdomain(window.location.hostname);
}
