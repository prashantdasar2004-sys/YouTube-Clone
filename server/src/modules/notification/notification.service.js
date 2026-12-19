const User = require("../user/user.model");

const MAX_NOTIFICATIONS_PER_USER = 50;

/**
 * Push an upload notification to all subscribers of a creator.
 * Best-effort: logs warnings instead of failing the upload request.
 */
const notifySubscribersOnUpload = async ({
  creatorId,
  videoId,
  videoTitle,
  videoType = "video",
}) => {
  try {
    if (!creatorId || !videoId) return;

    const creator = await User.findById(creatorId)
      .select("fullName username subscribers")
      .lean();

    if (!creator || !Array.isArray(creator.subscribers) || creator.subscribers.length === 0) {
      return;
    }

    const subscriberIds = creator.subscribers.filter(
      (subId) => String(subId) !== String(creatorId)
    );
    if (subscriberIds.length === 0) return;

    const creatorName = creator.fullName || creator.username || "A creator";
    const label = videoType === "short" ? "a new Short" : "a new video";
    const notificationDoc = {
      message: `${creatorName} uploaded ${label}: ${videoTitle}`,
      videoId,
      channelId: creatorId,
      isRead: false,
      createdAt: new Date(),
    };

    await User.updateMany(
      { _id: { $in: subscriberIds } },
      {
        $push: {
          notifications: {
            $each: [notificationDoc],
            $position: 0,
            $slice: MAX_NOTIFICATIONS_PER_USER,
          },
        },
      }
    );
  } catch (error) {
    console.warn("Notification dispatch failed:", error.message);
  }
};

const getUserNotifications = async (userId) => {
  const user = await User.findById(userId)
    .select("notifications")
    .populate("notifications.videoId", "title thumbnail type")
    .populate("notifications.channelId", "fullName username profilePic")
    .lean();

  if (!user) return { notifications: [], unreadCount: 0 };

  const notifications = Array.isArray(user.notifications) ? user.notifications : [];
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return { notifications, unreadCount };
};

const markNotificationRead = async (userId, notificationId) => {
  await User.updateOne(
    { _id: userId, "notifications._id": notificationId },
    { $set: { "notifications.$.isRead": true } }
  );
};

const markAllNotificationsRead = async (userId) => {
  await User.updateOne(
    { _id: userId },
    { $set: { "notifications.$[].isRead": true } }
  );
};

const removeNotification = async (userId, notificationId) => {
  await User.updateOne(
    { _id: userId },
    { $pull: { notifications: { _id: notificationId } } }
  );
};

module.exports = {
  notifySubscribersOnUpload,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  removeNotification,
};
