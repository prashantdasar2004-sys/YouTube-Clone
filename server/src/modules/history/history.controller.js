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

module.exports = {
  addToHistory,
  getHistory,
};

