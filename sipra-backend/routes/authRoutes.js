const express = require("express");
const authController = require("../controller/authController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

// Public auth routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/login-otp", authController.loginWithOtp);
router.post("/send-otp", authController.sendOtp);
router.post("/verify-otp", authController.verifyOtp);
router.post("/verify-phone", authController.verifyPhone);
router.post("/verify-email", authController.verifyEmail);
router.post("/auto-login", authController.autoLogin);
router.post("/refresh-token", authController.refreshToken);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

// Protected auth routes
router.get("/me", authenticate, authController.getMe);
router.post("/logout", authenticate, authController.logout);
router.post("/change-password", authenticate, authController.changePassword);

module.exports = router;
