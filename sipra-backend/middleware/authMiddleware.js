const prisma = require("../util/prisma");
const { verifyAccessToken } = require("../util/token");
const ResponseEntity = require("../util/responseEntity");

/**
 * Strips sensitive fields before returning user data in responses.
 * @param {object} user
 * @returns {object}
 */
function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, otp, otpExpiresAt, refreshToken, ...safeUser } = user;
  return safeUser;
}

/**
 * Express middleware that verifies the Bearer access token,
 * captures the optional X-Tenant-ID header, and loads the User.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return ResponseEntity.unauthorized(res, "Access token is required");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return ResponseEntity.unauthorized(res, "Access token is required");
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      return ResponseEntity.unauthorized(res, "User associated with token no longer exists");
    }

    const rawSubdomain = req.headers["x-tenant-subdomain"];
    req.tenantSubdomain =
      typeof rawSubdomain === "string" && rawSubdomain.trim()
        ? rawSubdomain.trim().toLowerCase()
        : null;
    req.user = sanitizeUser(user);

    return next();
  } catch (error) {
    return ResponseEntity.unauthorized(res, "Invalid or expired access token");
  }
}

module.exports = {
  authenticate,
  sanitizeUser,
};
