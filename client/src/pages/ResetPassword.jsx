import {
  useState,
} from "react";

import {
  useParams,
  useNavigate,
} from "react-router-dom";

import axios from "axios";

const ResetPassword =
  () => {
    const { token } =
      useParams();

    const navigate =
      useNavigate();

    const [
      formData,
      setFormData,
    ] = useState({
      newPassword:
        "",
      confirmPassword:
        "",
    });

    const [
      loading,
      setLoading,
    ] = useState(false);

    const [
      error,
      setError,
    ] = useState("");

    const API_URL =
      import.meta.env
        .VITE_API_URL ||
      "http://localhost:5000/api";

    const handleInputChange =
      (e) => {
        const {
          name,
          value,
        } = e.target;

        setFormData(
          (
            prev
          ) => ({
            ...prev,
            [name]:
              value,
          })
        );
      };

    const handleSubmit =
      async (
        e
      ) => {
        e.preventDefault();

        setError(
          ""
        );

        setLoading(
          true
        );

        try {
          if (
            formData.newPassword !==
            formData.confirmPassword
          ) {
            setError(
              "Passwords do not match"
            );

            setLoading(
              false
            );

            return;
          }

          const response =
            await axios.post(
              `${API_URL}/auth/reset-password`,
              {
                token,
                newPassword:
                  formData.newPassword,
                confirmPassword:
                  formData.confirmPassword,
              },
              {
                withCredentials:
                  true,
              }
            );

          if (
            response
              .data
              .success
          ) {
            navigate(
              "/login"
            );
          }
        } catch (
          err
        ) {
          setError(
            err.response
              ?.data
              ?.message ||
              "Failed to reset password"
          );
        } finally {
          setLoading(
            false
          );
        }
      };

    return (
      <div
        className="min-h-screen flex items-center justify-center py-12 px-4"
        style={{
          background:
            "radial-gradient(circle at top, rgba(255, 0, 51, 0.14), transparent 45%), #0f0f0f",
        }}
      >
        <div className="max-w-md w-full bg-[#181818] border border-white/10 rounded-3xl shadow-2xl p-8 text-neutral-100">
          <h2 className="text-2xl font-bold text-white text-center mb-2">
            Create New Password
          </h2>
          <p className="text-neutral-400 text-sm text-center mb-6">
            Enter and confirm your new password
          </p>

          {error && (
            <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <input
              type="password"
              name="newPassword"
              placeholder="New Password (min. 6 characters)"
              value={formData.newPassword}
              onChange={handleInputChange}
              className="w-full px-4 py-3 bg-[#121212] text-white placeholder-neutral-500 rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm"
              required
            />

            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="w-full px-4 py-3 bg-[#121212] text-white placeholder-neutral-500 rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#ff0033] to-[#cc0029] text-white py-3 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50 transition"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    );
  };

export default ResetPassword;