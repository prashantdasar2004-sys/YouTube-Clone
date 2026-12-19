import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FaCheckCircle, FaUserPlus, FaVideo } from "react-icons/fa";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import { getChannel, subscribeChannel, getMediaUrl } from "../../services/api";

const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

function Channel() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribed, setSubscribed] = useState(false);
  const [user] = useState(() => getCurrentUser());

  useEffect(() => {
    let isMounted = true;
    const currentUser = getCurrentUser();

    async function fetchChannel() {
      try {
        setLoading(true);
        const res = await getChannel(id);
        if (!isMounted) return;
        setChannel(res.data.user);
        setVideos((res.data.videos || []).filter((video) => video.type !== "short"));
        setSubscribed((currentUser?.subscribedChannels || []).includes(id));
      } catch (error) {
        if (!isMounted) return;
        console.error("Error fetching channel:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (id) {
      fetchChannel();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleSubscribe = async () => {
    if (!localStorage.getItem("token")) {
      toast.error("Please login to subscribe");
      navigate("/login");
      return;
    }
    try {
      const res = await subscribeChannel(id);
      const isSubscribed = res.data.subscribed;

      setSubscribed(isSubscribed);
      if (res.data?.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }

      setChannel((prev) => {
        if (!prev) return prev;
        const currentSubscribers = prev.subscribers || [];
        const newCount = isSubscribed
          ? [...currentSubscribers, "temp_id"]
          : currentSubscribers.slice(0, -1);

        return { ...prev, subscribers: newCount };
      });
      toast.success(isSubscribed ? "Subscribed!" : "Unsubscribed");
    } catch (error) {
      console.error("Subscription error:", error);
      toast.error(error.response?.data?.message || "Subscribe action failed");
    }
  };

  const displayName = channel?.fullName || channel?.username || "Channel";
  const initialLetter = displayName.charAt(0).toUpperCase();

  return (
    <>
      <Navbar />
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main">
          {loading || !channel ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
              <div className="yt-skeleton" style={{ height: "160px", borderRadius: "16px" }} />
              <SkeletonGrid count={6} />
            </div>
          ) : (
            <>
              {/* Channel Banner + Profile Card */}
              <div className="yt-channel-hero">
                <div className="yt-channel-banner" />

                <div className="yt-channel-header-row">
                  <div className="yt-channel-identity">
                    <div className="yt-channel-avatar-wrap">
                      {channel.profilePic ? (
                        <img
                          src={getMediaUrl(channel.profilePic)}
                          alt={displayName}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_PROFILE;
                          }}
                          className="yt-channel-avatar"
                        />
                      ) : (
                        <span className="yt-channel-avatar-fallback">{initialLetter}</span>
                      )}
                    </div>

                    <div>
                      <h1 className="yt-channel-name">{displayName}</h1>
                      <p className="yt-channel-handle">@{channel.username}</p>
                      <div className="yt-channel-stats">
                        <span>
                          <strong>{channel.subscribers?.length || 0}</strong> subscribers
                        </span>
                        <span>•</span>
                        <span>
                          <strong>{videos.length}</strong> videos
                        </span>
                      </div>
                    </div>
                  </div>

                  {String(user?._id || user?.id || "") !== String(channel._id) && (
                    <button
                      type="button"
                      onClick={handleSubscribe}
                      className={`yt-sub-pill ${subscribed ? "subscribed" : ""}`}
                    >
                      {subscribed ? (
                        <>
                          <FaCheckCircle size={14} /> Subscribed
                        </>
                      ) : (
                        <>
                          <FaUserPlus size={14} /> Subscribe
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
                <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>Videos</h2>
                <span className="yt-count-badge">{videos.length} uploads</span>
              </div>

              {videos.length === 0 ? (
                <div className="yt-empty-card">
                  <div className="yt-empty-icon">
                    <FaVideo />
                  </div>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                    No videos uploaded yet
                  </h3>
                  <p style={{ margin: 0, color: "#aaaaaa" }}>
                    This channel hasn&apos;t published any videos yet.
                  </p>
                </div>
              ) : (
                <div className="yt-grid">
                  {videos.map((video) => (
                    <VideoCard key={video._id} video={video} />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <style>{`
        .yt-channel-hero {
          border-radius: 18px;
          overflow: hidden;
          background: #161616;
          border: 1px solid rgba(255, 255, 255, 0.08);
          margin-bottom: 32px;
        }

        .yt-channel-banner {
          height: 130px;
          background: radial-gradient(circle at 20% 20%, rgba(255, 0, 51, 0.35), transparent 55%),
            linear-gradient(120deg, #1f1f24 0%, #141418 60%, #2a1218 100%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        }

        .yt-channel-header-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          padding: 20px 28px 24px;
        }

        .yt-channel-identity {
          display: flex;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        .yt-channel-avatar-wrap {
          width: 92px;
          height: 92px;
          border-radius: 50%;
          overflow: hidden;
          background: linear-gradient(135deg, #ff0033, #a80022);
          border: 3px solid #161616;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .yt-channel-avatar {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .yt-channel-avatar-fallback {
          font-size: 36px;
          font-weight: 700;
          color: #fff;
        }

        .yt-channel-name {
          margin: 0;
          font-size: 26px;
          font-weight: 700;
          letter-spacing: -0.4px;
        }

        .yt-channel-handle {
          margin: 4px 0 8px;
          color: #aaaaaa;
          font-size: 13.5px;
          font-weight: 500;
        }

        .yt-channel-stats {
          display: flex;
          gap: 10px;
          color: #aaaaaa;
          font-size: 13.5px;
        }

        .yt-channel-stats strong {
          color: #f1f1f1;
        }

        .yt-sub-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 22px;
          border-radius: 999px;
          background: #f1f1f1;
          color: #0f0f0f;
          font-weight: 600;
          font-size: 14px;
        }

        .yt-sub-pill:hover {
          background: #d9d9d9;
        }

        .yt-sub-pill.subscribed {
          background: #272727;
          color: #f1f1f1;
        }

        .yt-sub-pill.subscribed:hover {
          background: #3a3a3a;
        }
      `}</style>
    </>
  );
}

export default Channel;
