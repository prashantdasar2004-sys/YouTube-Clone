import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import { getChannel, subscribeChannel, getMediaUrl, isVideoUrl } from "../../services/api";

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
  const [subscribed, setSubscribed] = useState(false);
  const [user] = useState(() => getCurrentUser());

  useEffect(() => {
    let isMounted = true;
    const currentUser = getCurrentUser();

    async function fetchChannel() {
      try {
        const res = await getChannel(id);
        if (!isMounted) return;
        setChannel(res.data.user);
        setVideos((res.data.videos || []).filter((video) => video.type !== "short"));
        
        setSubscribed((currentUser?.subscribedChannels || []).includes(id));
      } catch (error) {
        if (!isMounted) return;
        console.error("Error fetching channel:", error);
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

  if (!channel) return <h2 style={{ color: "#fff", padding: "100px" }}>Loading...</h2>;

  return (
    <>
      <Navbar />
      <div style={{ display: "flex", background: "#0f0f0f", minHeight: "100vh", color: "#fff" }}>
        <Sidebar />
        <div style={{ 
          flex: 1, 
          marginLeft: "240px", 
          padding: "95px 30px",
        }} 
        className="channel-container"> 
          
          {/* Unified Channel Header Card */}
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "28px 32px",
            background: "linear-gradient(135deg, rgba(255, 0, 51, 0.07) 0%, rgba(255, 255, 255, 0.02) 100%)",
            borderRadius: "20px",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
            marginBottom: "36px",
            flexWrap: "wrap", gap: "24px"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
              <img
                src={getMediaUrl(channel.profilePic) || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                alt="profile"
                style={{
                  width: "105px", height: "105px", borderRadius: "50%",
                  objectFit: "cover", border: "3px solid rgba(255, 255, 255, 0.15)",
                  boxShadow: "0 8px 24px rgba(255,0,51,0.25)", background: "#1c1c26"
                }}
              />
              <div>
                <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "700", color: "#fff", letterSpacing: "-0.5px" }}>
                  {channel.fullName || channel.username}
                </h1>
                <p style={{ color: "#ff4d4d", margin: "4px 0 10px 0", fontSize: "14px", fontWeight: "600" }}>@{channel.username}</p>
                <div style={{ display: "flex", gap: "16px", color: "#9090a0", fontSize: "14px", fontWeight: "500" }}>
                  <span><strong style={{ color: "#fff" }}>{channel.subscribers?.length || 0}</strong> subscribers</span>
                  <span>•</span>
                  <span><strong style={{ color: "#fff" }}>{videos.length}</strong> videos</span>
                </div>
              </div>
            </div>

            {user?._id !== channel._id && (
              <button
                onClick={handleSubscribe}
                style={{
                  border: "none",
                  background: subscribed ? "rgba(255,255,255,0.12)" : "linear-gradient(135deg, #ff0033, #cc0029)",
                  color: "#fff", padding: "11px 26px", borderRadius: "24px",
                  cursor: "pointer", fontWeight: "600", fontSize: "14px", transition: "all 0.2s ease",
                  boxShadow: subscribed ? "none" : "0 4px 14px rgba(255,0,51,0.35)",
                }}
              >
                {subscribed ? "✓ Subscribed" : "+ Subscribe"}
              </button>
            )}
          </div>

          {/* Videos Grid */}
          <h2 style={{ marginBottom: "20px", fontSize: "22px", fontWeight: "700" }}>Channel Videos</h2>
          {videos.length === 0 ? (
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,255,255,0.12)", padding: "50px", borderRadius: "20px", textAlign: "center" }}>
              <h3 style={{ color: "#fff", margin: "0 0 8px 0" }}>No Videos Uploaded 😕</h3>
              <p style={{ color: "#80808e", margin: 0 }}>This channel has not uploaded any videos yet.</p>
            </div>
          ) : (
            <div style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", 
              gap: "24px" 
            }}>
              {videos.map((video) => (
                <Link key={video._id} to={`/video/${video._id}`} style={{ textDecoration: "none", color: "#fff" }}>
                  <div style={{ background: "#161620", borderRadius: "16px", overflow: "hidden", cursor: "pointer", transition: "all 0.25s ease", border: "1px solid rgba(255,255,255,0.06)" }}
                       onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-6px)"}
                       onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}>
                    {(() => {
                      const rawThumb = video.thumbnail?.trim() || video.videoUrl?.trim() || "";
                      const thumbUrl = getMediaUrl(rawThumb);
                      return isVideoUrl(rawThumb) ? (
                        <video
                          src={thumbUrl}
                          muted
                          preload="metadata"
                          playsInline
                          style={{ width: "100%", height: "190px", objectFit: "cover", background: "#111" }}
                        />
                      ) : (
                        <img
                          src={thumbUrl || "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800"}
                          alt={video.title}
                          onError={(e) => {
                            e.target.src = "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800";
                          }}
                          style={{ width: "100%", height: "190px", objectFit: "cover" }}
                        />
                      );
                    })()}
                    <div style={{ padding: "16px" }}>
                      <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: "600", color: "#fff", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{video.title}</h3>
                      <p style={{ color: "#80808e", fontSize: "13px", margin: "0 0 4px" }}>👁️ {video.views} views</p>
                      <p style={{ color: "#60606e", fontSize: "12px", margin: 0 }}>
                        {new Date(video.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Channel;
