import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import { uploadVideo } from "../../services/api";

function UploadVideo() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [video, setVideo] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [type, setType] = useState("video");
  const [category, setCategory] = useState("All");

  const categories = [
    "All", "Music", "Gaming", "News", "Movies", 
    "Coding", "React", "JavaScript", "Technology", "Sports",
  ];

  // Redirect to login if user is not authenticated
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login to upload content");
      navigate("/login");
    }
  }, [navigate]);

  // Clean up memory when component unmounts or preview changes
  useEffect(() => {
    return () => {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      return toast.error("Please enter a video title");
    }

    if (!video) {
      return toast.error("Please select a video file");
    }

    try {
      setLoading(true);
      setUploadProgress(0);
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("video", video);
      formData.append("type", type);
      formData.append("category", category);

      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      await uploadVideo(formData, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percent);
        }
      });

      toast.success(type === "short" ? "Short uploaded successfully!" : "Video uploaded successfully!");
      navigate(type === "short" ? "/shorts" : "/");
    } catch (error) {
      console.error("Upload Error:", error);
      const serverMsg = error.response?.data?.message || error.message || "Upload failed. Please try again.";
      toast.error(serverMsg);

      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        localStorage.clear();
        navigate("/login");
      }
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };


  return (
    <>
      <Navbar />
      <div className="upload-page-container">
        <Sidebar />

        <main className="upload-main-content">
          <div className="upload-card">
            <h1 className="upload-title">
              Upload Content
            </h1>
            <p className="upload-subtitle">
              Upload a video or short to your channel
            </p>


            <form onSubmit={handleUpload}>
              <label style={labelStyle}>Content Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
                <option value="video">Video</option>
                <option value="short">Short</option>
              </select>

              <label style={labelStyle}>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <label style={labelStyle}>Title</label>
              <input
                type="text"
                placeholder="Enter title..."
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={inputStyle}
              />

              <label style={labelStyle}>Description</label>
              <textarea
                rows="5"
                placeholder="Enter description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ ...inputStyle, resize: "none" }}
              />

              <div style={{ display: "flex", gap: "20px", marginTop: "30px", flexWrap: "wrap" }}>
                {/* VIDEO UPLOAD */}
                <div style={uploadBox}>
                  <h3 style={{ marginBottom: "15px", fontSize: "16px" }}>Upload Video</h3>
                  <input
                    type="file"
                    accept="video/*"
                    required
                    onChange={(e) => setVideo(e.target.files[0])}
                    style={{ fontSize: "14px" }}
                  />
                  {video && (
                    <div style={fileSelectedStyle}>
                      ✅ Selected: <br /> {video.name}
                    </div>
                  )}
                </div>

                {/* THUMBNAIL UPLOAD (Only for Videos) */}
                {type === "video" && (
                  <div style={uploadBox}>
                    <h3 style={{ marginBottom: "15px", fontSize: "16px" }}>Upload Thumbnail</h3>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setThumbnail(file);
                          setThumbnailPreview(URL.createObjectURL(file));
                        }
                      }}
                      style={{ fontSize: "14px" }}
                    />
                    {thumbnailPreview && (
                      <img
                        src={thumbnailPreview}
                        alt="preview"
                        style={{ width: "100%", height: "170px", objectFit: "cover", borderRadius: "12px", marginTop: "12px" }}
                      />
                    )}
                  </div>
                )}
              </div>

              {loading && (
                <div style={{ marginTop: "24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#ccc", marginBottom: "8px" }}>
                    <span>{uploadProgress < 100 ? "Uploading file..." : "Saving video..."}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div style={{ width: "100%", height: "8px", background: "#2b2b2b", borderRadius: "999px", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${uploadProgress}%`,
                        height: "100%",
                        background: "#ff0000",
                        transition: "width 0.2s ease",
                      }}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  marginTop: loading ? "16px" : "35px",
                  background: loading ? "#555" : "#ff0000",
                  color: "#fff",
                  border: "none",
                  padding: "18px",
                  borderRadius: "14px",
                  fontSize: "18px",
                  fontWeight: "bold",
                  cursor: loading ? "not-allowed" : "pointer",
                  transition: "0.2s",
                }}
              >
                {loading
                  ? uploadProgress < 100
                    ? `Uploading... ${uploadProgress}%`
                    : "Finalizing..."
                  : `Upload ${type === "short" ? "Short" : "Video"}`}
              </button>
            </form>
          </div>
        </main>
      </div>

      <style>{`
        .upload-page-container {
          display: flex;
          background: #0f0f0f;
          min-height: 100vh;
          color: #fff;
          width: 100%;
          box-sizing: border-border-box;
        }

        .upload-main-content {
          flex: 1;
          margin-left: 220px;
          padding: 100px 25px 40px;
          display: flex;
          justify-content: center;
          width: calc(100% - 220px);
          box-sizing: border-box;
          transition: all 0.3s ease;
        }

        .upload-card {
          width: 100%;
          max-width: 900px;
          background: #181818;
          border-radius: 24px;
          padding: 35px;
          border: 1px solid #272727;
          box-shadow: 0 0 25px rgba(0,0,0,0.4);
          box-sizing: border-box;
        }

        .upload-title {
          color: #fff;
          font-size: 32px;
          margin-bottom: 10px;
          font-weight: 700;
        }

        .upload-subtitle {
          color: #aaa;
          margin-bottom: 30px;
          font-size: 15px;
        }

        @media (max-width: 768px) {
          .upload-main-content {
            margin-left: 80px;
            width: calc(100% - 80px);
            padding: 85px 15px 30px;
          }
          .upload-card {
            padding: 20px;
            border-radius: 16px;
          }
          .upload-title {
            font-size: 24px;
          }
        }

        @media (max-width: 480px) {
          .upload-main-content {
            margin-left: 0;
            width: 100%;
            padding: 80px 10px 20px;
          }
          .upload-card {
            padding: 16px;
          }
        }
      `}</style>
    </>
  );
}

const labelStyle = { color: "#fff", fontSize: "15px", fontWeight: "600", marginBottom: "8px", display: "block" };
const inputStyle = { width: "100%", padding: "15px", background: "#272727", border: "1px solid #333", borderRadius: "14px", color: "#fff", marginBottom: "25px", outline: "none", boxSizing: "border-box" };
const uploadBox = { flex: 1, minWidth: "240px", background: "#222", border: "1px dashed #444", borderRadius: "18px", padding: "20px", color: "#fff", boxSizing: "border-box" };
const fileSelectedStyle = { marginTop: "15px", padding: "12px", borderRadius: "12px", background: "#2b2b2b", color: "#ddd", fontSize: "14px", wordBreak: "break-word" };

export default UploadVideo;

