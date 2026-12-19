const mongoose = require("mongoose");
const Playlist = require("./playlist.model");

const createPlaylist = async (req, res) => {
  try {
    const { name, description, isPublic, videoId } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Playlist name is required" });
    }

    const initialVideos =
      videoId && mongoose.Types.ObjectId.isValid(videoId) ? [videoId] : [];

    const playlist = await Playlist.create({
      name: name.trim(),
      description: description ? description.trim() : "",
      isPublic: typeof isPublic === "boolean" ? isPublic : true,
      userId: req.user.id,
      videos: initialVideos,
    });

    return res.status(201).json({ success: true, playlist });
  } catch (error) {
    console.error("Create Playlist Error:", error);
    return res.status(500).json({ success: false, message: "Failed to create playlist" });
  }
};

const getMyPlaylists = async (req, res) => {
  try {
    const playlists = await Playlist.find({ userId: req.user.id })
      .populate({
        path: "videos",
        select: "title thumbnail videoUrl type views category createdAt userId",
        populate: { path: "userId", select: "fullName username profilePic" },
      })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({ success: true, playlists });
  } catch (error) {
    console.error("Get Playlists Error:", error);
    return res.status(500).json({ success: false, message: "Failed to load playlists" });
  }
};

const getPlaylistById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid playlist ID" });
    }

    const playlist = await Playlist.findById(id)
      .populate("userId", "fullName username profilePic")
      .populate({
        path: "videos",
        populate: { path: "userId", select: "fullName username profilePic" },
      })
      .lean();

    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    return res.status(200).json({ success: true, playlist });
  } catch (error) {
    console.error("Get Playlist Error:", error);
    return res.status(500).json({ success: false, message: "Failed to load playlist" });
  }
};

const toggleVideoInPlaylist = async (req, res) => {
  try {
    const { id, videoId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(videoId)) {
      return res.status(400).json({ success: false, message: "Invalid playlist or video ID" });
    }

    const playlist = await Playlist.findById(id);
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    if (String(playlist.userId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const exists = playlist.videos.some((vid) => String(vid) === String(videoId));
    if (exists) {
      playlist.videos = playlist.videos.filter((vid) => String(vid) !== String(videoId));
    } else {
      playlist.videos.push(videoId);
    }

    await playlist.save();
    return res.status(200).json({ success: true, playlist, added: !exists });
  } catch (error) {
    console.error("Toggle Playlist Video Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update playlist" });
  }
};

const deletePlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid playlist ID" });
    }

    const playlist = await Playlist.findById(id);
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    if (String(playlist.userId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await playlist.deleteOne();
    return res.status(200).json({ success: true, message: "Playlist deleted" });
  } catch (error) {
    console.error("Delete Playlist Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete playlist" });
  }
};

module.exports = {
  createPlaylist,
  getMyPlaylists,
  getPlaylistById,
  toggleVideoInPlaylist,
  deletePlaylist,
};
