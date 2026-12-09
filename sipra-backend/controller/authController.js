const bcrypt = require("bcrypt");
const prisma = require("../util/prisma");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
} = require("../util/token");
const { generateOtp, getOtpExpiry } = require("../util/otp");
const { normalizeAndValidatePhone } = require("../util/phone");
const NotificationContext = require("../util/notification/NotificationContext");
const { sanitizeUser } = require("../middleware/authMiddleware");
const ResponseEntity = require("../util/responseEntity");

const BCRYPT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES || 10);

/**
 * Finds a user by phone, email, or a generic identifier (phone or email).
 * Enforces country-code format when a phone number is provided.
 */
async function findUserByIdentifier({ identifier, phone, email }) {
  const raw = (identifier || phone || email || "").trim();
  if (!raw) return null;

  const isEmail = raw.includes("@");
  const lookup = isEmail ? raw.toLowerCase() : normalizeAndValidatePhone(raw);

  return prisma.user.findFirst({
    where: {
      OR: [{ phone: lookup }, { email: lookup }],
    },
    include: {
      teacher: { select: { id: true } },
      staff: { select: { id: true } },
      student: { select: { id: true } },
    },
  });
}

/**
 * Generates access & refresh tokens, persists hashed refresh token on User, and returns both.
 */
async function issueSessionTokens(user) {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: hashToken(refreshToken) },
  });

  return { accessToken, refreshToken };
}

/**
 * Generates a fresh OTP, persists it on User, and dispatches it via the selected channel strategy.
 */
async function dispatchOtp(user, channel, subject, messagePrefix) {
  const resolvedChannel = (channel || "whatsapp").toLowerCase();
  const recipient = resolvedChannel === "email" ? user.email : user.phone;

  if (!recipient) {
    const missingField = resolvedChannel === "email" ? "email" : "phone";
    const err = new Error(`User does not have a registered ${missingField} address`);
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtp(6);
  const otpExpiresAt = getOtpExpiry(OTP_EXPIRY_MINUTES);

  await prisma.user.update({
    where: { id: user.id },
    data: { otp, otpExpiresAt },
  });

  const notifier = NotificationContext.forChannel(resolvedChannel);
  const delivery = await notifier.send({
    to: recipient,
    subject,
    message: `${messagePrefix} Your verification code is ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    otp,
    ...(resolvedChannel === "whatsapp" && user.email
      ? { fallback: { channel: "email", to: user.email } }
      : {}),
  });

  return { channel: delivery.channel || resolvedChannel, delivery };
}

/**
 * Shared OTP validation helper.
 */
async function verifyUserOtp(user, otp) {
  if (!user.otp || !user.otpExpiresAt) {
    return { valid: false, status: 400, message: "No active OTP found. Please request a new one." };
  }
  if (user.otpExpiresAt < new Date()) {
    return { valid: false, status: 400, message: "OTP has expired. Please request a new one." };
  }
  if (user.otp !== String(otp).trim()) {
    return { valid: false, status: 400, message: "Invalid OTP code." };
  }
  return { valid: true };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    const { phone, password, fName, lName, email, channel } = req.body;

    if (!phone || !password || !fName || !lName) {
      return ResponseEntity.badRequest(res, "phone, password, fName, and lName are required");
    }

    if (String(password).length < 6) {
      return ResponseEntity.badRequest(res, "Password must be at least 6 characters long");
    }

    const normalizedPhone = normalizeAndValidatePhone(phone);

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: normalizedPhone },
          ...(email ? [{ email: email.trim().toLowerCase() }] : []),
        ],
      },
    });

    if (existingUser) {
      return ResponseEntity.conflict(res, "A user with this phone or email already exists");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        phone: normalizedPhone,
        email: email ? email.trim().toLowerCase() : null,
        passwordHash,
        fName: fName.trim(),
        lName: lName.trim(),
        isVerified: false,
      },
    });

    const selectedChannel = channel || "whatsapp";
    const { delivery } = await dispatchOtp(
      user,
      selectedChannel,
      "Verify your SIPRA account",
      `Welcome ${user.fName}!`
    );

    return ResponseEntity.created(res, `Registration successful. OTP sent via ${delivery.channel}.`, {
      user: sanitizeUser(user),
      delivery,
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Registration failed"
    );
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { identifier, phone, email, password } = req.body;

    if ((!identifier && !phone && !email) || !password) {
      return ResponseEntity.badRequest(res, "Phone/email identifier and password are required");
    }

    const user = await findUserByIdentifier({ identifier, phone, email });
    if (!user) {
      return ResponseEntity.unauthorized(res, "Invalid credentials");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return ResponseEntity.unauthorized(res, "Invalid credentials");
    }

    if (!user.isVerified) {
      return ResponseEntity.forbidden(
        res,
        "Account is not verified. Please verify your OTP first.",
        { needsVerification: true }
      );
    }

    const tokens = await issueSessionTokens(user);

    return ResponseEntity.ok(res, "Login successful", {
      ...tokens,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return ResponseEntity.send(res, error.statusCode || 500, error.message || "Login failed");
  }
}

/**
 * POST /api/auth/login-otp
 * Passwordless login using a one-time code (OTP) sent via WhatsApp or Email.
 */
async function loginWithOtp(req, res) {
  try {
    const { identifier, phone, email, otp } = req.body;

    if ((!identifier && !phone && !email) || !otp) {
      return ResponseEntity.badRequest(res, "Phone/email identifier and otp are required");
    }

    const user = await findUserByIdentifier({ identifier, phone, email });
    if (!user) {
      return ResponseEntity.unauthorized(res, "Invalid credentials");
    }

    const check = await verifyUserOtp(user, otp);
    if (!check.valid) {
      return ResponseEntity.send(res, check.status, check.message);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        otp: null,
        otpExpiresAt: null,
      },
      include: {
        teacher: { select: { id: true } },
        staff: { select: { id: true } },
        student: { select: { id: true } },
      },
    });

    const tokens = await issueSessionTokens(updatedUser);

    return ResponseEntity.ok(res, "Login with one-time code successful", {
      ...tokens,
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "One-time code login failed"
    );
  }
}

/**
 * POST /api/auth/send-otp
 * Sends or resends an OTP via "whatsapp" or "email".
 */
async function sendOtp(req, res) {
  try {
    const { identifier, phone, email, channel } = req.body;
    const user = await findUserByIdentifier({ identifier, phone, email });

    if (!user) {
      return ResponseEntity.notFound(res, "User not found");
    }

    const resolvedChannel = channel || "whatsapp";
    const { delivery } = await dispatchOtp(
      user,
      resolvedChannel,
      "SIPRA Verification Code",
      `Hello ${user.fName},`
    );

    return ResponseEntity.ok(res, `OTP sent successfully via ${delivery.channel}`, {
      delivery,
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to send OTP"
    );
  }
}

/**
 * POST /api/auth/verify-otp
 * Verifies OTP for phone or email and issues session tokens.
 */
async function verifyOtp(req, res) {
  try {
    const { identifier, phone, email, otp } = req.body;
    if ((!identifier && !phone && !email) || !otp) {
      return ResponseEntity.badRequest(res, "Phone/email identifier and otp are required");
    }

    const user = await findUserByIdentifier({ identifier, phone, email });
    if (!user) {
      return ResponseEntity.notFound(res, "User not found");
    }

    const check = await verifyUserOtp(user, otp);
    if (!check.valid) {
      return ResponseEntity.send(res, check.status, check.message);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        otp: null,
        otpExpiresAt: null,
      },
      include: {
        teacher: { select: { id: true } },
        staff: { select: { id: true } },
        student: { select: { id: true } },
      },
    });

    const tokens = await issueSessionTokens(updatedUser);

    return ResponseEntity.ok(res, "OTP verified successfully", {
      ...tokens,
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "OTP verification failed"
    );
  }
}

/**
 * POST /api/auth/verify-phone
 * Dedicated endpoint to verify a user's phone number with OTP.
 */
async function verifyPhone(req, res) {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    return ResponseEntity.badRequest(res, "phone and otp are required");
  }
  req.body.identifier = phone;
  return verifyOtp(req, res);
}

/**
 * POST /api/auth/verify-email
 * Dedicated endpoint to verify a user's email address with OTP.
 */
async function verifyEmail(req, res) {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return ResponseEntity.badRequest(res, "email and otp are required");
  }
  req.body.identifier = email;
  return verifyOtp(req, res);
}

/**
 * POST /api/auth/auto-login
 * Validates an existing access token or transparently refreshes session using refreshToken.
 */
async function autoLogin(req, res) {
  try {
    const authHeader = req.headers.authorization;
    const accessToken =
      authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const refreshToken = req.body?.refreshToken || req.headers["x-refresh-token"];

    if (accessToken) {
      try {
        const payload = verifyAccessToken(accessToken);
        const user = await prisma.user.findUnique({ where: { id: payload.sub } });
        if (user && user.isVerified) {
          return ResponseEntity.ok(res, "Auto-login successful", {
            authenticated: true,
            refreshed: false,
            accessToken,
            user: sanitizeUser(user),
          });
        }
      } catch (_err) {
        // Fall through to refreshToken validation if accessToken is expired/invalid
      }
    }

    if (!refreshToken) {
      return ResponseEntity.unauthorized(
        res,
        "Auto-login failed: valid accessToken or refreshToken is required"
      );
    }

    const refreshPayload = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({ where: { id: refreshPayload.sub } });

    if (!user || !user.refreshToken || user.refreshToken !== hashToken(refreshToken)) {
      return ResponseEntity.unauthorized(
        res,
        "Auto-login failed: invalid or revoked refresh token"
      );
    }

    if (!user.isVerified) {
      return ResponseEntity.forbidden(res, "Account is not verified");
    }

    const tokens = await issueSessionTokens(user);

    return ResponseEntity.ok(res, "Auto-login successful (session refreshed)", {
      authenticated: true,
      refreshed: true,
      ...tokens,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return ResponseEntity.unauthorized(res, "Auto-login failed: invalid or expired session");
  }
}

/**
 * POST /api/auth/refresh-token
 */
async function refreshToken(req, res) {
  try {
    const incomingToken = req.body?.refreshToken || req.headers["x-refresh-token"];
    if (!incomingToken) {
      return ResponseEntity.badRequest(res, "refreshToken is required");
    }

    const payload = verifyRefreshToken(incomingToken);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });

    if (!user || !user.refreshToken || user.refreshToken !== hashToken(incomingToken)) {
      return ResponseEntity.unauthorized(res, "Invalid or revoked refresh token");
    }

    const tokens = await issueSessionTokens(user);

    return ResponseEntity.ok(res, "Tokens refreshed successfully", tokens);
  } catch (error) {
    return ResponseEntity.unauthorized(res, "Invalid or expired refresh token");
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res) {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { refreshToken: null },
    });

    return ResponseEntity.ok(res, "Logged out successfully");
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Logout failed");
  }
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  return ResponseEntity.ok(res, "User profile fetched successfully", {
    user: req.user,
    tenantId: req.tenantId,
  });
}

/**
 * POST /api/auth/forgot-password
 */
async function forgotPassword(req, res) {
  try {
    const { identifier, phone, email, channel } = req.body;
    const user = await findUserByIdentifier({ identifier, phone, email });

    if (!user) {
      return ResponseEntity.notFound(res, "User not found");
    }

    const resolvedChannel = channel || "whatsapp";
    const { delivery } = await dispatchOtp(
      user,
      resolvedChannel,
      "SIPRA Password Reset",
      `Hello ${user.fName}, you requested a password reset.`
    );

    return ResponseEntity.ok(res, `Password reset OTP sent via ${delivery.channel}`, {
      delivery,
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to initiate password reset"
    );
  }
}

/**
 * POST /api/auth/reset-password
 */
async function resetPassword(req, res) {
  try {
    const { identifier, phone, email, otp, newPassword } = req.body;
    if ((!identifier && !phone && !email) || !otp || !newPassword) {
      return ResponseEntity.badRequest(
        res,
        "Phone/email identifier, otp, and newPassword are required"
      );
    }

    if (String(newPassword).length < 6) {
      return ResponseEntity.badRequest(res, "newPassword must be at least 6 characters long");
    }

    const user = await findUserByIdentifier({ identifier, phone, email });
    if (!user) {
      return ResponseEntity.notFound(res, "User not found");
    }

    const check = await verifyUserOtp(user, otp);
    if (!check.valid) {
      return ResponseEntity.send(res, check.status, check.message);
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        otp: null,
        otpExpiresAt: null,
        refreshToken: null,
      },
    });

    return ResponseEntity.ok(
      res,
      "Password reset successful. Please log in with your new password."
    );
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Password reset failed"
    );
  }
}

/**
 * POST /api/auth/change-password
 */
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return ResponseEntity.badRequest(res, "currentPassword and newPassword are required");
    }

    if (String(newPassword).length < 6) {
      return ResponseEntity.badRequest(res, "newPassword must be at least 6 characters long");
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return ResponseEntity.notFound(res, "User not found");
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return ResponseEntity.unauthorized(res, "Current password is incorrect");
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        refreshToken: null,
      },
    });

    return ResponseEntity.ok(res, "Password changed successfully. Please log in again.");
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Password change failed");
  }
}

module.exports = {
  register,
  login,
  loginWithOtp,
  sendOtp,
  verifyOtp,
  verifyPhone,
  verifyEmail,
  autoLogin,
  refreshToken,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
};
