import { Link } from "react-router-dom";
import { FaArrowLeft, FaHome, FaSearch } from "react-icons/fa";

export default function NotFound() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        flexDirection: "column",
        gap: "24px",
        textAlign: "center",
        background:
          "radial-gradient(circle at top, rgba(255, 0, 51, 0.14), transparent 45%), #0f0f0f",
        color: "#f1f1f1",
        padding: "24px",
      }}
    >
      <div
        style={{
          fontSize: "96px",
          fontWeight: "800",
          lineHeight: 1,
          letterSpacing: "-4px",
          background: "linear-gradient(135deg, #ff0033, #ff5e7e)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        404
      </div>

      <div>
        <h1 style={{ fontSize: "28px", fontWeight: 700, margin: "0 0 8px" }}>
          This page isn&apos;t available
        </h1>
        <p style={{ fontSize: "15px", color: "#aaaaaa", margin: 0, maxWidth: "440px" }}>
          Sorry about that. Try searching for something else or head back to the feed.
        </p>
      </div>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
        <Link to="/" className="yt-btn-accent">
          <FaHome size={14} /> Go Home
        </Link>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="yt-btn-secondary"
        >
          <FaArrowLeft size={13} /> Go Back
        </button>

        <Link to="/trending" className="yt-btn-secondary">
          <FaSearch size={13} /> Trending
        </Link>
      </div>
    </div>
  );
}
