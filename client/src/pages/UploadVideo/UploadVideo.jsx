import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCheckCircle,
  FaCloudUploadAlt,
  FaFilm,
  FaImage,
  FaPlay,
} from "react-icons/fa";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import axios from "axios";
import {
  getUploadSignature,
  registerUploadedVideo,
  uploadVideo,
} from "../../services/api";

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
    "All",
    "Music",
    "Gaming",
    "News",
    "Movies",
    "Coding",
    "React",
    "JavaScript",
    "Technology",
    "Sports",
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login to upload content");
      navigate("/login");
    }
  }, [navigate]);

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

      let uploadedViaDirect = false;
      try {
        const sigRes = await getUploadSignature("videos");
        if (sigRes.data?.available) {
          const { cloudName, apiKey, timestamp, signature, folder } = sigRes.data;
          const cloudForm = new FormData();
          cloudForm.append("file", video);
          cloudForm.append("api_key", apiKey);
          cloudForm.append("timestamp", timestamp);
          cloudForm.append("signature", signature);
          cloudForm.append("folder", folder);

          const videoRes = await axios.post(
            `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
            cloudForm,
            {
              onUploadProgress: (progressEvent) => {
                if (progressEvent.total) {
                  const maxShare = thumbnail ? 85 : 95;
                  const percent = Math.round(
                    (progressEvent.loaded * maxShare) / progressEvent.total
                  );
                  setUploadProgress(percent);
                }
              },
            }
          );

          let thumbUrl = videoRes.data.secure_url;
          if (thumbnail) {
            const thumbSigRes = await getUploadSignature("thumbnails");
            if (thumbSigRes.data?.available) {
              const tSig = thumbSigRes.data;
              const thumbForm = new FormData();
              thumbForm.append("file", thumbnail);
              thumbForm.append("api_key", tSig.apiKey);
              thumbForm.append("timestamp", tSig.timestamp);
              thumbForm.append("signature", tSig.signature);
              thumbForm.append("folder", tSig.folder);

              const thumbRes = await axios.post(
                `https://api.cloudinary.com/v1_1/${tSig.cloudName}/image/upload`,
                thumbForm
              );
              thumbUrl = thumbRes.data.secure_url;
            }
          }

          setUploadProgress(98);
          await registerUploadedVideo({
            title: title.trim(),
            description: description.trim(),
            videoUrl: videoRes.data.secure_url,
            thumbnail: thumbUrl,
            type,
            category,
          });
          setUploadProgress(100);
          uploadedViaDirect = true;
        }
      } catch (directErr) {
        console.warn("Direct Cloudinary upload skipped, falling back to server upload:", directErr.message);
      }

      if (!uploadedViaDirect) {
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
      }

      toast.success(
        type === "short"
          ? "Short uploaded successfully!"
          : "Video uploaded successfully!"
      );
      navigate(type === "short" ? "/shorts" : "/");
    } catch (error) {
      console.error("Upload Error:", error);
      const serverMsg =
        error.response?.data?.message ||
        error.message ||
        "Upload failed. Please try again.";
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
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main yt-upload-main">
          <div className="yt-upload-card">
            <div className="yt-upload-head">
              <div className="yt-page-icon">
                <FaCloudUploadAlt size={20} />
              </div>
              <div>
                <h1 className="yt-page-title">Upload Content</h1>
                <p className="yt-page-subtitle">
                  Publish a regular 16:9 video or a vertical Short to your channel
                </p>
              </div>
            </div>

            <form onSubmit={handleUpload} className="yt-upload-form">
              {/* Type Switcher */}
              <div>
                <label className="yt-field-label">Content Type</label>
                <div className="yt-type-toggle">
                  <button
                    type="button"
                    onClick={() => setType("video")}
                    className={`yt-type-btn ${type === "video" ? "active" : ""}`}
                  >
                    <FaFilm size={14} /> Video (16:9)
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("short")}
                    className={`yt-type-btn ${type === "short" ? "active" : ""}`}
                  >
                    <FaPlay size={12} /> Short (Vertical)
                  </button>
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="yt-field-label">Category</label>
                <div className="yt-cat-pills">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`yt-cat-pill ${category === cat ? "active" : ""}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="yt-field-label">Title</label>
                <input
                  type="text"
                  placeholder="Give your video a catchy title..."
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="yt-field-input"
                />
              </div>

              {/* Description */}
              <div>
                <label className="yt-field-label">Description</label>
                <textarea
                  rows="4"
                  placeholder="Tell viewers what your video is about..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="yt-field-input"
                  style={{ resize: "vertical" }}
                />
              </div>

              {/* Dropzones */}
              <div className="yt-dropzone-grid">
                <label className="yt-dropzone">
                  <input
                    hidden
                    type="file"
                    accept="video/*"
                    required
                    onChange={(e) => setVideo(e.target.files[0])}
                  />
                  <div className="yt-dropzone-icon">
                    <FaCloudUploadAlt size={26} />
                  </div>
                  <div className="yt-dropzone-title">
                    {video ? "Change Video File" : "Select Video File"}
                  </div>
                  <div className="yt-dropzone-hint">MP4, WebM, MOV up to 1GB</div>
                  {video && (
                    <div className="yt-file-badge">
                      <FaCheckCircle color="#22c55e" />
                      <span>{video.name}</span>
                    </div>
                  )}
                </label>

                {type === "video" && (
                  <label className="yt-dropzone">
                    <input
                      hidden
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setThumbnail(file);
                          setThumbnailPreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                    {thumbnailPreview ? (
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="yt-thumb-preview"
                      />
                    ) : (
                      <>
                        <div className="yt-dropzone-icon">
                          <FaImage size={24} />
                        </div>
                        <div className="yt-dropzone-title">Upload Thumbnail</div>
                        <div className="yt-dropzone-hint">Optional 16:9 JPG or PNG</div>
                      </>
                    )}
                  </label>
                )}
              </div>

              {loading && (
                <div className="yt-progress-box">
                  <div className="yt-progress-labels">
                    <span>
                      {uploadProgress < 100
                        ? "Uploading to cloud..."
                        : "Processing & saving..."}
                    </span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="yt-progress-track">
                    <div
                      className="yt-progress-fill"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="yt-btn-accent yt-upload-submit"
              >
                {loading
                  ? uploadProgress < 100
                    ? `Uploading... ${uploadProgress}%`
                    : "Finalizing..."
                  : `Publish ${type === "short" ? "Short" : "Video"}`}
              </button>
            </form>
          </div>
        </main>
      </div>

      <style>{`
        .yt-upload-main {
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }

        .yt-upload-card {
          width: 100%;
          max-width: 820px;
          background: #181818;
          border-radius: 20px;
          padding: 32px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
        }

        .yt-upload-head {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 28px;
          padding-bottom: 20px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .yt-upload-form {
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .yt-field-label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: #d4d4d4;
          margin-bottom: 8px;
        }

        .yt-field-input {
          width: 100%;
          padding: 12px 14px;
          background: #121212;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 12px;
          color: #f1f1f1;
          font-size: 14px;
          transition: border-color 0.18s ease;
        }

        .yt-field-input:focus {
          border-color: #3ea6ff;
        }

        .yt-field-input::placeholder {
          color: #6f6f6f;
        }

        .yt-type-toggle {
          display: inline-grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          background: #121212;
          padding: 5px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .yt-type-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 9px 18px;
          border-radius: 9px;
          background: transparent;
          color: #aaaaaa;
          font-size: 13.5px;
          font-weight: 600;
        }

        .yt-type-btn.active {
          background: #272727;
          color: #f1f1f1;
        }

        .yt-cat-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .yt-cat-pill {
          padding: 6px 13px;
          border-radius: 8px;
          background: #222222;
          color: #cccccc;
          font-size: 13px;
          font-weight: 500;
        }

        .yt-cat-pill:hover {
          background: #2e2e2e;
        }

        .yt-cat-pill.active {
          background: #f1f1f1;
          color: #0f0f0f;
          font-weight: 600;
        }

        .yt-dropzone-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
        }

        .yt-dropzone {
          border: 1.5px dashed rgba(255, 255, 255, 0.18);
          border-radius: 16px;
          background: #141414;
          padding: 24px 16px;
          min-height: 170px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 8px;
          cursor: pointer;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .yt-dropzone:hover {
          border-color: #ff3b5c;
          background: rgba(255, 0, 51, 0.04);
        }

        .yt-dropzone-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #222222;
          color: #f1f1f1;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .yt-dropzone-title {
          font-size: 14px;
          font-weight: 600;
          color: #f1f1f1;
        }

        .yt-dropzone-hint {
          font-size: 12px;
          color: #888888;
        }

        .yt-file-badge {
          margin-top: 6px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(34, 197, 94, 0.12);
          border: 1px solid rgba(34, 197, 94, 0.3);
          color: #d1fae5;
          font-size: 12px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          max-width: 100%;
          word-break: break-all;
        }

        .yt-thumb-preview {
          width: 100%;
          aspect-ratio: 16 / 9;
          object-fit: cover;
          border-radius: 10px;
        }

        .yt-progress-box {
          padding: 14px 16px;
          border-radius: 12px;
          background: #121212;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .yt-progress-labels {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          color: #d4d4d4;
          margin-bottom: 8px;
        }

        .yt-progress-track {
          width: 100%;
          height: 8px;
          background: #272727;
          border-radius: 999px;
          overflow: hidden;
        }

        .yt-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #ff0033, #ff4d6d);
          transition: width 0.2s ease;
        }

        .yt-upload-submit {
          width: 100%;
          padding: 14px 20px;
          font-size: 15px;
          border-radius: 12px;
        }

        @media (max-width: 640px) {
          .yt-upload-card {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}

export default UploadVideo;
