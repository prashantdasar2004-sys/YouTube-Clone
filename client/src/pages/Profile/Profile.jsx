import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import { FaUserCircle, FaCamera, FaUpload, FaEdit, FaVideo } from "react-icons/fa";
import { getMyVideos, updateProfile, getMediaUrl } from "../../services/api";
import toast from "react-hot-toast";

function Profile() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);

  // Initialize user from localStorage safely
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [profilePic, setProfilePic] = useState(null);
  const [preview, setPreview] = useState(user?.profilePic || "");
  const [showEditProfile, setShowEditProfile] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchMyVideos() {
      try {
        const res = await getMyVideos();
        if (isMounted) {
          setVideos((res.data || []).filter((video) => video.type !== "short"));
        }
      } catch (error) {
        console.error("Error fetching videos:", error);
      }
    }

    fetchMyVideos();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleUpdate = async () => {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("fullName", fullName);
      formData.append("username", username);

      if (profilePic === "REMOVE_PHOTO") {
        formData.append("removeProfilePic", "true");
      } else if (profilePic) {
        formData.append("profilePic", profilePic);
      }

      const res = await updateProfile(formData);

      localStorage.setItem("user", JSON.stringify(res.data));
      setUser(res.data);
      setPreview(res.data.profilePic || "");

      toast.success("Profile Updated Successfully!");
      setShowEditProfile(false);
    } catch (error) {
      console.error("Update failed:", error);
      toast.error("Update Failed");
    } finally {
      setLoading(false);
    }
  };

  const initialLetter = (user?.fullName || user?.username || "U").charAt(0).toUpperCase();

  return (
    <>
      <Navbar />
      <div style={{ display: "flex", background: "#0f0f12", minHeight: "100vh", color: "#fff", fontFamily: "'Inter', sans-serif" }}>
        <Sidebar />

        <div
          style={{
            flex: 1,
            marginLeft: "240px",
            padding: "85px 40px 40px 40px",
            maxWidth: "1400px",
            boxSizing: "border-box",
          }}
        >
          {/* Unified Channel Header Card */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "28px 32px",
              background: "linear-gradient(135deg, rgba(255, 0, 51, 0.07) 0%, rgba(255, 255, 255, 0.02) 100%)",
              borderRadius: "20px",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              marginBottom: "36px",
              flexWrap: "wrap",
              gap: "24px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
              {/* Avatar Container */}
              <div
                style={{
                  width: "105px",
                  height: "105px",
                  borderRadius: "50%",
                  border: "3px solid rgba(255, 255, 255, 0.15)",
                  boxShadow: "0 8px 24px rgba(255, 0, 51, 0.25)",
                  overflow: "hidden",
                  background: "linear-gradient(135deg, #ff0033 0%, #a80022 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {preview ? (
                  <img
                    src={getMediaUrl(preview)}
                    alt="profile"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={() => setPreview("")}
                  />
                ) : (
                  <div
                    style={{
                      fontSize: "44px",
                      fontWeight: "700",
                      color: "#ffffff",
                    }}
                  >
                    {initialLetter}
                  </div>
                )}
              </div>

              {/* User Info */}
              <div>
                <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "700", color: "#ffffff", letterSpacing: "-0.5px" }}>
                  {user?.fullName || "User Name"}
                </h1>
                <p style={{ margin: "4px 0 10px 0", color: "#ff4d4d", fontSize: "14px", fontWeight: "600" }}>
                  @{user?.username || "username"}
                </p>
                <div style={{ display: "flex", gap: "16px", color: "#9090a0", fontSize: "14px", fontWeight: "500" }}>
                  <span><strong style={{ color: "#fff" }}>{videos.length}</strong> videos</span>
                  <span>•</span>
                  <span><strong style={{ color: "#fff" }}>{user?.subscribers?.length || 0}</strong> subscribers</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <button
                onClick={() => setShowEditProfile(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(255, 255, 255, 0.08)",
                  color: "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  padding: "10px 20px",
                  borderRadius: "24px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.16)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)";
                }}
              >
                <FaEdit size={14} /> Edit Profile
              </button>

              <Link
                to="/upload"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "linear-gradient(135deg, #ff0033 0%, #cc0029 100%)",
                  color: "#ffffff",
                  textDecoration: "none",
                  padding: "10px 22px",
                  borderRadius: "24px",
                  fontWeight: "600",
                  fontSize: "14px",
                  boxShadow: "0 4px 14px rgba(255,0,51,0.35)",
                  transition: "all 0.2s ease",
                }}
              >
                <FaUpload size={14} /> Upload Video
              </Link>
            </div>
          </div>

          {/* Edit Profile Modal */}
          {showEditProfile && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.8)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                zIndex: 9999,
                backdropFilter: "blur(10px)",
              }}
            >
              <div
                style={{
                  width: "420px",
                  background: "#16161e",
                  borderRadius: "24px",
                  padding: "32px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
                }}
              >
                <h2 style={{ textAlign: "center", marginBottom: "20px", margin: 0, color: "#fff", fontSize: "22px" }}>
                  Edit Channel Profile
                </h2>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", margin: "20px 0 24px 0" }}>
                  <label style={{ cursor: "pointer", position: "relative" }}>
                    <div
                      style={{
                        width: "100px",
                        height: "100px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        background: "#252530",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "3px solid #ff0033",
                      }}
                    >
                      {preview ? (
                        <img src={getMediaUrl(preview)} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <FaUserCircle size={90} color="#777" />
                      )}
                    </div>
                    <div
                      style={{
                        position: "absolute",
                        bottom: 0,
                        right: 0,
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        background: "#ff0033",
                        color: "#fff",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
                      }}
                    >
                      <FaCamera size={14} />
                    </div>
                    <input
                      hidden
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setProfilePic(file);
                          setPreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                  </label>

                  {preview && (
                    <button
                      onClick={() => {
                        setPreview("");
                        setProfilePic("REMOVE_PHOTO");
                      }}
                      style={{
                        marginTop: "12px",
                        background: "transparent",
                        border: "none",
                        color: "#ff4d4d",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "600",
                      }}
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <div style={{ display: "grid", gap: "14px" }}>
                  <div>
                    <label style={{ fontSize: "12px", color: "#aaa", marginBottom: "6px", display: "block" }}>Full Name</label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", color: "#aaa", marginBottom: "6px", display: "block" }}>Username</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username"
                      style={inputStyle}
                    />
                  </div>

                  <button
                    onClick={handleUpdate}
                    disabled={loading}
                    style={{
                      background: "linear-gradient(135deg, #ff0033, #cc0029)",
                      border: "none",
                      color: "#fff",
                      padding: "13px",
                      borderRadius: "14px",
                      fontWeight: "700",
                      fontSize: "15px",
                      cursor: "pointer",
                      marginTop: "10px",
                      boxShadow: "0 4px 15px rgba(255,0,51,0.4)",
                    }}
                  >
                    {loading ? "Updating..." : "Save Changes"}
                  </button>

                  <button
                    onClick={() => setShowEditProfile(false)}
                    style={{
                      background: "transparent",
                      border: "1px solid rgba(255,255,255,0.15)",
                      color: "#ccc",
                      padding: "12px",
                      borderRadius: "14px",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* My Videos Section */}
          <div style={{ marginTop: "40px", width: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <FaVideo color="#ff0033" size={20} />
                <h2 style={{ margin: 0, color: "#fff", fontSize: "24px", fontWeight: "700" }}>Uploaded Videos</h2>
              </div>
              <span style={{ color: "#80808e", fontSize: "14px", fontWeight: "500" }}>{videos.length} total videos</span>
            </div>

            {videos.length === 0 ? (
              <div
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px dashed rgba(255,255,255,0.12)",
                  borderRadius: "20px",
                  padding: "60px 20px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "50%",
                    background: "rgba(255,0,51,0.1)",
                    color: "#ff0033",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px auto",
                  }}
                >
                  <FaVideo size={28} />
                </div>
                <h3 style={{ color: "#fff", marginBottom: "8px", fontSize: "18px", margin: "0 0 6px 0" }}>No Videos Uploaded Yet</h3>
                <p style={{ color: "#80808e", margin: "0 0 20px 0", fontSize: "14px" }}>Share your content with the world 🚀</p>
                <Link
                  to="/upload"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    background: "#ff0033",
                    color: "#fff",
                    textDecoration: "none",
                    padding: "10px 24px",
                    borderRadius: "20px",
                    fontWeight: "600",
                    fontSize: "14px",
                  }}
                >
                  <FaUpload size={14} /> Upload First Video
                </Link>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "24px" }}>
                {videos.map((video) => (
                  <div key={video._id} style={{ transition: "all 0.25s ease" }}>
                    <VideoCard video={video} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "12px",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "#1c1c26",
  color: "#fff",
  outline: "none",
  boxSizing: "border-box",
  fontSize: "14px",
};

export default Profile;
