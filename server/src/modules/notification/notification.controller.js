const mongoose = require("mongoose");
const {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  removeNotification,
} = require("./notification.service");

const getNotifications = async (req, res) => {
  try {
    const data = await getUserNotifications(req.user.id);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error("Get Notifications Error:", error);
    return res.status(500).json({ success: false, message: "Failed to load notifications" });
  }
};

const readNotification = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID" });
    }
    await markNotificationRead(req.user.id, id);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update notification" });
  }
};

const readAllNotifications = async (req, res) => {
  try {
    await markAllNotificationsRead(req.user.id);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Mark All Read Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update notifications" });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid notification ID" });
    }
    await removeNotification(req.user.id, id);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Delete Notification Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete notification" });
  }
};

module.exports = {
  getNotifications,
  readNotification,
  readAllNotifications,
  deleteNotification,
};
