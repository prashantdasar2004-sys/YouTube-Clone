const express = require("express");

const router = express.Router();

const {
  sendOtp,
  verifyOtp,
  signup,
  login,
  oauthLogin,
  profile,
} = require("./auth.controller");

const protect = require("../../middlewares/auth.middleware");
const { otpLimiter, authLimiter } = require("../../middlewares/rateLimit.middleware");

// ====================
// PUBLIC ROUTES
// ====================

// OTP Verification
router.post("/send-otp", otpLimiter, sendOtp);
router.post("/verify-otp", otpLimiter, verifyOtp);

// Signup
router.post("/signup", authLimiter, signup);

// Login
router.post("/login", authLimiter, login);

// Google / GitHub OAuth
router.post("/oauth", oauthLogin);

// ====================
// PROTECTED ROUTES
// ====================

// Get current user
router.get("/profile", protect, profile);

module.exports = router;