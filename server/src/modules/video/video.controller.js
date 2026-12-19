const Video = require("./video.model");
const User = require("../user/user.model");
const cloudinary = require("../../config/cloudinary");
const { configureCloudinary } = require("../../config/cloudinary");
const { notifySubscribersOnUpload } = require("../notification/notification.service");
const fs = require("fs");

// Cache Cloudinary reachability/auth status so large uploads don't hang on invalid credentials
let cloudinaryStatus = { checkedAt: 0, available: false };
const CLOUDINARY_CHECK_TTL_MS = 5 * 60 * 1000;

const isCloudinaryAvailable = async () => {
  const { cloud_name, api_key, api_secret } = configureCloudinary();
  const configured =
    cloud_name &&
    api_key &&
    api_secret &&
    cloud_name !== "your_cloudinary_cloud_name";

  if (!configured) return false;

  const now = Date.now();
  if (now - cloudinaryStatus.checkedAt < CLOUDINARY_CHECK_TTL_MS) {
    return cloudinaryStatus.available;
  }

  try {
    await Promise.race([
      cloudinary.api.ping(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Cloudinary check timed out")), 3000)
      ),
    ]);
    cloudinaryStatus = { checkedAt: now, available: true };
    return true;
  } catch (err) {
    console.warn("Cloudinary unavailable, using local /uploads storage:", err.message || err.error?.message);
    cloudinaryStatus = { checkedAt: now, available: false };
    return false;
  }
};

// ==========================================
// UPLOAD VIDEO (Optimized for 1GB+)
// ==========================================
const uploadVideo = async (req, res) => {
  try {
    const { title, description, type, category } = req.body;

    const videoFile = req.files?.video?.[0];
    const thumbnailFile = req.files?.thumbnail?.[0];

    if (!videoFile) {
      return res.status(400).json({ message: "Video file required" });
    }

    let videoUrl = "";
    let thumbnailUrl = "";

    const useCloudinary = await isCloudinaryAvailable();

    if (useCloudinary) {
      try {
        const videoUploadPromise = new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            { 
              resource_type: "video", 
              folder: "youtube_clone/videos",
              chunk_size: 6000000 
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );

          const fileStream = fs.createReadStream(videoFile.path);
          fileStream.on("error", reject);
          fileStream.pipe(uploadStream);
        });

        const videoResult = await videoUploadPromise;
        videoUrl = videoResult.secure_url;

        if (thumbnailFile) {
          const thumbRes = await cloudinary.uploader.upload(thumbnailFile.path, {
            folder: "youtube_clone/thumbnails",
          });
          thumbnailUrl = thumbRes.secure_url;
        } else {
          thumbnailUrl = videoResult.secure_url; 
        }

        if (videoFile && fs.existsSync(videoFile.path)) fs.unlinkSync(videoFile.path);
        if (thumbnailFile && fs.existsSync(thumbnailFile.path)) fs.unlinkSync(thumbnailFile.path);
      } catch (cloudErr) {
        console.warn("Cloudinary upload failed, using local static storage fallback:", cloudErr.message);
        cloudinaryStatus = { checkedAt: Date.now(), available: false };
        videoUrl = `/uploads/${videoFile.filename}`;
        thumbnailUrl = thumbnailFile ? `/uploads/${thumbnailFile.filename}` : videoUrl;
      }
    } else {
      videoUrl = `/uploads/${videoFile.filename}`;
      thumbnailUrl = thumbnailFile ? `/uploads/${thumbnailFile.filename}` : videoUrl;
    }

    const newVideo = await Video.create({
      title,
      description,
      videoUrl,
      thumbnail: thumbnailUrl,
      type: type || "video",
      category: category || "All",
      userId: req.user.id,
    });

    await notifySubscribersOnUpload({
      creatorId: req.user.id,
      videoId: newVideo._id,
      videoTitle: newVideo.title,
      videoType: newVideo.type,
    });

    res.status(201).json(newVideo);
  } catch (error) {
    console.error("Upload Video Controller Error:", error);
    res.status(500).json({ message: error.message || "Failed to upload video" });
  }
};

// ==========================================
// GET ALL VIDEOS (Supports Optional Pagination)
// ==========================================
const getAllVideos = async (req, res) => {
  try {
    const { type, category, paginated } = req.query;
    const filter = {};

    if (type && type !== "all") {
      filter.type = type;
    } else if (!type) {
      filter.type = "video"; // Default to regular videos when type is omitted
    }

    if (category && category !== "All") {
      filter.category = { $regex: new RegExp(`^${category.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
    }

    if (paginated === "true") {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
      const skip = (page - 1) * limit;

      const [videos, total] = await Promise.all([
        Video.find(filter)
          .populate("userId", "fullName username email profilePic subscribers")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Video.countDocuments(filter),
      ]);

      return res.status(200).json({
        videos,
        page,
        limit,
        total,
        hasMore: skip + videos.length < total,
      });
    }

    const videos = await Video.find(filter)
      .populate("userId", "fullName username email profilePic subscribers")
      .sort({ createdAt: -1 });

    return res.status(200).json(videos);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error fetching videos" });
  }
};


// ==========================================
// GET VIDEO BY ID + VIEW COUNT
// ==========================================
const getVideoById = async (req, res) => {
  try {
    // Atomic increment of views
    const video = await Video.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate("userId", "fullName username profilePic subscribers");

    if (!video) return res.status(404).json({ message: "Video not found" });

    res.status(200).json(video);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ==========================================
// LIKE VIDEO (Toggle)
// ==========================================
const likeVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    const userId = req.user.id;
    const alreadyLiked = video.likes.some(id => id.toString() === userId);

    if (alreadyLiked) {
      video.likes = video.likes.filter(id => id.toString() !== userId);
    } else {
      video.likes.push(userId);
    }

    await video.save();
    res.status(200).json({ likes: video.likes, liked: !alreadyLiked });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// ==========================================
// GET LIKED VIDEOS
// ==========================================
const getLikedVideos = async (req, res) => {
  try {
    const videos = await Video.find({ likes: req.user.id })
      .populate("userId", "username profilePic");
    res.status(200).json(videos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ==========================================
// WATCH LATER TOGGLE
// ==========================================
const toggleWatchLater = async (req, res) => {
  try {
    const userId = req.user.id;
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    const exists = video.watchLater.includes(userId);

    if (exists) {
      video.watchLater = video.watchLater.filter(id => id.toString() !== userId);
    } else {
      video.watchLater.push(userId);
    }

    await video.save();
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ==========================================
// GET WATCH LATER
// ==========================================
const getWatchLater = async (req, res) => {
  try {
    const videos = await Video.find({ watchLater: req.user.id })
      .populate("userId", "username profilePic");
    res.json(videos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ==========================================
// DELETE VIDEO
// ==========================================
const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    if (video.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // Optional: Add logic here to delete the video from Cloudinary too
    await Video.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Delete failed" });
  }
};

// ==========================================
// SEARCH VIDEOS
// ==========================================
const searchVideos = async (req, res) => {
  try {
    const rawQuery = (req.query.q || "").trim();
    const cleanHandle = rawQuery.replace(/^@+/, "");
    const escaped = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const escapedHandle = cleanHandle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const matchingUsers = escapedHandle
      ? await User.find({
          $or: [
            { username: { $regex: escapedHandle, $options: "i" } },
            { fullName: { $regex: escapedHandle, $options: "i" } },
          ],
        }).select("_id")
      : [];

    const userIds = matchingUsers.map((u) => u._id);

    const videos = await Video.find({
      $or: [
        { title: { $regex: escaped, $options: "i" } },
        { category: { $regex: escaped, $options: "i" } },
        ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
      ],
    })
      .populate("userId", "fullName username profilePic")
      .sort({ createdAt: -1 });

    res.status(200).json(videos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Search failed" });
  }
};

// ==========================================
// MY VIDEOS
// ==========================================
const getMyVideos = async (req, res) => {
  try {
    const videos = await Video.find({ userId: req.user.id })
      .populate("userId", "fullName username profilePic")
      .sort({ createdAt: -1 });
    res.status(200).json(videos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch videos" });
  }
};

// ==========================================
// RELATED VIDEOS
// ==========================================
const getRelatedVideos = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    const relatedVideos = await Video.find({
      category: video.category,
      _id: { $ne: video._id },
      type: "video",
    })
    .populate("userId", "fullName username profilePic")
    .limit(10);


    res.status(200).json(relatedVideos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ==========================================
// SIGNED DIRECT CLOUDINARY UPLOAD
// ==========================================
const getUploadSignature = async (req, res) => {
  try {
    const available = await isCloudinaryAvailable();
    if (!available) {
      return res.status(200).json({ available: false });
    }

    const { cloud_name, api_key, api_secret } = configureCloudinary();
    const folder = req.query.folder === "thumbnails"
      ? "youtube_clone/thumbnails"
      : "youtube_clone/videos";
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      api_secret
    );

    return res.status(200).json({
      available: true,
      cloudName: cloud_name,
      apiKey: api_key,
      timestamp,
      signature,
      folder,
    });
  } catch (error) {
    console.error("Upload Signature Error:", error);
    return res.status(200).json({ available: false });
  }
};

const registerVideo = async (req, res) => {
  try {
    const { title, description, videoUrl, thumbnail, type, category } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }
    if (!videoUrl || typeof videoUrl !== "string" || !videoUrl.startsWith("https://res.cloudinary.com/")) {
      return res.status(400).json({ message: "Valid Cloudinary video URL is required" });
    }

    const newVideo = await Video.create({
      title: title.trim(),
      description: description ? description.trim() : "",
      videoUrl,
      thumbnail: thumbnail && thumbnail.startsWith("https://") ? thumbnail : videoUrl,
      type: type === "short" ? "short" : "video",
      category: category || "All",
      userId: req.user.id,
    });

    await notifySubscribersOnUpload({
      creatorId: req.user.id,
      videoId: newVideo._id,
      videoTitle: newVideo.title,
      videoType: newVideo.type,
    });

    return res.status(201).json(newVideo);
  } catch (error) {
    console.error("Register Video Error:", error);
    return res.status(500).json({ message: error.message || "Failed to save video" });
  }
};

// ==========================================
// UPDATE VIDEO DETAILS (Owner Only)
// ==========================================
const updateVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) return res.status(404).json({ message: "Video not found" });

    if (String(video.userId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const { title, description, category, type } = req.body;
    if (typeof title === "string" && title.trim()) {
      video.title = title.trim();
    }
    if (typeof description === "string") {
      video.description = description.trim();
    }
    if (typeof category === "string" && category.trim()) {
      video.category = category.trim();
    }
    if (type === "video" || type === "short") {
      video.type = type;
    }

    await video.save();
    return res.status(200).json(video);
  } catch (error) {
    console.error("Update Video Error:", error);
    return res.status(500).json({ message: "Failed to update video" });
  }
};

module.exports = {
  uploadVideo,
  getUploadSignature,
  registerVideo,
  updateVideo,
  getAllVideos,
  getVideoById,
  likeVideo,
  deleteVideo,
  searchVideos,
  getMyVideos,
  getRelatedVideos,
  getLikedVideos,
  toggleWatchLater,
  getWatchLater,
};
