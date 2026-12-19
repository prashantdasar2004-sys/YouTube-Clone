const express = require("express");
const protect = require("../../middlewares/auth.middleware");
const {
  createPlaylist,
  getMyPlaylists,
  getPlaylistById,
  toggleVideoInPlaylist,
  deletePlaylist,
} = require("./playlist.controller");

const router = express.Router();

router.post("/", protect, createPlaylist);
router.get("/my", protect, getMyPlaylists);
router.get("/:id", getPlaylistById);
router.put("/:id/video/:videoId", protect, toggleVideoInPlaylist);
router.delete("/:id", protect, deletePlaylist);

module.exports = router;
