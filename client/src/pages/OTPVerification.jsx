import { useRef, useEffect, useState } from "react";

const OTPVerification = ({
  identifier,
  authType,
  otp,
  setOtp,
  loading,
  onVerify,
  onResend,
  submitLabel = "Verify OTP",
}) => {
  const [resendTimer, setResendTimer] = useState(60);
  const canResend = resendTimer === 0;
  const inputRefs = useRef([]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const otpArray = otp.split("").concat(Array(6).fill("")).slice(0, 6);

  const handleOTPChange = (index, value) => {
    if (!/^[0-9]*$/.test(value)) return;
    const singleVal = value.slice(-1);
    const newOtpArray = [...otpArray];
    newOtpArray[index] = singleVal;
    setOtp(newOtpArray.join(""));

    if (singleVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const newOtpArray = [...otpArray];
      if (otpArray[index]) {
        newOtpArray[index] = "";
        setOtp(newOtpArray.join(""));
      } else if (index > 0) {
        newOtpArray[index - 1] = "";
        setOtp(newOtpArray.join(""));
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    setOtp(pasted);
    const focusIndex = Math.min(pasted.length, 5);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleResend = async (e) => {
    e.preventDefault();
    setResendTimer(60);
    setOtp("");
    await onResend(e);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!loading && otp.length === 6) onVerify();
      }}
      className="space-y-5"
    >
      <div className="text-center">
        <p className="text-neutral-400 text-sm mb-1">
          OTP sent to {authType === "email" ? "email" : "phone number"}:
        </p>
        <p className="text-neutral-100 font-semibold break-all text-sm">
          {identifier}
        </p>
      </div>

      <div>
        <label className="block text-neutral-300 text-xs font-medium mb-2.5 text-center uppercase tracking-wider">
          Enter 6-digit OTP
        </label>
        <div className="flex gap-2 justify-center" onPaste={handlePaste}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength="1"
              value={otpArray[index]}
              onChange={(e) => handleOTPChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-11 h-12 text-center text-xl font-bold bg-[#121212] text-white rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition"
            />
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading || otp.length !== 6}
        className="w-full bg-gradient-to-r from-[#ff0033] to-[#cc0029] text-white py-3.5 rounded-xl text-base font-semibold hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-600/20"
      >
        {loading ? "Verifying..." : submitLabel}
      </button>

      <div className="text-center">
        {!canResend ? (
          <p className="text-neutral-400 text-xs">
            Resend OTP in{" "}
            <span className="text-red-400 font-semibold">{resendTimer}s</span>
          </p>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            className="text-sky-400 hover:underline text-xs font-semibold"
          >
            Resend OTP
          </button>
        )}
      </div>
    </form>
  );
};

export default OTPVerification;
