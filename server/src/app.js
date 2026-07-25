const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

// Import Modular Routes
const videoRoutes = require("./modules/video/video.routes");
const authRoutes = require("./modules/auth/auth.routes");
const commentRoutes = require("./modules/comment/comment.routes");
const historyRoutes = require("./modules/history/history.routes");
const userRoutes = require("./modules/user/user.routes");

const app = express();

/* -------------------------------------------------------------------------- */
/*                                 MIDDLEWARE                                  */
/* -------------------------------------------------------------------------- */

// 1. Body Parsers: Handles JSON and URL-encoded data (100MB limit for large videos)
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));

// 2. Static uploads directory for local file serving
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// 3. Dynamic CORS Configuration
// Allows Localhost (any port), Vercel production, and Vercel preview domains
app.use(
  cors({
    origin: function (origin, callback) {
      const allowedOrigins = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "https://you-tube-clone-delta-tan.vercel.app",
      ];

      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) return callback(null, true);

      // Allow matching origins, vercel previews, or any localhost development port
      if (
        allowedOrigins.includes(origin) ||
        origin.includes("vercel.app") ||
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:")
      ) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 4. Cookie Parser
app.use(cookieParser());

// 5. Helmet Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// 6. Morgan Logger
app.use(morgan("dev"));

/* -------------------------------------------------------------------------- */
/*                                   ROUTES                                    */
/* -------------------------------------------------------------------------- */

// Root endpoint for health checks
app.get("/", (req, res) => {
  res.send("YouTube Clone API is running successfully...");
});

// All API routes are prefixed with /api
app.use("/api/auth", authRoutes);
app.use("/api/video", videoRoutes);
app.use("/api/comment", commentRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/user", userRoutes);

/* -------------------------------------------------------------------------- */
/*                                ERROR HANDLING                               */
/* -------------------------------------------------------------------------- */

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("🚨 GLOBAL ERROR:", err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "development" ? err.stack : "HIDDEN",
  });
});

module.exports = app;

