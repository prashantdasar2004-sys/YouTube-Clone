const mongoose = require("mongoose");
const Comment = require("./comment.model");

// ==========================================
// ADD COMMENT
// ==========================================
const addComment = async (req, res) => {
  try {
    const { text, parentId } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: "Comment text cannot be empty" 
      });
    }

    if (text.length > 1000) {
      return res.status(400).json({ 
        success: false, 
        message: "Comment is too long (max 1000 characters)" 
      });
    }

    let validParentId = null;
    if (parentId) {
      if (!mongoose.Types.ObjectId.isValid(parentId)) {
        return res.status(400).json({ success: false, message: "Invalid parent comment ID" });
      }
      validParentId = parentId;
    }

    const comment = await Comment.create({
      text: text.trim(),
      videoId: req.params.id,
      userId: req.user.id,
      parentId: validParentId,
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      "userId",
      "fullName username profilePic"
    );

    return res.status(201).json({
      success: true,
      comment: populatedComment,
    });

  } catch (error) {
    console.error("Add Comment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add comment",
    });
  }
};

// ==========================================
// GET COMMENTS (With Pagination)
// ==========================================
const getComments = async (req, res) => {
  try {
    const limit = 100; 
    
    const comments = await Comment.find({
      videoId: req.params.id,
    })
      .populate("userId", "fullName username profilePic")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    console.error("Fetch Comments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch comments",
    });
  }
};

const deleteComment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    if (String(comment.userId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "You can delete only your own comment" });
    }

    await Comment.deleteMany({ parentId: comment._id });
    await comment.deleteOne();
    return res.status(200).json({ success: true, message: "Comment deleted" });
  } catch (error) {
    console.error("Delete Comment Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete comment" });
  }
};

const toggleCommentLike = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    const userId = String(req.user.id);
    const alreadyLiked = (comment.likes || []).some((id) => String(id) === userId);

    if (alreadyLiked) {
      comment.likes = comment.likes.filter((id) => String(id) !== userId);
    } else {
      comment.likes.push(req.user.id);
    }

    await comment.save();
    return res.status(200).json({
      success: true,
      likes: comment.likes,
      liked: !alreadyLiked,
    });
  } catch (error) {
    console.error("Like Comment Error:", error);
    return res.status(500).json({ success: false, message: "Failed to like comment" });
  }
};

module.exports = {
  addComment,
  getComments,
  deleteComment,
  toggleCommentLike,
};

