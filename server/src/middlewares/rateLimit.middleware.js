const rateLimit = require("express-rate-limit");

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  });

// Strict limiter for OTP generation and verification
const otpLimiter = createLimiter(
  15 * 60 * 1000,
  15,
  "Too many OTP requests. Please wait 15 minutes before trying again."
);

// Limiter for password login and signup
const authLimiter = createLimiter(
  15 * 60 * 1000,
  30,
  "Too many authentication attempts. Please try again later."
);

// General API protection
const apiLimiter = createLimiter(
  15 * 60 * 1000,
  600,
  "Too many requests from this IP. Please slow down."
);

module.exports = {
  otpLimiter,
  authLimiter,
  apiLimiter,
};
