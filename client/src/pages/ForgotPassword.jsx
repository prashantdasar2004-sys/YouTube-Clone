import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaYoutube } from 'react-icons/fa';
import axios from 'axios';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/forgot-password`, { email }, { withCredentials: true });

      if (response.data.success) {
        setSuccess(true);
        setEmail('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center py-12 px-4"
      style={{
        background:
          'radial-gradient(circle at top, rgba(255, 0, 51, 0.14), transparent 45%), #0f0f0f',
      }}
    >
      <div className="max-w-md w-full bg-[#181818] border border-white/10 rounded-3xl shadow-2xl p-8 text-neutral-100">
        <Link to="/" className="flex items-center justify-center gap-2 mb-5">
          <FaYoutube color="#ff0033" size={32} />
          <span className="text-xl font-bold tracking-tight text-white">YouTube</span>
        </Link>

        <h2 className="text-2xl font-bold text-white text-center mb-1.5">Reset Password</h2>
        <p className="text-neutral-400 text-sm text-center mb-6">
          Enter your email to receive a password reset link
        </p>

        {error && (
          <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm">
            Check your email for password reset instructions!
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-[#121212] text-white placeholder-neutral-500 rounded-xl border border-white/15 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-sm"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-[#ff0033] to-[#cc0029] text-white py-3 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50 transition"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>

          <p className="text-center text-neutral-400 text-sm pt-1">
            <Link to="/login" className="text-sky-400 font-semibold hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;