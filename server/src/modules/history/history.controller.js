const History = require("./history.model");

// ==========================================
// ADD TO HISTORY (Optimized to prevent duplicates)
// ==========================================
const addToHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const videoId = req.params.id;

    // Upsert logic: Update existing entry or create new one
    await History.findOneAndUpdate(
      { userId: userId, videoId: videoId },
      { createdAt: new Date() },
      { 
        upsert: true,
        new: true 
      }
    );

    return res.status(200).json({
      success: true,
      message: "History updated",
    });
  } catch (error) {
    console.error("History Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update history",
    });
  }
};

// ==========================================
// GET HISTORY (Performance Optimized)
// ==========================================
const getHistory = async (req, res) => {
  try {
    const history = await History.find({ userId: req.user.id })
      .populate("videoId")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(history);
  } catch (error) {
    console.error("Fetch History Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch history",
    });
  }
};

const removeFromHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const targetId = req.params.id;
    await History.deleteMany({
      userId,
      $or: [{ videoId: targetId }, { _id: targetId }],
    });
    return res.status(200).json({ success: true, message: "Removed from history" });
  } catch (error) {
    console.error("Remove History Error:", error);
    return res.status(500).json({ success: false, message: "Failed to remove item" });
  }
};

const clearHistory = async (req, res) => {
  try {
    await History.deleteMany({ userId: req.user.id });
    return res.status(200).json({ success: true, message: "Watch history cleared" });
  } catch (error) {
    console.error("Clear History Error:", error);
    return res.status(500).json({ success: false, message: "Failed to clear history" });
  }
};

module.exports = {
  addToHistory,
  getHistory,
  removeFromHistory,
  clearHistory,
};

