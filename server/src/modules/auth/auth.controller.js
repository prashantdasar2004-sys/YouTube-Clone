const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../user/user.model");
const OTP = require("./auth.model");
const transporter = require("../../config/mailer");

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const isMailerConfigured = () =>
  Boolean(
    process.env.BREVO_API_KEY || (process.env.EMAIL_USER && process.env.EMAIL_PASS)
  );

// ==================
// SEND OTP
// ==================
const sendOtp = async (req, res) => {
  try {
    const { email, username, type = "signup" } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (type === "signup") {
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        return res.status(400).json({ success: false, message: "Email already exists" });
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
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: "No account found with this email",
        });
      }
    }

    // 6-digit numeric OTP (matches numeric-only OTP inputs on the client)
    const otp = crypto.randomInt(100000, 1000000).toString();

    await OTP.deleteMany({ email: normalizedEmail, type });

    await OTP.create({
      email: normalizedEmail,
      otp,
      type,
      isVerified: false,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    let mailSent = false;
    if (isMailerConfigured()) {
      await transporter.sendMail({
        from: `"YouTube Clone" <${process.env.MAIL_USER || process.env.EMAIL_USER}>`,
        to: normalizedEmail,
        subject: "Email Verification OTP",
        html: `<h2>YouTube Clone Verification</h2><p>Your OTP is:</p><h1 style="color:#dc2626">${otp}</h1><p>Valid for 5 minutes.</p>`,
      });
      mailSent = true;
    } else {
      console.log(`[DEV OTP] Verification code for ${normalizedEmail}: ${otp}`);
    }

    res.status(200).json({
      success: true,
      message: mailSent
        ? "OTP sent to your email"
        : "OTP generated (SMTP not configured — check server console or toast)",
      ...(mailSent || process.env.NODE_ENV === "production" ? {} : { devOtp: otp }),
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
    const { email, otp, type = "signup" } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const otpRecord = await OTP.findOne({
      email: normalizedEmail,
      otp: otp.trim(),
      type,
    });

    if (!otpRecord) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    if (new Date() > otpRecord.expiresAt) {
      return res.status(400).json({ success: false, message: "OTP has expired" });
    }

    otpRecord.isVerified = true;
    await otpRecord.save();

    // Also mark existing user verified if one already exists
    const user = await User.findOneAndUpdate(
      { email: normalizedEmail },
      { isVerified: true },
      { new: true }
    ).select("-password");

    if (type === "login") {
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      await OTP.deleteMany({ email: normalizedEmail, type: "login" });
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
    const { email, password, fullName, username: requestedUsername, otp } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    // Require verified OTP record for signup
    const otpQuery = otp
      ? { email: normalizedEmail, otp: otp.trim(), type: "signup" }
      : { email: normalizedEmail, type: "signup", isVerified: true };

    const otpRecord = await OTP.findOne(otpQuery);
    if (!otpRecord || new Date() > otpRecord.expiresAt) {
      return res.status(400).json({
        success: false,
        message: "Please verify your email with a valid OTP first",
      });
    }

    const baseUsername = normalizedEmail.split("@")[0];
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

    const user = await User.create({
      email: normalizedEmail,
      password, // Hashed by user.model.js pre-save hook
      fullName: fullName || baseUsername,
      username,
      isVerified: true,
    });

    await OTP.deleteMany({ email: normalizedEmail, type: "signup" });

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
    const loginIdentifier = (email || identifier || "").trim().toLowerCase();

    if (!loginIdentifier || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: loginIdentifier }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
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
