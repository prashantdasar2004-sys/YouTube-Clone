import { useEffect, useRef, useState } from "react";
import {
  FaHeart,
  FaShare,
  FaEye,
  FaCommentDots,
  FaVolumeUp,
  FaVolumeMute,
  FaUserPlus,
  FaCheckCircle,
} from "react-icons/fa";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import API, {
  getVideos,
  getComments,
  addComment,
  subscribeChannel,
  getMediaUrl,
} from "../../services/api";

const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

// --- SUB-COMPONENT: Individual Short Video ---
const ShortVideo = ({
  video,
  index,
  activeVideo,
  muted,
  onLike,
  onComment,
  onSubscribe,
  subscribed,
  setMuted,
}) => {
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current) return;

    if (index === activeVideo) {
      videoRef.current.muted = muted;
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [activeVideo, muted, index]);

  const handleTap = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setPaused(false);
    } else {
      videoRef.current.pause();
      setPaused(true);
    }
  };

  const handleDoubleTap = () => {
    onLike(video._id);
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 900);
  };

  const lastTap = useRef(0);
  const handleInteraction = (e) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTap.current < 300) {
      handleDoubleTap();
    } else {
      handleTap();
    }
    lastTap.current = now;
  };

  const currentUser = getCurrentUser();
  const currentUserId = currentUser?._id || currentUser?.id;
  const shortOwnerId = video.userId?._id || video.userId?.id || video.userId;
  const isOwnShort = Boolean(
    currentUserId && shortOwnerId && String(currentUserId) === String(shortOwnerId)
  );
  const isChannelSubscribed = subscribed[shortOwnerId];

  return (
    <div className="short-slide">
      <div className="short-card">
        {/* Progress Bar */}
        <div className="short-progress-container">
          <div
            className="short-progress-bar"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Double-tap Heart Animation */}
        {showHeart && <div className="short-heart-pop">❤️</div>}

        {/* Video Element */}
        <video
          ref={videoRef}
          src={getMediaUrl(video.videoUrl?.trim())}
          loop
          playsInline
          preload="auto"
          onClick={handleInteraction}
          onTimeUpdate={(e) => {
            const { currentTime, duration } = e.target;
            setProgress(duration ? (currentTime / duration) * 100 : 0);
          }}
          className="short-video-player"
        />

        {/* Pause Overlay Indicator */}
        {paused && <div className="short-pause-indicator">⏸️</div>}

        {/* Bottom Info Gradient Overlay */}
        <div className="short-bottom-info">
          <div className="short-channel-row">
            <img
              src={
                video.userId?.profilePic
                  ? getMediaUrl(video.userId.profilePic)
                  : DEFAULT_PROFILE
              }
              alt="channel"
              onError={(e) => {
                e.target.src = DEFAULT_PROFILE;
              }}
              className="short-avatar"
            />
            <div className="short-channel-details">
              <span className="short-username">
                @{video.userId?.username || "user"}
              </span>
              {!isOwnShort && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSubscribe(shortOwnerId);
                  }}
                  className={`short-sub-btn ${
                    isChannelSubscribed ? "subscribed" : ""
                  }`}
                >
                  {isChannelSubscribed ? (
                    <>
                      <FaCheckCircle size={12} /> Subscribed
                    </>
                  ) : (
                    <>
                      <FaUserPlus size={12} /> Subscribe
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="short-title">{video.title}</p>
        </div>

        {/* Right Side Action Icons */}
        <div className="short-actions">
          <button
            onClick={() => onLike(video._id)}
            className="short-action-btn"
          >
            <FaHeart size={26} className="short-icon-heart" />
            <span>{video.likes?.length || 0}</span>
          </button>

          <div className="short-action-stat">
            <FaEye size={24} />
            <span>{video.views || 0}</span>
          </div>

          <button
            onClick={() => onComment(video._id)}
            className="short-action-btn"
          >
            <FaCommentDots size={24} />
            <span>Comment</span>
          </button>

          <button
            onClick={() => {
              navigator.clipboard.writeText(
                `${window.location.origin}/video/${video._id}`
              );
              toast.success("Short link copied!");
            }}
            className="short-action-btn"
          >
            <FaShare size={22} />
            <span>Share</span>
          </button>

          <button
            onClick={() => setMuted(!muted)}
            className="short-action-btn"
          >
            {muted ? <FaVolumeMute size={24} /> : <FaVolumeUp size={24} />}
            <span>{muted ? "Muted" : "Sound"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT: Shorts Page ---
function Shorts() {
  const [videos, setVideos] = useState([]);
  const [activeVideo, setActiveVideo] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [muted, setMuted] = useState(true);
  const [subscribed, setSubscribed] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchShorts() {
      try {
        setLoading(true);
        const res = await getVideos({ type: "short" });
        if (!isMounted) return;

        const shortsList = (res.data || []).filter((v) => v.type === "short");
        setVideos(shortsList);

        const user = getCurrentUser();
        const subscribedMap = {};
        shortsList.forEach((v) => {
          if (v.userId?._id) {
            subscribedMap[v.userId._id] = (
              user?.subscribedChannels || []
            ).includes(v.userId._id);
          }
        });
        setSubscribed(subscribedMap);
      } catch (error) {
        if (!isMounted) return;
        console.error("Fetch Shorts Error:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchShorts();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLike = async (videoId) => {
    if (!localStorage.getItem("token")) {
      return toast.error("Please login to like shorts");
    }
    try {
      const res = await API.put(`/video/like/${videoId}`);
      setVideos((prev) =>
        prev.map((v) =>
          v._id === videoId ? { ...v, likes: res.data.likes } : v
        )
      );
    } catch (error) {
      console.error("Like Error:", error);
      toast.error(error.response?.data?.message || "Failed to like short");
    }
  };

  const handleSubscribe = async (channelId) => {
    if (!localStorage.getItem("token")) {
      return toast.error("Please login to subscribe");
    }
    if (!channelId) return;
    try {
      const res = await subscribeChannel(channelId);
      const isSub = res.data.subscribed;
      setSubscribed((prev) => ({ ...prev, [channelId]: isSub }));
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      toast.success(isSub ? "Subscribed!" : "Unsubscribed");
    } catch (error) {
      console.error("Subscribe Error:", error);
      toast.error(error.response?.data?.message || "Subscribe action failed");
    }
  };

  const openComments = async (videoId) => {
    try {
      setSelectedVideoId(videoId);
      setShowComments(true);
      const res = await getComments(videoId);
      const commentsArray = Array.isArray(res.data)
        ? res.data
        : res.data?.comments || [];
      setComments(commentsArray);
    } catch (error) {
      console.error("Fetch Comments Error:", error);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!localStorage.getItem("token")) {
      return toast.error("Please login to comment");
    }
    if (!commentText.trim()) return;
    try {
      const res = await addComment(selectedVideoId, commentText);
      const newComment = res.data?.comment || res.data;
      setComments((prev) => [newComment, ...prev]);
      setCommentText("");
      toast.success("Comment posted!");
    } catch (error) {
      console.error("Post Comment Error:", error);
      toast.error(error.response?.data?.message || "Failed to post comment");
    }
  };

  const handleScroll = (e) => {
    const slideHeight = window.innerHeight - 70;
    const index = Math.round(e.target.scrollTop / slideHeight);
    if (index !== activeVideo && index >= 0 && index < videos.length) {
      setActiveVideo(index);
    }
  };

  return (
    <>
      <Navbar />
      <div className="shorts-page-container">
        <Sidebar />

        <main className="shorts-main-content">
          {loading ? (
            <div className="shorts-loading">Loading Shorts...</div>
          ) : videos.length === 0 ? (
            <div className="shorts-empty">
              <h2>No Shorts Available</h2>
              <p>Upload a short video to see it here!</p>
            </div>
          ) : (
            <div className="shorts-feed" onScroll={handleScroll}>
              {videos.map((video, index) => (
                <ShortVideo
                  key={video._id}
                  video={video}
                  index={index}
                  activeVideo={activeVideo}
                  muted={muted}
                  setMuted={setMuted}
                  onLike={handleLike}
                  onComment={openComments}
                  onSubscribe={handleSubscribe}
                  subscribed={subscribed}
                />
              ))}
            </div>
          )}
        </main>

        {/* Side Comments Drawer */}
        {showComments && (
          <aside className="shorts-comments-drawer">
            <div className="comments-drawer-header">
              <h3>Comments ({comments.length})</h3>
              <button
                onClick={() => setShowComments(false)}
                className="close-drawer-btn"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="drawer-comment-form"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="drawer-comment-input"
              />
              <button type="submit" className="drawer-comment-btn">
                Post
              </button>
            </form>

            <div className="drawer-comments-list">
              {comments.length === 0 ? (
                <p className="no-drawer-comments">
                  No comments yet. Start the conversation!
                </p>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} className="drawer-comment-item">
                    <img
                      src={
                        comment.userId?.profilePic
                          ? getMediaUrl(comment.userId.profilePic)
                          : DEFAULT_PROFILE
                      }
                      alt="user"
                      onError={(e) => {
                        e.target.src = DEFAULT_PROFILE;
                      }}
                      className="drawer-comment-avatar"
                    />
                    <div>
                      <div className="drawer-author-row">
                        <span className="drawer-author">
                          @{comment.userId?.username || "user"}
                        </span>
                        <span className="drawer-time">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="drawer-comment-text">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      <style>{`
        .shorts-page-container {
          display: flex;
          background: #000;
          color: #fff;
          height: 100vh;
          overflow: hidden;
          width: 100%;
        }

        .shorts-main-content {
          flex: 1;
          margin-left: var(--yt-sidebar-w);
          height: calc(100vh - 56px);
          margin-top: 56px;
          overflow: hidden;
          display: flex;
          justify-content: center;
          position: relative;
          transition: margin-left 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        body.yt-sidebar-collapsed .shorts-main-content {
          margin-left: var(--yt-sidebar-mini-w);
        }

        .shorts-feed {
          width: 100%;
          height: 100%;
          overflow-y: scroll;
          scroll-snap-type: y mandatory;
          scrollbar-width: none;
        }

        .shorts-feed::-webkit-scrollbar {
          display: none;
        }

        .short-slide {
          height: calc(100vh - 60px);
          display: flex;
          justify-content: center;
          align-items: center;
          scroll-snap-align: start;
          position: relative;
          padding: 10px 0;
          box-sizing: border-box;
        }

        .short-card {
          position: relative;
          width: 380px;
          max-width: 92vw;
          height: 92%;
          max-height: 720px;
          border-radius: 20px;
          overflow: hidden;
          background: #090909;
          box-shadow: 0 8px 32px rgba(0,0,0,0.7);
          border: 1px solid #1f1f1f;
        }

        .short-video-player {
          width: 100%;
          height: 100%;
          object-fit: cover;
          background: #000;
          cursor: pointer;
        }

        .short-progress-container {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: rgba(255,255,255,0.2);
          z-index: 20;
        }

        .short-progress-bar {
          height: 100%;
          background: #ff0000;
          transition: width 0.1s linear;
        }

        .short-pause-indicator {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 60px;
          z-index: 20;
          pointer-events: none;
          background: rgba(0,0,0,0.4);
          padding: 15px;
          border-radius: 50%;
        }

        .short-heart-pop {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 100px;
          z-index: 100;
          animation: pop 0.8s ease forwards;
          pointer-events: none;
        }

        .short-bottom-info {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 70px;
          padding: 20px 16px;
          background: linear-gradient(transparent, rgba(0,0,0,0.85));
          z-index: 20;
          pointer-events: auto;
        }

        .short-channel-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .short-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid #fff;
        }

        .short-channel-details {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .short-username {
          font-size: 15px;
          font-weight: 700;
          color: #fff;
          text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        }

        .short-sub-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          background: #ff0000;
          color: #fff;
          border: none;
          padding: 6px 14px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s;
        }

        .short-sub-btn.subscribed {
          background: rgba(255,255,255,0.2);
          color: #fff;
        }

        .short-title {
          margin: 10px 0 0;
          font-size: 14px;
          color: #fff;
          line-height: 1.4;
          text-shadow: 0 1px 3px rgba(0,0,0,0.8);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .short-actions {
          position: absolute;
          right: 12px;
          bottom: 25px;
          display: flex;
          flex-direction: column;
          gap: 18px;
          align-items: center;
          z-index: 30;
        }

        .short-action-btn {
          background: rgba(0,0,0,0.4);
          border: none;
          color: #fff;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          padding: 10px;
          border-radius: 50%;
          backdrop-filter: blur(4px);
          transition: transform 0.2s;
        }

        .short-action-btn:hover {
          transform: scale(1.1);
          background: rgba(0,0,0,0.6);
        }

        .short-icon-heart {
          color: #ff3b30;
        }

        .short-action-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: #fff;
          background: rgba(0,0,0,0.4);
          padding: 8px 10px;
          border-radius: 50%;
        }

        .shorts-comments-drawer {
          width: 360px;
          background: #181818;
          border-left: 1px solid #272727;
          padding: 20px;
          display: flex;
          flex-direction: column;
          position: absolute;
          right: 0;
          top: 60px;
          height: calc(100vh - 60px);
          z-index: 100;
          box-shadow: -5px 0 25px rgba(0,0,0,0.5);
        }

        .comments-drawer-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .comments-drawer-header h3 {
          margin: 0;
          font-size: 18px;
        }

        .close-drawer-btn {
          background: none;
          border: none;
          color: #fff;
          font-size: 20px;
          cursor: pointer;
        }

        .drawer-comment-form {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
        }

        .drawer-comment-input {
          flex: 1;
          padding: 10px 14px;
          border: 1px solid #333;
          border-radius: 20px;
          background: #252525;
          color: #fff;
          outline: none;
          font-size: 13px;
        }

        .drawer-comment-btn {
          border: none;
          background: #ff0000;
          color: #fff;
          padding: 0 16px;
          border-radius: 20px;
          cursor: pointer;
          font-weight: 600;
          font-size: 13px;
        }

        .drawer-comments-list {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .drawer-comment-item {
          display: flex;
          gap: 10px;
          border-bottom: 1px solid #252525;
          padding-bottom: 12px;
        }

        .drawer-comment-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          object-fit: cover;
        }

        .drawer-author-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .drawer-author {
          font-size: 13px;
          font-weight: 600;
        }

        .drawer-time {
          font-size: 11px;
          color: #888;
        }

        .drawer-comment-text {
          margin: 4px 0 0;
          font-size: 13px;
          color: #ddd;
        }

        .shorts-loading, .shorts-empty {
          text-align: center;
          padding: 100px 20px;
          font-size: 18px;
        }

        @keyframes pop {
          0% { transform: translate(-50%, -50%) scale(0.3); opacity: 0; }
          50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
        }

        @media (max-width: 1024px) {
          .shorts-main-content,
          body.yt-sidebar-collapsed .shorts-main-content {
            margin-left: var(--yt-sidebar-mini-w);
          }
        }

        @media (max-width: 768px) {
          .shorts-main-content,
          body.yt-sidebar-collapsed .shorts-main-content {
            margin-left: 0;
            height: calc(100vh - 114px);
          }
          .shorts-comments-drawer {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}

export default Shorts;
