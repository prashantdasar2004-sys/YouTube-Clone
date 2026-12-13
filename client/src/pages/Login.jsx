import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaGoogle,
  FaGithub,
  FaEye,
  FaEyeSlash,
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
          Welcome Back
        </h1>

        <p className="text-center text-gray-500 mt-3 mb-8 text-lg">
          Login to continue
        </p>

        {/* Google */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full border border-gray-300 rounded-2xl py-4 flex items-center justify-center gap-3 font-semibold text-lg hover:bg-gray-100 transition text-black"
        >
          <FaGoogle className="text-red-500" />
          Continue with Google
        </button>

        {/* GitHub */}
        <button
          type="button"
          onClick={handleGithubLogin}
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

        {/* Login Method Switcher */}
        <div className="grid grid-cols-3 gap-2 bg-gray-200 p-1 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => {
              setLoginMethod("password");
              setOtpSent(false);
              setOtp("");
              setErrors({});
            }}
            className={`py-2.5 rounded-xl font-semibold text-sm transition ${
              loginMethod === "password"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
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
            className={`py-2.5 rounded-xl font-semibold text-sm transition ${
              loginMethod === "otp"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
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
            className={`py-2.5 rounded-xl font-semibold text-sm transition ${
              loginMethod === "mobile"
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

        {(loginMethod === "otp" || loginMethod === "mobile") && otpSent ? (
          <>
            {devOtpHint && (
              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl mb-4 text-center border border-amber-300 text-sm">
                {loginMethod === "mobile"
                  ? "Free Demo Mode (No SMS gateway configured)."
                  : "SMTP is not configured."}{" "}
                OTP: <strong className="font-mono text-base">{devOtpHint}</strong>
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
              className="w-full mt-4 text-gray-600 hover:text-black text-sm font-semibold"
            >
              {loginMethod === "mobile"
                ? "← Use a different mobile number"
                : "← Use a different email"}
            </button>
          </>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {loginMethod === "mobile" ? (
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
                type={loginMethod === "otp" ? "email" : "text"}
                name="email"
                placeholder={
                  loginMethod === "otp" ? "Email" : "Email or Mobile Number"
                }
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
                className={`w-full rounded-2xl border px-5 py-4 bg-white text-black placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-lg transition ${
                  errors.password
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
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
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white rounded-2xl py-4 text-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin">⏳</span>
                {loginMethod !== "password" ? "Sending OTP..." : "Logging in..."}
              </span>
            ) : (
              loginMethod !== "password" ? "Send OTP" : "Login"
            )}
          </button>
        </form>
        )}

        {/* Forgot Password & Signup Links */}
        <div className="mt-6 space-y-3">
          <p className="text-center text-gray-600 text-sm">
            <Link
              to="/forgot-password"
              className="text-red-600 font-semibold hover:underline"
            >
              Forgot Password?
            </Link>
          </p>

          <p className="text-center text-gray-600 text-lg">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-red-600 font-semibold hover:underline"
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
