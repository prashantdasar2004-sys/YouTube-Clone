const express = require("express");
const protect = require("../../middlewares/auth.middleware");
const {
  getNotifications,
  readNotification,
  readAllNotifications,
  deleteNotification,
} = require("./notification.controller");

const router = express.Router();

router.get("/", protect, getNotifications);
router.put("/read-all", protect, readAllNotifications);
router.put("/:id/read", protect, readNotification);
router.delete("/:id", protect, deleteNotification);

module.exports = router;
