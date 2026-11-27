const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "sipra_access_secret_change_me";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "sipra_refresh_secret_change_me";
const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

/**
 * Generates a short-lived JWT access token for the given user.
 * @param {object} user
 * @returns {string}
 */
function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      phone: user.phone,
      email: user.email || null,
      type: "access",
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

/**
 * Generates a long-lived JWT refresh token for the given user.
 * @param {object} user
 * @returns {string}
 */
function generateRefreshToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      type: "refresh",
    },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );
}

/**
 * Verifies an access token and returns its decoded payload.
 * @param {string} token
 * @returns {object}
 */
function verifyAccessToken(token) {
  const payload = jwt.verify(token, ACCESS_SECRET);
  if (payload.type !== "access") {
    throw new Error("Invalid token type");
  }
  return payload;
}

/**
 * Verifies a refresh token and returns its decoded payload.
 * @param {string} token
 * @returns {object}
 */
function verifyRefreshToken(token) {
  const payload = jwt.verify(token, REFRESH_SECRET);
  if (payload.type !== "refresh") {
    throw new Error("Invalid token type");
  }
  return payload;
}

/**
 * Computes a SHA-256 hex digest for storing refresh tokens safely in DB.
 * @param {string} token
 * @returns {string}
 */
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
};
