import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaGoogle,
  FaGithub,
  FaEye,
  FaEyeSlash,
  FaYoutube,
} from "react-icons/fa";
import toast from "react-hot-toast";
import API, { oauthLoginUser, sendOtp, verifyOtp } from "../services/api";
import OTPVerification from "./OTPVerification";


const Login = () => {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState("password"); // "password" | "otp" | "mobile"
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");

  const [formData, setFormData] = useState({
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

    if (loginMethod === "mobile") {
      if (!formData.phone.trim()) {
        newErrors.phone = "Mobile number is required";
      } else if (!isPhoneValid(formData.phone)) {
        newErrors.phone = "Enter a valid 10–15 digit mobile number (e.g. +919876543210)";
      }
    } else if (loginMethod === "otp") {
      if (!formData.email.trim()) {
        newErrors.email = "Email is required";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = "Please enter a valid email";
      }
    } else {
      const id = formData.email.trim();
      if (!id) {
        newErrors.email = "Email or mobile number is required";
      } else if (id.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
        newErrors.email = "Please enter a valid email";
      } else if (!id.includes("@") && !isPhoneValid(id)) {
        newErrors.email = "Enter a valid email or mobile number";
      }
      if (!formData.password) {
        newErrors.password = "Password is required";
      }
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

  const requestLoginOtp = async () => {
    const payload =
      loginMethod === "mobile"
        ? { phone: formData.phone, type: "login" }
        : { email: formData.email, type: "login" };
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
          (loginMethod === "mobile"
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
      if (loginMethod === "otp" || loginMethod === "mobile") {
        await requestLoginOtp();
        setOtp("");
        setOtpSent(true);
        return;
      }

      const res = await API.post(
        "/auth/login",
        {
          identifier: formData.email,
          password: formData.password,
        }
      );

      // Store token and user
      localStorage.setItem("token", res.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(res.data.user)
      );

      // Show success message
      toast.success(
        `Welcome back, ${res.data.user.fullName}!`
      );

      // Redirect to home
      navigate("/");
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        (loginMethod !== "password"
          ? "Failed to send OTP. Please try again."
          : "Login failed. Please try again.");

      setErrors({ submit: errorMsg });
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async () => {
    if (otp.length !== 6) return;

    setLoading(true);
    setErrors({});

    try {
      const res = await verifyOtp({
        ...(loginMethod === "mobile"
          ? { phone: formData.phone }
          : { email: formData.email }),
        otp,
        type: "login",
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(res.data.user)
      );

      toast.success(
        `Welcome back, ${res.data.user.fullName}!`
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

  const handleResendLoginOtp = async () => {
    setLoading(true);
    setErrors({});

    try {
      await requestLoginOtp();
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

  const handleOAuthLogin = async (providerName) => {
    const label = providerName === "github" ? "GitHub" : "Google";
    try {
      setLoading(true);
      const { signInWithOAuthProvider } = await import("../firebase");
      const profile = await signInWithOAuthProvider(providerName);
      const res = await oauthLoginUser(profile);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      toast.success(`${label} login successful!`);
      navigate("/");
    } catch (error) {
      console.error(`${label} OAuth error:`, error);
      if (error?.code === "auth/popup-closed-by-user") {
        toast.error(`${label} sign-in was cancelled`);
      } else if (error?.code === "auth/account-exists-with-different-credential") {
        toast.error(
          "An account already exists with this email. Try logging in with Google, Email OTP, or Password."
        );
      } else {
        toast.error(error.response?.data?.message || error.message || `${label} login failed`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => handleOAuthLogin("google");

  const handleGithubLogin = () => handleOAuthLogin("github");


  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at top, rgba(255, 0, 51, 0.14), transparent 45%), #0f0f0f",
      }}
    >
      <div className="bg-[#181818] border border-white/10 w-full max-w-md rounded-3xl shadow-2xl px-7 py-8 sm:px-9 sm:py-10 text-neutral-100">
        {/* Brand */}
        <Link to="/" className="flex items-center justify-center gap-2 mb-5">
          <FaYoutube color="#ff0033" size={34} />
          <span className="text-xl font-bold tracking-tight text-white">YouTube</span>
        </Link>

        <h1 className="text-2xl sm:text-3xl font-bold text-center text-white tracking-tight">
          Welcome Back
        </h1>

        <p className="text-center text-neutral-400 mt-1.5 mb-6 text-sm">
          Sign in to upload, subscribe, and save videos
        </p>

        {/* Google */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full bg-white text-neutral-900 rounded-xl py-3 flex items-center justify-center gap-2.5 font-semibold text-sm hover:bg-neutral-200 transition"
        >
          <FaGoogle className="text-red-500" />
          Continue with Google
        </button>

        {/* GitHub */}
        <button
          type="button"
          onClick={handleGithubLogin}
          disabled={loading}
          className="w-full bg-[#24262b] border border-white/10 text-white rounded-xl py-3 flex items-center justify-center gap-2.5 font-semibold text-sm mt-3 hover:bg-[#2f3238] transition"
        >
          <FaGithub />
          Continue with GitHub
        </button>

        {/* Divider */}
        <div className="flex items-center my-6">
          <div className="flex-1 border-t border-white/10"></div>
          <span className="px-3 text-neutral-500 text-xs font-semibold tracking-wider uppercase">
            or
          </span>
          <div className="flex-1 border-t border-white/10"></div>
        </div>

        {/* Login Method Switcher */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#121212] border border-white/10 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setLoginMethod("password");
              setOtpSent(false);
              setOtp("");
              setErrors({});
            }}
            className={`py-2 rounded-lg font-semibold text-xs transition ${
              loginMethod === "password"
                ? "bg-[#272727] text-white shadow-sm"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMethod("otp");
              setOtpSent(false);
              setOtp("");
              setErrors({});
            }}
            className={`py-2 rounded-lg font-semibold text-xs transition ${
              loginMethod === "otp"
                ? "bg-[#272727] text-white shadow-sm"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMethod("mobile");
              setOtpSent(false);
              setOtp("");
              setErrors({});
            }}
            className={`py-2 rounded-lg font-semibold text-xs transition ${
              loginMethod === "mobile"
                ? "bg-[#272727] text-white shadow-sm"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            Mobile OTP
          </button>
        </div>

        {/* Server Error */}
        {errors.submit && (
          <div className="bg-red-500/10 text-red-300 p-3 rounded-xl mb-4 text-center border border-red-500/30 text-sm">
            {errors.submit}
          </div>
        )}

        {(loginMethod === "otp" || loginMethod === "mobile") && otpSent ? (
          <>
            {devOtpHint && (
              <div className="bg-amber-500/10 text-amber-200 p-3 rounded-xl mb-4 text-center border border-amber-500/30 text-xs">
                {loginMethod === "mobile"
                  ? "Free Demo Mode (No SMS gateway configured)."
                  : "SMTP is not configured."}{" "}
                OTP: <strong className="font-mono text-sm text-amber-100">{devOtpHint}</strong>
              </div>
            )}

            <OTPVerification
              identifier={loginMethod === "mobile" ? formData.phone : formData.email}
              authType={loginMethod === "mobile" ? "phone" : "email"}
              otp={otp}
              setOtp={setOtp}
              loading={loading}
              onVerify={handleVerifyLoginOtp}
              onResend={handleResendLoginOtp}
              submitLabel="Verify OTP & Login"
            />

            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtp("");
                setErrors({});
              }}
              className="w-full mt-4 text-neutral-400 hover:text-white text-xs font-semibold"
            >
              {loginMethod === "mobile"
                ? "← Use a different mobile number"
                : "← Use a different email"}
            </button>
          </>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {loginMethod === "mobile" ? (
            <div>
              <input
                type="tel"
                name="phone"
                placeholder="Mobile Number (e.g. +919876543210)"
                value={formData.phone}
                onChange={handleChange}
                className={`w-full rounded-xl border px-4 py-3 bg-[#121212] text-white placeholder-neutral-500 outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm transition ${
                  errors.phone
                    ? "border-red-500"
                    : "border-white/15"
                }`}
              />
              {errors.phone && (
                <p className="text-red-400 text-xs mt-1.5">
                  {errors.phone}
                </p>
              )}
            </div>
          ) : (
            <div>
              <input
                type={loginMethod === "otp" ? "email" : "text"}
                name="email"
                placeholder={
                  loginMethod === "otp" ? "Email" : "Email or Mobile Number"
                }
                value={formData.email}
                onChange={handleChange}
                className={`w-full rounded-xl border px-4 py-3 bg-[#121212] text-white placeholder-neutral-500 outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm transition ${
                  errors.email
                    ? "border-red-500"
                    : "border-white/15"
                }`}
              />
              {errors.email && (
                <p className="text-red-400 text-xs mt-1.5">
                  {errors.email}
                </p>
              )}
            </div>
          )}

          {/* Password (only when using password login) */}
          {loginMethod === "password" && (
          <div>
            <div className="relative">
              <input
                type={
                  showPassword ? "text" : "password"
                }
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                className={`w-full rounded-xl border px-4 py-3 pr-11 bg-[#121212] text-white placeholder-neutral-500 outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm transition ${
                  errors.password
                    ? "border-red-500"
                    : "border-white/15"
                }`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white bg-transparent"
              >
                {showPassword ? (
                  <FaEyeSlash />
                ) : (
                  <FaEye />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-400 text-xs mt-1.5">
                {errors.password}
              </p>
            )}
          </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#ff0033] to-[#cc0029] hover:brightness-110 text-white rounded-xl py-3.5 text-base font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-600/20"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {loginMethod !== "password" ? "Sending OTP..." : "Logging in..."}
              </span>
            ) : (
              loginMethod !== "password" ? "Send OTP" : "Sign In"
            )}
          </button>
        </form>
        )}

        {/* Forgot Password & Signup Links */}
        <div className="mt-6 space-y-2.5 text-center">
          <p className="text-xs">
            <Link
              to="/forgot-password"
              className="text-sky-400 font-semibold hover:underline"
            >
              Forgot Password?
            </Link>
          </p>

          <p className="text-neutral-400 text-sm">
            Don&apos;t have an account?{" "}
            <Link
              to="/signup"
              className="text-red-400 font-semibold hover:underline"
            >
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
