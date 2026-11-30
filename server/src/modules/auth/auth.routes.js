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

// ====================
// PUBLIC ROUTES
// ====================

// OTP Verification
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);

// Signup
router.post("/signup", signup);

// Login
router.post("/login", login);

// Google / GitHub OAuth
router.post("/oauth", oauthLogin);

// ====================
// PROTECTED ROUTES
// ====================

// Get current user
router.get("/profile", protect, profile);

module.exports = router;