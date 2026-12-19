import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaThumbsUp,
  FaShare,
  FaClock,
  FaTrash,
  FaEye,
  FaUserPlus,
  FaCheckCircle,
} from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import {
  getVideo,
  likeVideo,
  deleteVideo,
  addComment,
  getComments,
  deleteComment,
  subscribeChannel,
  addToHistory,
  getRelatedVideos,
  toggleWatchLater,
  getMediaUrl,
  isVideoUrl,
} from "../../services/api";

const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";
const DEFAULT_THUMBNAIL = "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1000";

const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

function VideoDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [video, setVideo] = useState(null);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState(null);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  useEffect(() => {
    if (!id) return;
    window.scrollTo(0, 0);
    let isMounted = true;

    async function fetchVideoData() {
      try {
        setLoading(true);
        setError(null);

        const [videoRes, commentsRes, relatedRes] = await Promise.all([
          getVideo(id),
          getComments(id).catch(() => ({ data: [] })),
          getRelatedVideos(id).catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const videoData = videoRes.data;
        setVideo(videoData);
        setLikesCount(videoData?.likes?.length || 0);

        const currentUser = getCurrentUser();
        const currentUserId = currentUser?._id || currentUser?.id;

        if (currentUserId && videoData) {
          const likesArr = Array.isArray(videoData.likes) ? videoData.likes : [];
          setIsLiked(
            likesArr.some(
              (item) => String(typeof item === "object" ? item._id || item.id : item) === String(currentUserId)
            )
          );

          const watchLaterArr = Array.isArray(videoData.watchLater) ? videoData.watchLater : [];
          setIsSaved(
            watchLaterArr.some(
              (item) => String(typeof item === "object" ? item._id || item.id : item) === String(currentUserId)
            )
          );

          const subscribersArr = Array.isArray(videoData.userId?.subscribers)
            ? videoData.userId.subscribers
            : [];
          setIsSubscribed(
            subscribersArr.some(
              (item) => String(typeof item === "object" ? item._id || item.id : item) === String(currentUserId)
            )
          );
        }

        const commentsData = Array.isArray(commentsRes.data)
          ? commentsRes.data
          : commentsRes.data?.comments || [];
        setComments(commentsData);

        const relatedData = Array.isArray(relatedRes.data)
          ? relatedRes.data
          : relatedRes.data?.videos || [];
        setRelatedVideos(relatedData);

        // Silently record to watch history
        addToHistory(id).catch(() => {});
      } catch (err) {
        if (!isMounted) return;
        console.error("Fetch Video Error:", err);
        setError("Failed to load video details.");
        toast.error("Video not found or server error");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchVideoData();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const requireAuth = (actionLabel) => {
    const token = localStorage.getItem("token");
    const currentUser = getCurrentUser();
    if (!token || !currentUser) {
      toast.error(`Please login to ${actionLabel}`);
      navigate("/login");
      return false;
    }
    return true;
  };

  const handleLike = async () => {
    if (!requireAuth("like videos")) return;
    try {
      const res = await likeVideo(id);
      const updatedLikes = res.data?.likes || [];
      setLikesCount(updatedLikes.length);
      if (typeof res.data?.liked === "boolean") {
        setIsLiked(res.data.liked);
      } else {
        setIsLiked((prev) => !prev);
      }
    } catch (err) {
      console.error("Like error:", err);
      toast.error(err.response?.data?.message || "Action failed");
    }
  };

  const handleSubscribe = async () => {
    if (!requireAuth("subscribe")) return;
    const targetUserId =
      typeof video?.userId === "object"
        ? video?.userId?._id || video?.userId?.id
        : video?.userId;
    if (!targetUserId) {
      toast.error("Channel information unavailable");
      return;
    }
    try {
      const res = await subscribeChannel(targetUserId);
      const isSub = res.data?.subscribed;
      setIsSubscribed(Boolean(isSub));
      if (res.data?.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      toast.success(isSub ? "Subscribed!" : "Unsubscribed");
    } catch (err) {
      console.error("Subscribe action failed:", err);
      toast.error(err.response?.data?.message || "Subscribe action failed");
    }
  };

  const handleWatchLater = async () => {
    if (!requireAuth("save videos")) return;
    try {
      await toggleWatchLater(id);
      setIsSaved((prev) => {
        const nextState = !prev;
        toast.success(nextState ? "Saved to Watch Later" : "Removed from Watch Later");
        return nextState;
      });
    } catch (err) {
      console.error("Save action error:", err);
      toast.error(err.response?.data?.message || "Save action failed");
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!requireAuth("comment")) return;
    if (!commentText.trim()) return;

    try {
      const res = await addComment(id, commentText);
      const newComment = res.data?.comment || res.data;
      setComments((prev) => [newComment, ...prev]);
      setCommentText("");
      toast.success("Comment posted!");
    } catch (err) {
      console.error("Comment error:", err);
      toast.error(err.response?.data?.message || "Failed to post comment");
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!commentId) return;
    try {
      setDeletingCommentId(commentId);
      await deleteComment(commentId);
      setComments((prev) =>
        prev.filter((c) => String(c._id || c.id) !== String(commentId))
      );
      setConfirmDeleteCommentId(null);
      toast.success("Comment deleted");
    } catch (err) {
      console.error("Delete comment error:", err);
      toast.error(err.response?.data?.message || "Failed to delete comment");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this video?")) return;
    try {
      await deleteVideo(id);
      toast.success("Video deleted");
      navigate("/");
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Delete failed");
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Video link copied to clipboard!");
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="video-details-layout">
          <Sidebar />
          <div className="video-details-main">
            <div className="loading-spinner">Loading video player...</div>
          </div>
        </div>
      </>
    );
  }

  if (error || !video) {
    return (
      <>
        <Navbar />
        <div className="video-details-layout">
          <Sidebar />
          <div className="video-details-main">
            <div className="error-card">
              <h2>Video Unavailable</h2>
              <p>{error || "The video you requested does not exist."}</p>
              <button onClick={() => navigate("/")} className="primary-btn">
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  const currentUser = getCurrentUser();
  const currentUserId = currentUser?._id || currentUser?.id;
  const videoOwnerId =
    typeof video.userId === "object"
      ? video.userId?._id || video.userId?.id
      : video.userId;
  const isOwner = Boolean(
    currentUserId && videoOwnerId && String(currentUserId) === String(videoOwnerId)
  );

  return (
    <>
      <Navbar />
      <div className="video-details-layout">
        <Sidebar />

        <main className="yt-main video-details-main">
          <div className="video-player-container">
            {/* Main Video & Content Column */}
            <div className="left-content">
              {/* VIDEO PLAYER */}
              <div className="video-wrapper">
                <video
                  controls
                  autoPlay
                  playsInline
                  src={getMediaUrl(video.videoUrl)}
                  poster={!isVideoUrl(video.thumbnail) && video.thumbnail ? getMediaUrl(video.thumbnail) : undefined}
                  className="video-element"
                />
              </div>

              {/* VIDEO TITLE */}
              <h1 className="video-title">{video.title}</h1>

              {/* CHANNEL & ACTION BAR */}
              <div className="channel-action-row">
                {/* Channel Info */}
                <div className="channel-info">
                  <Link to={`/channel/${videoOwnerId}`} className="channel-link">
                    <img
                      src={video.userId?.profilePic ? getMediaUrl(video.userId.profilePic) : DEFAULT_PROFILE}
                      alt="channel"
                      onError={(e) => { e.target.src = DEFAULT_PROFILE; }}
                      className="channel-avatar"
                    />
                    <div>
                      <h3 className="channel-name">{video.userId?.fullName || video.userId?.username || "Channel"}</h3>
                      <p className="sub-count">{video.userId?.subscribers?.length || 0} subscribers</p>
                    </div>
                  </Link>

                  {!isOwner && (
                    <button
                      onClick={handleSubscribe}
                      className={`subscribe-btn ${isSubscribed ? "subscribed" : ""}`}
                    >
                      {isSubscribed ? <><FaCheckCircle /> Subscribed</> : <><FaUserPlus /> Subscribe</>}
                    </button>
                  )}
                </div>

                {/* Actions */}
                <div className="action-buttons">
                  <button onClick={handleLike} className={`action-btn ${isLiked ? "active" : ""}`}>
                    <FaThumbsUp /> <span>{likesCount}</span>
                  </button>

                  <button onClick={handleWatchLater} className={`action-btn ${isSaved ? "active" : ""}`}>
                    <FaClock /> <span>{isSaved ? "Saved" : "Save"}</span>
                  </button>

                  <button onClick={handleShare} className="action-btn">
                    <FaShare /> <span>Share</span>
                  </button>

                  {isOwner && (
                    <button onClick={handleDelete} className="action-btn delete-btn">
                      <FaTrash /> <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              {/* DESCRIPTION BOX */}
              <div className="description-card">
                <div className="views-date-row">
                  <span><FaEye size={13} /> {video.views || 0} views</span>
                  <span>•</span>
                  <span>{new Date(video.createdAt).toLocaleDateString()}</span>
                  {video.category && <span className="category-pill">{video.category}</span>}
                </div>
                <p className="description-text">{video.description || "No description provided."}</p>
              </div>

              {/* COMMENTS SECTION */}
              <section className="comments-section">
                <h3 className="comments-heading">Comments ({comments.length})</h3>

                <form onSubmit={handleComment} className="comment-form">
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="comment-input"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="comment-submit-btn"
                  >
                    Comment
                  </button>
                </form>

                <div className="comments-list">
                  {comments.length === 0 ? (
                    <p className="no-comments">No comments yet. Be the first to comment!</p>
                  ) : (
                    comments.map((comment, index) => {
                      const commentId = comment._id || comment.id;
                      const commentOwnerId =
                        typeof comment.userId === "object"
                          ? comment.userId?._id || comment.userId?.id
                          : comment.userId;
                      const isCommentOwner = Boolean(
                        currentUserId &&
                        commentOwnerId &&
                        String(currentUserId) === String(commentOwnerId)
                      );
                      const isConfirming = confirmDeleteCommentId === commentId;
                      const isDeleting = deletingCommentId === commentId;

                      return (
                        <div
                          key={commentId || index}
                          className={`comment-item ${isDeleting ? "deleting" : ""}`}
                        >
                          <img
                            src={comment.userId?.profilePic ? getMediaUrl(comment.userId.profilePic) : DEFAULT_PROFILE}
                            alt="user"
                            onError={(e) => { e.target.src = DEFAULT_PROFILE; }}
                            className="comment-avatar"
                          />
                          <div className="comment-content">
                            <div className="comment-top-row">
                              <div className="comment-header">
                                <span className="comment-author">
                                  @{comment.userId?.username || comment.userId?.fullName || "user"}
                                </span>
                                <span className="comment-time">
                                  {comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : ""}
                                </span>
                              </div>

                              {isCommentOwner && commentId && (
                                <div className="comment-actions">
                                  {isConfirming ? (
                                    <div className="comment-confirm-group">
                                      <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={() => handleDeleteComment(commentId)}
                                        className="comment-confirm-btn"
                                      >
                                        {isDeleting ? "Deleting..." : "Confirm"}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={() => setConfirmDeleteCommentId(null)}
                                        className="comment-cancel-btn"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCommentId(commentId)}
                                      className="comment-delete-btn"
                                      title="Delete comment"
                                    >
                                      <FaTrash size={11} />
                                      <span>Delete</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            <p className="comment-body">{comment.text}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* Right Related Videos Column */}
            <aside className="right-sidebar">
              <h3 className="related-heading">Related Content</h3>
              <div className="related-list">
                {relatedVideos.length === 0 ? (
                  <p className="no-related">No related videos found.</p>
                ) : (
                  relatedVideos.map((rel, index) => (
                    <Link key={rel._id || rel.id || index} to={`/video/${rel._id || rel.id}`} className="related-card">
                      {isVideoUrl(rel.thumbnail || rel.videoUrl) && !rel.thumbnail ? (
                        <video
                          src={getMediaUrl(rel.videoUrl)}
                          muted
                          preload="metadata"
                          playsInline
                          className="related-thumb"
                        />
                      ) : isVideoUrl(rel.thumbnail) ? (
                        <video
                          src={getMediaUrl(rel.thumbnail)}
                          muted
                          preload="metadata"
                          playsInline
                          className="related-thumb"
                        />
                      ) : (
                        <img
                          src={rel.thumbnail ? getMediaUrl(rel.thumbnail) : DEFAULT_THUMBNAIL}
                          alt={rel.title}
                          onError={(e) => { e.target.src = DEFAULT_THUMBNAIL; }}
                          className="related-thumb"
                        />
                      )}
                      <div className="related-info">
                        <h4 className="related-title">{rel.title}</h4>
                        <p className="related-channel">{rel.userId?.username || rel.userId?.fullName || "Channel"}</p>
                        <p className="related-views">{rel.views || 0} views</p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </aside>
          </div>
        </main>
      </div>

      <style>{`
        .video-details-layout {
          display: flex;
          background: #0f0f0f;
          min-height: 100vh;
          color: #f1f1f1;
          width: 100%;
        }

        .video-details-main {
          padding-top: 76px;
        }

        .video-player-container {
          display: flex;
          gap: 24px;
          max-width: 1440px;
          margin: 0 auto;
        }

        .left-content {
          flex: 2;
          min-width: 0;
        }

        .video-wrapper {
          width: 100%;
          border-radius: 14px;
          overflow: hidden;
          background: #000;
          aspect-ratio: 16 / 9;
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .video-element {
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: #000;
        }

        .video-title {
          font-size: 20px;
          font-weight: 700;
          margin: 16px 0 12px;
          color: #f1f1f1;
          line-height: 1.35;
          letter-spacing: -0.2px;
        }

        .channel-action-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          padding-bottom: 14px;
        }

        .channel-info {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        .channel-link {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
          color: #f1f1f1;
        }

        .channel-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid rgba(255, 255, 255, 0.14);
        }

        .channel-name {
          margin: 0;
          font-size: 15.5px;
          font-weight: 600;
        }

        .sub-count {
          margin: 1px 0 0;
          font-size: 12px;
          color: #aaaaaa;
        }

        .subscribe-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f1f1f1;
          color: #0f0f0f;
          border: none;
          padding: 9px 18px;
          border-radius: 999px;
          font-weight: 600;
          cursor: pointer;
          font-size: 13.5px;
          transition: 0.18s;
        }

        .subscribe-btn:hover {
          background: #d9d9d9;
        }

        .subscribe-btn.subscribed {
          background: #272727;
          color: #f1f1f1;
        }

        .subscribe-btn.subscribed:hover {
          background: #3a3a3a;
        }

        .action-buttons {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .action-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: #272727;
          color: #f1f1f1;
          border: none;
          padding: 9px 16px;
          border-radius: 999px;
          cursor: pointer;
          font-size: 13.5px;
          font-weight: 600;
          transition: 0.18s;
        }

        .action-btn:hover {
          background: #3a3a3a;
        }

        .action-btn.active {
          background: #f1f1f1;
          color: #0f0f0f;
        }

        .action-btn.delete-btn {
          background: rgba(255, 59, 48, 0.15);
          color: #ff6b6b;
          border: 1px solid rgba(255, 59, 48, 0.35);
        }

        .action-btn.delete-btn:hover {
          background: rgba(255, 59, 48, 0.28);
        }

        .description-card {
          background: rgba(255, 255, 255, 0.06);
          padding: 14px 16px;
          border-radius: 12px;
          margin-top: 12px;
        }

        .views-date-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 13px;
          color: #ddd;
          margin-bottom: 10px;
        }

        .category-pill {
          background: #333;
          padding: 2px 10px;
          border-radius: 12px;
          font-size: 12px;
          margin-left: 6px;
        }

        .description-text {
          margin: 0;
          font-size: 14px;
          color: #eee;
          line-height: 1.5;
          white-space: pre-line;
        }

        .comments-section {
          margin-top: 30px;
        }

        .comments-heading {
          font-size: 18px;
          margin-bottom: 15px;
        }

        .comment-form {
          display: flex;
          gap: 12px;
          margin-bottom: 25px;
        }

        .comment-input {
          flex: 1;
          padding: 12px 16px;
          background: #181818;
          border: 1px solid #333;
          border-radius: 20px;
          color: #fff;
          outline: none;
          font-size: 14px;
        }

        .comment-submit-btn {
          background: #ff0000;
          color: #fff;
          border: none;
          padding: 12px 22px;
          border-radius: 20px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s, background 0.2s;
        }

        .comment-submit-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .comments-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .comment-item {
          display: flex;
          gap: 14px;
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.04);
          transition: background 0.2s, opacity 0.2s;
        }

        .comment-item:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .comment-item.deleting {
          opacity: 0.5;
        }

        .comment-content {
          flex: 1;
          min-width: 0;
        }

        .comment-top-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .comment-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          object-fit: cover;
          flex-shrink: 0;
        }

        .comment-header {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .comment-author {
          font-weight: 600;
          font-size: 13px;
        }

        .comment-time {
          color: #aaa;
          font-size: 12px;
        }

        .comment-body {
          margin: 6px 0 0;
          font-size: 14px;
          color: #ddd;
          line-height: 1.45;
          word-break: break-word;
        }

        .comment-actions {
          display: flex;
          align-items: center;
        }

        .comment-delete-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #bbb;
          font-size: 12px;
          font-weight: 500;
          padding: 5px 11px;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .comment-delete-btn:hover {
          background: rgba(255, 59, 48, 0.16);
          border-color: rgba(255, 59, 48, 0.45);
          color: #ff6b6b;
        }

        .comment-confirm-group {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .comment-confirm-btn {
          background: #dc2626;
          color: #fff;
          border: none;
          font-size: 12px;
          font-weight: 600;
          padding: 5px 12px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .comment-confirm-btn:hover:not(:disabled) {
          background: #b91c1c;
        }

        .comment-confirm-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .comment-cancel-btn {
          background: #272727;
          color: #ddd;
          border: 1px solid #3a3a3a;
          font-size: 12px;
          font-weight: 500;
          padding: 5px 11px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .comment-cancel-btn:hover:not(:disabled) {
          background: #333;
        }

        .right-sidebar {
          flex: 1;
          min-width: 320px;
        }

        .related-heading {
          font-size: 18px;
          margin-bottom: 15px;
        }

        .related-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .related-card {
          display: flex;
          gap: 12px;
          text-decoration: none;
          color: #fff;
          transition: 0.2s;
        }

        .related-thumb {
          width: 140px;
          height: 82px;
          border-radius: 10px;
          object-fit: cover;
          background: #111;
          flex-shrink: 0;
        }

        .related-info {
          flex: 1;
          min-width: 0;
        }

        .related-title {
          margin: 0;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .related-channel {
          margin: 4px 0 0;
          color: #aaa;
          font-size: 12px;
        }

        .related-views {
          margin: 2px 0 0;
          color: #888;
          font-size: 12px;
        }

        .loading-spinner, .error-card {
          text-align: center;
          padding: 80px 20px;
          font-size: 18px;
        }

        .primary-btn {
          background: #ff0000;
          color: #fff;
          border: none;
          padding: 12px 24px;
          border-radius: 24px;
          cursor: pointer;
          margin-top: 15px;
          font-weight: 600;
        }

        @media (max-width: 1024px) {
          .video-player-container {
            flex-direction: column;
          }
          .right-sidebar {
            width: 100%;
            min-width: 0;
          }
        }
      `}</style>
    </>
  );
}

export default VideoDetails;