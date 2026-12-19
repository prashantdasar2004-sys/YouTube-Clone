import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (
        typeof window !== "undefined" &&
        !["/login", "/signup"].includes(window.location.pathname)
      ) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Helper to format media URLs (local static uploads vs cloud URLs)
export const getMediaUrl = (url) => {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  const backendBase = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
  return `${backendBase}${url.startsWith("/") ? "" : "/"}${url}`;
};

export const isVideoUrl = (url) =>
  /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test((url || "").trim());

export const getCloudinaryVideoUrl = (url, quality = "auto") => {
  if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/video/upload/")) {
    return url;
  }
  const transformMap = {
    auto: "q_auto,f_auto",
    "720p": "c_limit,h_720,q_auto",
    "480p": "c_limit,h_480,q_auto",
    "360p": "c_limit,h_360,q_auto",
  };
  const transform = transformMap[quality] || transformMap.auto;
  return url.replace("/video/upload/", `/video/upload/${transform}/`);
};

// Auth APIs
export const loginUser = (data) => API.post("/auth/login", data);
export const signupUser = (data) => API.post("/auth/signup", data);
export const sendOtp = (data) => API.post("/auth/send-otp", data);
export const verifyOtp = (data) => API.post("/auth/verify-otp", data);
export const oauthLoginUser = (data) => API.post("/auth/oauth", data);


// Video APIs
export const getVideos = (params) => API.get("/video", { params });

export const getVideo =
  (id) =>
    API.get(
      `/video/${id}`
    );

export const uploadVideo =
  (formData, onUploadProgress) =>
    API.post(
      "/video/upload",
      formData,
      {
        headers: {
          "Content-Type":
            "multipart/form-data",
        },
        timeout: 900000,
        onUploadProgress,
      }
    );

export const getUploadSignature = (folder = "videos") =>
  API.get("/video/upload-signature", { params: { folder } });

export const registerUploadedVideo = (data) =>
  API.post("/video/register", data);

export const updateVideo = (id, data) =>
  API.put(`/video/${id}`, data);

export const likeVideo =
  (id) =>
    API.put(
      `/video/like/${id}`
    );

export const deleteVideo =
  (id) =>
    API.delete(
      `/video/${id}`
    );

// Comment APIs
export const addComment = (videoId, text, parentId = null) =>
  API.post(`/comment/${videoId}`, parentId ? { text, parentId } : { text });

export const getComments = (videoId) =>
  API.get(`/comment/${videoId}`);

export const likeComment = (commentId) =>
  API.put(`/comment/like/${commentId}`);

export const deleteComment = (commentId) =>
  API.delete(`/comment/${commentId}`);

export const searchVideos =
  (query) =>
    API.get(
      `/video/search?q=${encodeURIComponent(query)}`
    );

export const searchChannels =
  (query) =>
    API.get(
      `/user/search?q=${encodeURIComponent(query)}`
    );

export const getMyVideos =
  () =>
    API.get(
      "/video/my-videos"
    );

export const subscribeChannel =
  (id) =>
    API.put(
      `/user/subscribe/${id}`
    );

export const addToHistory =
  (id) =>
    API.post(
      `/history/${id}`
    );

export const getHistory =
  () =>
    API.get(
      "/history"
    );

export const removeFromHistory = (id) =>
  API.delete(`/history/${id}`);

export const clearHistory = () =>
  API.delete("/history");

// Notification APIs
export const getNotifications = () => API.get("/notifications");
export const markNotificationRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.put("/notifications/read-all");
export const deleteNotification = (id) => API.delete(`/notifications/${id}`);

// Playlist APIs
export const createPlaylist = (data) => API.post("/playlist", data);
export const getMyPlaylists = () => API.get("/playlist/my");
export const getPlaylistById = (id) => API.get(`/playlist/${id}`);
export const togglePlaylistVideo = (playlistId, videoId) =>
  API.put(`/playlist/${playlistId}/video/${videoId}`);
export const deletePlaylist = (id) => API.delete(`/playlist/${id}`);

export const getRelatedVideos =
  (id) =>
    API.get(
      `/video/related/${id}`
    );

export const updateProfile =
  (formData) =>
    API.put(
      "/user/update-profile",
      formData
    );

export const getChannel =
  (id) =>
    API.get(
      `/user/channel/${id}`
    );

export const getLikedVideos =
  () =>
    API.get(
      "/video/liked"
    );

export const toggleWatchLater =
  (id) =>
    API.put(
      `/video/watch-later/${id}`
    );

export const getWatchLater =
  () =>
    API.get(
      "/video/watch-later"
    );

export default API;