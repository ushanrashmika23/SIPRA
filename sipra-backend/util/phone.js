const E164_REGEX = /^\+[1-9]\d{7,14}$/;

/**
 * Normalizes a phone string by removing spaces, dashes, and parentheses,
 * and validates that it includes a leading `+` and country code (E.164 format).
 * @param {string} phone
 * @returns {string} Normalized E.164 phone number (e.g. "+94771234567")
 */
function normalizeAndValidatePhone(phone) {
  const cleaned = String(phone || "")
    .trim()
    .replace(/[\s\-()]/g, "");

  if (!E164_REGEX.test(cleaned)) {
    const err = new Error(
      "Phone number must include country code in E.164 format (e.g. +94771234567)"
    );
    err.statusCode = 400;
    throw err;
  }

  return cleaned;
}

module.exports = {
  normalizeAndValidatePhone,
  E164_REGEX,
};
