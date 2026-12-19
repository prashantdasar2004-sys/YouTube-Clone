import { useEffect, useMemo, useRef, useState } from "react";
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
  FaList,
  FaReply,
  FaPlus,
  FaTimes,
} from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import {
  getVideo,
  likeVideo,
  deleteVideo,
  addComment,
  getComments,
  likeComment,
  deleteComment,
  subscribeChannel,
  addToHistory,
  getRelatedVideos,
  toggleWatchLater,
  getMyPlaylists,
  createPlaylist,
  togglePlaylistVideo,
  getMediaUrl,
  getCloudinaryVideoUrl,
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
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [quality, setQuality] = useState("auto");
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [playlists, setPlaylists] = useState([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const videoRef = useRef(null);
  const pendingSeekRef = useRef(null);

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

  // YouTube-style keyboard shortcuts on watch page
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
        return;
      }
      const el = videoRef.current;
      if (!el) return;

      const key = e.key.toLowerCase();
      if (e.code === "Space" || key === "k") {
        e.preventDefault();
        if (el.paused) el.play().catch(() => {});
        else el.pause();
      } else if (key === "m") {
        el.muted = !el.muted;
      } else if (key === "f") {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        } else {
          el.requestFullscreen?.().catch(() => {});
        }
      } else if (key === "j" || e.key === "ArrowLeft") {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - (key === "j" ? 10 : 5));
      } else if (key === "l" || e.key === "ArrowRight") {
        e.preventDefault();
        el.currentTime = Math.min(el.duration || el.currentTime + 10, el.currentTime + (key === "l" ? 10 : 5));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const topComments = useMemo(
    () => comments.filter((c) => !c.parentId),
    [comments]
  );

  const repliesByParent = useMemo(() => {
    const map = {};
    comments.forEach((c) => {
      if (c.parentId) {
        const key = String(c.parentId);
        if (!map[key]) map[key] = [];
        map[key].push(c);
      }
    });
    return map;
  }, [comments]);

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
        prev.filter(
          (c) =>
            String(c._id || c.id) !== String(commentId) &&
            String(c.parentId || "") !== String(commentId)
        )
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

  const handleLikeComment = async (commentId) => {
    if (!requireAuth("like comments")) return;
    try {
      const res = await likeComment(commentId);
      setComments((prev) =>
        prev.map((c) =>
          String(c._id || c.id) === String(commentId)
            ? { ...c, likes: res.data?.likes || c.likes }
            : c
        )
      );
    } catch {
      toast.error("Failed to like comment");
    }
  };

  const handleReplySubmit = async (e, parentId) => {
    e.preventDefault();
    if (!requireAuth("reply")) return;
    if (!replyText.trim()) return;
    try {
      const res = await addComment(id, replyText, parentId);
      const newReply = res.data?.comment || res.data;
      setComments((prev) => [newReply, ...prev]);
      setReplyText("");
      setReplyingToId(null);
      toast.success("Reply posted!");
    } catch {
      toast.error("Failed to post reply");
    }
  };

  const handleOpenPlaylists = async () => {
    if (!requireAuth("save to playlists")) return;
    setPlaylistModalOpen(true);
    try {
      const res = await getMyPlaylists();
      setPlaylists(res.data?.playlists || []);
    } catch {
      toast.error("Failed to load playlists");
    }
  };

  const handleTogglePlaylist = async (playlistId) => {
    try {
      const res = await togglePlaylistVideo(playlistId, id);
      const updated = res.data?.playlist;
      setPlaylists((prev) =>
        prev.map((p) => (p._id === playlistId ? { ...p, videos: updated?.videos || p.videos } : p))
      );
      toast.success(res.data?.added ? "Added to playlist" : "Removed from playlist");
    } catch {
      toast.error("Failed to update playlist");
    }
  };

  const handleCreatePlaylistInModal = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      const res = await createPlaylist({ name: newPlaylistName.trim(), videoId: id });
      const created = res.data?.playlist;
      if (created) {
        setPlaylists((prev) => [created, ...prev]);
        setNewPlaylistName("");
        toast.success(`Saved to "${created.name}"`);
      }
    } catch {
      toast.error("Failed to create playlist");
    }
  };

  const handleQualityChange = (nextQuality) => {
    if (videoRef.current) {
      pendingSeekRef.current = {
        time: videoRef.current.currentTime || 0,
        wasPlaying: !videoRef.current.paused,
      };
    }
    setQuality(nextQuality);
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
                  ref={videoRef}
                  controls
                  autoPlay
                  playsInline
                  src={getCloudinaryVideoUrl(getMediaUrl(video.videoUrl), quality)}
                  onLoadedMetadata={() => {
                    if (pendingSeekRef.current && videoRef.current) {
                      videoRef.current.currentTime = pendingSeekRef.current.time;
                      if (pendingSeekRef.current.wasPlaying) {
                        videoRef.current.play().catch(() => {});
                      }
                      pendingSeekRef.current = null;
                    }
                  }}
                  poster={!isVideoUrl(video.thumbnail) && video.thumbnail ? getMediaUrl(video.thumbnail) : undefined}
                  className="video-element"
                />
              </div>

              {/* Player Controls Bar (Shortcuts + Quality) */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginTop: "10px",
                  fontSize: "12px",
                  color: "#888",
                }}
              >
                <span>
                  Shortcuts: <strong style={{ color: "#bbb" }}>Space/K</strong> Play •{" "}
                  <strong style={{ color: "#bbb" }}>J/L</strong> ±10s •{" "}
                  <strong style={{ color: "#bbb" }}>M</strong> Mute •{" "}
                  <strong style={{ color: "#bbb" }}>F</strong> Fullscreen
                </span>

                {video.videoUrl?.includes("res.cloudinary.com/") && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span>Quality:</span>
                    {["auto", "720p", "480p", "360p"].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleQualityChange(q)}
                        style={{
                          padding: "3px 9px",
                          borderRadius: "6px",
                          fontSize: "11.5px",
                          fontWeight: 600,
                          background: quality === q ? "#f1f1f1" : "#222",
                          color: quality === q ? "#0f0f0f" : "#ccc",
                        }}
                      >
                        {q === "auto" ? "Auto" : q}
                      </button>
                    ))}
                  </div>
                )}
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

                  <button onClick={handleOpenPlaylists} className="action-btn">
                    <FaList /> <span>Playlist</span>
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
                  {topComments.length === 0 ? (
                    <p className="no-comments">No comments yet. Be the first to comment!</p>
                  ) : (
                    topComments.map((comment, index) => {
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
                      const commentLikes = Array.isArray(comment.likes) ? comment.likes : [];
                      const isCommentLiked = Boolean(
                        currentUserId &&
                        commentLikes.some((uid) => String(uid) === String(currentUserId))
                      );
                      const replies = repliesByParent[String(commentId)] || [];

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

                            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "8px" }}>
                              <button
                                type="button"
                                onClick={() => handleLikeComment(commentId)}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  background: "transparent",
                                  color: isCommentLiked ? "#3ea6ff" : "#aaa",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                }}
                              >
                                <FaThumbsUp size={12} />
                                <span>{commentLikes.length}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setReplyingToId(replyingToId === commentId ? null : commentId)
                                }
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  background: "transparent",
                                  color: "#aaa",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                }}
                              >
                                <FaReply size={11} /> Reply
                              </button>
                            </div>

                            {replyingToId === commentId && (
                              <form
                                onSubmit={(e) => handleReplySubmit(e, commentId)}
                                style={{ display: "flex", gap: "8px", marginTop: "10px" }}
                              >
                                <input
                                  type="text"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Write a reply..."
                                  className="comment-input"
                                  style={{ fontSize: "13px", padding: "7px 2px" }}
                                />
                                <button
                                  type="submit"
                                  disabled={!replyText.trim()}
                                  className="comment-submit-btn"
                                  style={{ padding: "6px 14px", fontSize: "12.5px" }}
                                >
                                  Reply
                                </button>
                              </form>
                            )}

                            {replies.length > 0 && (
                              <div
                                style={{
                                  marginTop: "12px",
                                  paddingLeft: "14px",
                                  borderLeft: "2px solid rgba(255,255,255,0.1)",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "10px",
                                }}
                              >
                                {replies.map((reply) => (
                                  <div key={reply._id} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                                    <img
                                      src={reply.userId?.profilePic ? getMediaUrl(reply.userId.profilePic) : DEFAULT_PROFILE}
                                      alt="user"
                                      onError={(e) => { e.target.src = DEFAULT_PROFILE; }}
                                      style={{ width: "26px", height: "26px", borderRadius: "50%", objectFit: "cover" }}
                                    />
                                    <div style={{ flex: 1 }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                        <span className="comment-author" style={{ fontSize: "12.5px" }}>
                                          @{reply.userId?.username || reply.userId?.fullName || "user"}
                                        </span>
                                        <span className="comment-time">
                                          {reply.createdAt ? new Date(reply.createdAt).toLocaleDateString() : ""}
                                        </span>
                                      </div>
                                      <p className="comment-body" style={{ fontSize: "13px" }}>{reply.text}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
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

      {playlistModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.78)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 3000,
          }}
        >
          <div
            style={{
              width: "min(360px, 92vw)",
              background: "#181818",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "16px",
              padding: "20px",
              display: "grid",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#f1f1f1" }}>
                Save to playlist
              </h3>
              <button
                type="button"
                onClick={() => setPlaylistModalOpen(false)}
                style={{ background: "transparent", color: "#aaa", padding: "4px" }}
              >
                <FaTimes size={14} />
              </button>
            </div>

            <div style={{ display: "grid", gap: "8px", maxHeight: "200px", overflowY: "auto" }}>
              {playlists.length === 0 ? (
                <p style={{ margin: 0, fontSize: "13px", color: "#888" }}>
                  No playlists yet. Create one below.
                </p>
              ) : (
                playlists.map((pl) => {
                  const hasVideo = (pl.videos || []).some(
                    (v) => String(typeof v === "object" ? v._id : v) === String(id)
                  );
                  return (
                    <label
                      key={pl._id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "8px 10px",
                        borderRadius: "10px",
                        background: "rgba(255,255,255,0.04)",
                        cursor: "pointer",
                        fontSize: "13.5px",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={hasVideo}
                        onChange={() => handleTogglePlaylist(pl._id)}
                      />
                      <span style={{ flex: 1 }}>{pl.name}</span>
                    </label>
                  );
                })
              )}
            </div>

            <form onSubmit={handleCreatePlaylistInModal} style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "#121212",
                  color: "#f1f1f1",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={!newPlaylistName.trim()}
                className="yt-btn-primary"
                style={{ padding: "8px 14px" }}
              >
                <FaPlus size={11} /> Add
              </button>
            </form>
          </div>
        </div>
      )}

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