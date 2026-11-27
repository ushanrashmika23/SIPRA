const crypto = require("crypto");

/**
 * Generates a numeric OTP code of the given length (default 6 digits).
 * @param {number} length
 * @returns {string}
 */
function generateOtp(length = 6) {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(crypto.randomInt(min, max + 1));
}

/**
 * Returns a Date representing OTP expiration time from now.
 * @param {number} minutes
 * @returns {Date}
 */
function getOtpExpiry(minutes = 10) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

module.exports = {
  generateOtp,
  getOtpExpiry,
};
