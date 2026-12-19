const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");

const preferredUploadDir = path.join(__dirname, "../../uploads");

const resolveUploadDir = () => {
  try {
    if (!fs.existsSync(preferredUploadDir)) {
      fs.mkdirSync(preferredUploadDir, { recursive: true });
    }
    return preferredUploadDir;
  } catch {
    return os.tmpdir();
  }
};

// Local disk storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, resolveUploadDir());
  },

  filename: function (req, file, cb) {
    cb(
      null,
      Date.now() +
        "-" +
        Math.round(Math.random() * 1e9) +
        path.extname(file.originalname)
    );
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  // Video fields
  if (file.fieldname === "video") {
    if (file.mimetype && file.mimetype.startsWith("video/")) {
      return cb(null, true);
    }
    return cb(new Error("Only video files allowed"), false);
  }

  // Thumbnail / Profile Picture fields
  if (["thumbnail", "profilePic"].includes(file.fieldname)) {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      return cb(null, true);
    }
    return cb(new Error("Only image files allowed"), false);
  }

  cb(null, true);
};


// Multer instance
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 1024 * 1024 * 1024, // 1GB
  },
});

module.exports = upload;