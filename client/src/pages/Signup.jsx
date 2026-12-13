import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaGoogle,
  FaGithub,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import toast from "react-hot-toast";
import {
  oauthLoginUser,
  sendOtp,
  signupUser,
  verifyOtp,
} from "../services/api";
import OTPVerification from "./OTPVerification";


const Signup = () => {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [signupMethod, setSignupMethod] = useState("email"); // "email" | "mobile"
  const [step, setStep] = useState("form");
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const isPhoneValid = (value) => {
    const digits = String(value || "").replace(/[\s\-().+]/g, "");
    return /^\d{10,15}$/.test(digits);
  };

  // Validation function
  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    if (signupMethod === "mobile") {
      if (!formData.phone.trim()) {
        newErrors.phone = "Mobile number is required";
      } else if (!isPhoneValid(formData.phone)) {
        newErrors.phone = "Enter a valid 10–15 digit mobile number (e.g. +919876543210)";
      }
    } else {
      if (!formData.email.trim()) {
        newErrors.email = "Email is required";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = "Please enter a valid email";
      }
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: "",
      });
    }
  };

  const requestOtp = async () => {
    const payload =
      signupMethod === "mobile"
        ? { phone: formData.phone, username: formData.username, type: "signup" }
        : { email: formData.email, username: formData.username, type: "signup" };

    const res = await sendOtp(payload);

    if (res.data?.devOtp) {
      setDevOtpHint(res.data.devOtp);
      toast.success(`Dev OTP: ${res.data.devOtp}`, {
        duration: 8000,
      });
    } else {
      setDevOtpHint("");
      toast.success(
        res.data?.message ||
          (signupMethod === "mobile"
            ? "OTP sent to your mobile number!"
            : "OTP sent to your email!")
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Please fix the errors above");
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await requestOtp();
      setOtp("");
      setStep("otp");
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to send OTP. Please try again.";

      setErrors({ submit: errorMsg });
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) return;

    setLoading(true);
    setErrors({});

    try {
      const contactPayload =
        signupMethod === "mobile"
          ? { phone: formData.phone }
          : { email: formData.email };

      await verifyOtp({
        ...contactPayload,
        otp,
        type: "signup",
      });

      const res = await signupUser({
        fullName: formData.fullName,
        username: formData.username,
        password: formData.password,
        ...contactPayload,
        otp,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(res.data.user)
      );

      toast.success(
        signupMethod === "mobile"
          ? "Mobile number verified! Account created successfully."
          : "Email verified! Account created successfully."
      );
      navigate("/");
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "OTP verification failed. Please try again.";

      setErrors({ submit: errorMsg });
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setErrors({});

    try {
      await requestOtp();
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to resend OTP.";

      setErrors({ submit: errorMsg });
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignup = async (providerName) => {
    const label = providerName === "github" ? "GitHub" : "Google";
    try {
      setLoading(true);
      const { signInWithOAuthProvider } = await import("../firebase");
      const profile = await signInWithOAuthProvider(providerName);
      const res = await oauthLoginUser(profile);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      toast.success(`Account created via ${label} successfully!`);
      navigate("/");
    } catch (error) {
      console.error(`${label} OAuth error:`, error);
      if (error?.code === "auth/popup-closed-by-user") {
        toast.error(`${label} sign-up was cancelled`);
      } else if (error?.code === "auth/account-exists-with-different-credential") {
        toast.error(
          "An account already exists with this email. Try logging in with Google, Email OTP, or Password."
        );
      } else {
        toast.error(error.response?.data?.message || error.message || `${label} signup failed`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = () => handleOAuthSignup("google");

  const handleGithubSignup = () => handleOAuthSignup("github");


  return (
    <div className="min-h-screen bg-[#ededed] flex items-center justify-center px-4 py-8">
      <div className="bg-[#f8f8f8] w-full max-w-md rounded-[32px] shadow-md px-10 py-10">
        {/* Logo */}
        <div className="flex justify-center mb-4">
          <img
            src="https://cdn-icons-png.flaticon.com/512/1384/1384060.png"
            alt="youtube"
            className="w-16"
          />
        </div>

        <h1 className="text-5xl font-bold text-center text-black">
          {step === "otp"
            ? signupMethod === "mobile"
              ? "Verify Mobile"
              : "Verify Email"
            : "Create Account"}
        </h1>

        <p className="text-center text-gray-500 mt-3 mb-8 text-lg">
          {step === "otp"
            ? signupMethod === "mobile"
              ? "Enter the 6-digit code sent to your mobile number"
              : "Enter the 6-digit code sent to your email"
            : "Join YouTube Clone"}
        </p>

        {step === "otp" ? (
          <>
            {devOtpHint && (
              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl mb-4 text-center border border-amber-300 text-sm">
                {signupMethod === "mobile"
                  ? "Free Demo Mode (No SMS gateway configured)."
                  : "SMTP is not configured."}{" "}
                OTP: <strong className="font-mono text-base">{devOtpHint}</strong>
              </div>
            )}

            {errors.submit && (
              <div className="bg-red-100 text-red-700 p-3 rounded-xl mb-4 text-center border border-red-300">
                {errors.submit}
              </div>
            )}

            <OTPVerification
              identifier={signupMethod === "mobile" ? formData.phone : formData.email}
              authType={signupMethod === "mobile" ? "phone" : "email"}
              otp={otp}
              setOtp={setOtp}
              loading={loading}
              onVerify={handleVerifyOtp}
              onResend={handleResendOtp}
              submitLabel="Verify OTP & Create Account"
            />

            <button
              type="button"
              onClick={() => {
                setStep("form");
                setOtp("");
                setErrors({});
              }}
              className="w-full mt-4 text-gray-600 hover:text-black text-sm font-semibold"
            >
              ← Back to edit details
            </button>
          </>
        ) : (
          <>
        {/* Google */}
        <button
          type="button"
          onClick={handleGoogleSignup}
          className="w-full border border-gray-300 rounded-2xl py-4 flex items-center justify-center gap-3 font-semibold text-lg hover:bg-gray-100 transition text-black"
        >
          <FaGoogle className="text-red-500" />
          Continue with Google
        </button>

        {/* GitHub */}
        <button
          type="button"
          onClick={handleGithubSignup}
          className="w-full bg-[#101114] text-white rounded-2xl py-4 flex items-center justify-center gap-3 font-semibold text-lg mt-5 hover:opacity-90 transition"
        >
          <FaGithub />
          Continue with GitHub
        </button>

        {/* Divider */}
        <div className="flex items-center my-8">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="px-5 text-gray-500 text-xl">
            OR
          </span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>

        {/* Signup Verification Method Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-gray-200 p-1 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => {
              setSignupMethod("email");
              setErrors({});
            }}
            className={`py-2.5 rounded-xl font-semibold text-sm transition ${
              signupMethod === "email"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
            }`}
          >
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setSignupMethod("mobile");
              setErrors({});
            }}
            className={`py-2.5 rounded-xl font-semibold text-sm transition ${
              signupMethod === "mobile"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
            }`}
          >
            Mobile OTP
          </button>
        </div>

        {/* Server Error */}
        {errors.submit && (
          <div className="bg-red-100 text-red-700 p-3 rounded-xl mb-4 text-center border border-red-300">
            {errors.submit}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {/* Full Name */}
          <div>
            <input
              type="text"
              name="fullName"
              placeholder="Full Name"
              value={formData.fullName}
              onChange={handleChange}
              className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                errors.fullName
                  ? "border-red-500"
                  : "border-gray-300"
              }`}
            />
            {errors.fullName && (
              <p className="text-red-500 text-sm mt-1">
                {errors.fullName}
              </p>
            )}
          </div>

          {/* Username */}
          <div>
            <input
              type="text"
              name="username"
              placeholder="Username"
              value={formData.username}
              onChange={handleChange}
              className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                errors.username
                  ? "border-red-500"
                  : "border-gray-300"
              }`}
            />
            {errors.username && (
              <p className="text-red-500 text-sm mt-1">
                {errors.username}
              </p>
            )}
          </div>

          {/* Email or Mobile Number */}
          {signupMethod === "mobile" ? (
            <div>
              <input
                type="tel"
                name="phone"
                placeholder="Mobile Number (e.g. +919876543210)"
                value={formData.phone}
                onChange={handleChange}
                className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                  errors.phone
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />
              {errors.phone && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.phone}
                </p>
              )}
            </div>
          ) : (
            <div>
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                  errors.email
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.email}
                </p>
              )}
            </div>
          )}

          {/* Password */}
          <div>
            <div className="relative">
              <input
                type={
                  showPassword ? "text" : "password"
                }
                name="password"
                placeholder="Password (min 6 characters)"
                value={formData.password}
                onChange={handleChange}
                className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                  errors.password
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />

              <button
                type="button"
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? (
                  <FaEyeSlash />
                ) : (
                  <FaEye />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">
                {errors.password}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white rounded-2xl py-4 text-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin">⏳</span>
                Sending OTP...
              </span>
            ) : (
              "Create Account"
            )}
          </button>
        </form>
          </>
        )}

        {/* Login Link */}
        <p className="text-center mt-8 text-gray-600 text-lg">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-red-600 font-semibold hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
