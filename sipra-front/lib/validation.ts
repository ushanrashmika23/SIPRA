export const E164_PHONE_REGEX = /^\+[1-9]\d{7,14}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SUBDOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,98}[a-z0-9])?$/;

/**
 * Strips spaces, dashes, and parentheses from a WhatsApp/phone input.
 */
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s\-()]/g, "");
}

export function validateWhatsAppPhone(value: string): string | null {
  const cleaned = normalizePhone(value);
  if (!cleaned) return "WhatsApp number is required.";
  if (!E164_PHONE_REGEX.test(cleaned)) {
    return "Include country code in E.164 format (e.g. +94771234567).";
  }
  return null;
}

export function validateEmailOptional(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Enter a valid email address.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Password is required.";
  if (value.length < 6) return "Password must be at least 6 characters.";
  return null;
}

export function slugifySubdomain(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}

export function validateSubdomain(value: string): string | null {
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) return "Subdomain is required.";
  if (!SUBDOMAIN_REGEX.test(cleaned)) {
    return "Use 3–100 lowercase letters, numbers, or hyphens (cannot start/end with hyphen).";
  }
  return null;
}
