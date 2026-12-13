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
export const addComment =
  (
    videoId,
    text
  ) =>
    API.post(
      `/comment/${videoId}`,
      { text }
    );

export const getComments =
  (videoId) =>
    API.get(
      `/comment/${videoId}`
    );

export const deleteComment =
  (commentId) =>
    API.delete(
      `/comment/${commentId}`
    );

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