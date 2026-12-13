const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../user/user.model");
const OTP = require("./auth.model");
const transporter = require("../../config/mailer");
const {
  isTwilioConfigured,
  isTwilioVerifyConfigured,
  sendSmsOtp,
  checkSmsVerifyOtp,
} = require("../../config/twilio");

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const isMailerConfigured = () =>
  Boolean(
    process.env.BREVO_API_KEY || (process.env.EMAIL_USER && process.env.EMAIL_PASS)
  );

const normalizePhone = (rawPhone) => {
  const cleaned = String(rawPhone || "").replace(/[\s\-().]/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) return cleaned;
  if (/^0\d{10}$/.test(cleaned)) return `+91${cleaned.slice(1)}`;
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  return `+${cleaned}`;
};

const isValidE164Phone = (phone) => /^\+[1-9]\d{7,14}$/.test(phone);

// ==================
// SEND OTP
// ==================
const sendOtp = async (req, res) => {
  try {
    const { email, phone, username, type = "signup" } = req.body;

    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const normalizedPhone = phone ? normalizePhone(phone) : "";

    if (!normalizedEmail && !normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Email or mobile number is required",
      });
    }

    if (normalizedPhone && !isValidE164Phone(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid mobile number with country code (e.g. +919876543210)",
      });
    }

    const isPhoneChannel = Boolean(normalizedPhone && !normalizedEmail);
    const channelFilter = isPhoneChannel
      ? { phone: normalizedPhone }
      : { email: normalizedEmail };

    if (type === "signup") {
      const existingUser = await User.findOne(channelFilter);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: isPhoneChannel
            ? "Mobile number already exists"
            : "Email already exists",
        });
      }

      if (username) {
        const existingUsername = await User.findOne({
          username: username.trim().toLowerCase(),
        });
        if (existingUsername) {
          return res.status(400).json({
            success: false,
            message: "Username already taken, please try another",
          });
        }
      }
    } else if (type === "login") {
      const existingUser = await User.findOne(channelFilter);
      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: isPhoneChannel
            ? "No account found with this mobile number"
            : "No account found with this email",
        });
      }
    }

    const usingTwilioVerify = isPhoneChannel && isTwilioVerifyConfigured();

    // 6-digit numeric OTP (matches numeric-only OTP inputs on the client)
    const otp = usingTwilioVerify
      ? "TWILIO_VERIFY"
      : crypto.randomInt(100000, 1000000).toString();

    await OTP.deleteMany({ ...channelFilter, type });

    await OTP.create({
      ...channelFilter,
      otp,
      type,
      isVerified: false,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    let otpSent = false;
    if (isPhoneChannel) {
      if (isTwilioConfigured()) {
        try {
          await sendSmsOtp(normalizedPhone, otp);
          otpSent = true;
        } catch (smsErr) {
          console.warn(
            `Twilio SMS unavailable (${smsErr.message}), using demo OTP for ${normalizedPhone}: ${otp}`
          );
        }
      } else {
        console.log(`[DEV MOBILE OTP] Verification code for ${normalizedPhone}: ${otp}`);
      }
    } else if (isMailerConfigured()) {
      await transporter.sendMail({
        from: `"YouTube Clone" <${process.env.MAIL_USER || process.env.EMAIL_USER}>`,
        to: normalizedEmail,
        subject: "Email Verification OTP",
        html: `<h2>YouTube Clone Verification</h2><p>Your OTP is:</p><h1 style="color:#dc2626">${otp}</h1><p>Valid for 5 minutes.</p>`,
      });
      otpSent = true;
    } else {
      console.log(`[DEV OTP] Verification code for ${normalizedEmail}: ${otp}`);
    }

    const fallbackMessage = isPhoneChannel
      ? "Demo Mobile OTP generated (no SMS gateway configured)"
      : "OTP generated (SMTP not configured — check server console or toast)";

    res.status(200).json({
      success: true,
      message: otpSent
        ? isPhoneChannel
          ? "OTP sent to your mobile number"
          : "OTP sent to your email"
        : fallbackMessage,
      ...(otpSent || (process.env.NODE_ENV === "production" && !isPhoneChannel)
        ? {}
        : { devOtp: otp }),
    });
  } catch (error) {
    console.error("Send OTP Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================
// VERIFY OTP
// ==================
const verifyOtp = async (req, res) => {
  try {
    const { email, phone, otp, type = "signup" } = req.body;

    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const normalizedPhone = phone ? normalizePhone(phone) : "";

    if ((!normalizedEmail && !normalizedPhone) || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email or mobile number and OTP are required",
      });
    }

    const isPhoneChannel = Boolean(normalizedPhone && !normalizedEmail);
    const channelFilter = isPhoneChannel
      ? { phone: normalizedPhone }
      : { email: normalizedEmail };

    let otpRecord;
    if (isPhoneChannel && isTwilioVerifyConfigured()) {
      otpRecord = await OTP.findOne({
        ...channelFilter,
        type,
      });

      if (!otpRecord || new Date() > otpRecord.expiresAt) {
        return res.status(400).json({
          success: false,
          message: otpRecord ? "OTP has expired" : "Invalid OTP",
        });
      }

      const approved = await checkSmsVerifyOtp(normalizedPhone, otp.trim());
      if (!approved) {
        return res.status(400).json({ success: false, message: "Invalid OTP" });
      }
    } else {
      otpRecord = await OTP.findOne({
        ...channelFilter,
        otp: otp.trim(),
        type,
      });

      if (!otpRecord) {
        return res.status(400).json({ success: false, message: "Invalid OTP" });
      }

      if (new Date() > otpRecord.expiresAt) {
        return res.status(400).json({ success: false, message: "OTP has expired" });
      }
    }

    otpRecord.isVerified = true;
    await otpRecord.save();

    // Also mark existing user verified if one already exists
    const user = await User.findOneAndUpdate(
      channelFilter,
      { isVerified: true },
      { new: true }
    ).select("-password");

    if (type === "login") {
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      await OTP.deleteMany({ ...channelFilter, type: "login" });
      const token = generateToken(user._id);
      return res.status(200).json({
        success: true,
        message: "OTP verified successfully",
        token,
        user,
      });
    }

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================
// SIGNUP
// ==================
const signup = async (req, res) => {
  try {
    const {
      email,
      phone,
      password,
      fullName,
      username: requestedUsername,
      otp,
    } = req.body;

    const normalizedEmail = email ? email.trim().toLowerCase() : "";
    const normalizedPhone = phone ? normalizePhone(phone) : "";

    if ((!normalizedEmail && !normalizedPhone) || !password) {
      return res.status(400).json({
        success: false,
        message: "Email or mobile number and password are required",
      });
    }

    if (normalizedPhone && !isValidE164Phone(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid mobile number with country code",
      });
    }

    const isPhoneSignup = Boolean(normalizedPhone && !normalizedEmail);
    const channelFilter = isPhoneSignup
      ? { phone: normalizedPhone }
      : { email: normalizedEmail };

    const existingUser = await User.findOne(channelFilter);
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    // Require verified OTP record for signup (or matching OTP code for non-Verify flows)
    const otpQuery =
      isPhoneSignup && isTwilioVerifyConfigured()
        ? { ...channelFilter, type: "signup", isVerified: true }
        : otp
          ? {
              ...channelFilter,
              type: "signup",
              $or: [{ isVerified: true }, { otp: otp.trim() }],
            }
          : { ...channelFilter, type: "signup", isVerified: true };

    const otpRecord = await OTP.findOne(otpQuery);
    if (!otpRecord || new Date() > otpRecord.expiresAt) {
      return res.status(400).json({
        success: false,
        message: isPhoneSignup
          ? "Please verify your mobile number with a valid OTP first"
          : "Please verify your email with a valid OTP first",
      });
    }

    const baseUsername = isPhoneSignup
      ? `user_${normalizedPhone.slice(-4)}`
      : normalizedEmail.split("@")[0];
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const username = requestedUsername
      ? requestedUsername.trim().toLowerCase()
      : `${baseUsername}_${randomId}`;

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: "Username already taken, please try another",
      });
    }

    const userPayload = {
      password, // Hashed by user.model.js pre-save hook
      fullName: fullName || baseUsername,
      username,
      isVerified: true,
    };
    if (normalizedEmail) userPayload.email = normalizedEmail;
    if (normalizedPhone) userPayload.phone = normalizedPhone;

    const user = await User.create(userPayload);

    await OTP.deleteMany({ ...channelFilter, type: "signup" });

    const token = generateToken(user._id);

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      token,
      user: userResponse,
    });
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================
// LOGIN
// ==================
const login = async (req, res) => {
  try {
    const { email, identifier, password } = req.body;
    const rawIdentifier = (email || identifier || "").trim();

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email or mobile number and password are required",
      });
    }

    const isEmailInput = rawIdentifier.includes("@");
    const query = isEmailInput
      ? { email: rawIdentifier.toLowerCase() }
      : { phone: normalizePhone(rawIdentifier) };

    const user = await User.findOne(query).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = generateToken(user._id);

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      token,
      user: userResponse,
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================
// OAUTH LOGIN
// ==================
const oauthLogin = async (req, res) => {
  try {
    const { email, fullName, profilePic } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email required" });
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      const baseUsername = email.split("@")[0];
      const randomId = Math.floor(1000 + Math.random() * 9000);
      const username = `${baseUsername}_${randomId}`;

      user = await User.create({
        email: email.toLowerCase(),
        fullName: fullName || baseUsername,
        username,
        profilePic,
        isVerified: true,
        // Set password to a random long string so it's impossible to guess
        password: crypto.randomBytes(32).toString("hex"),
      });
    }

    const token = generateToken(user._id);

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      token,
      user: userResponse,
    });
  } catch (error) {
    console.error("OAuth Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==================
// PROFILE
// ==================
const profile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("Profile Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { sendOtp, verifyOtp, signup, login, oauthLogin, profile };
