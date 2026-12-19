// import {
//   useEffect,
//   useState,
// } from "react";

// import {
//   useParams,
//   Link,
// } from "react-router-dom";

// import Navbar
//   from "../../components/Navbar/Navbar";

// import Sidebar
//   from "../../components/Sidebar/Sidebar";

// import {
//   searchVideos,
// } from "../../services/api";

// function Search() {
//   const {
//     query,
//   } = useParams();

//   const [
//     videos,
//     setVideos,
//   ] = useState([]);

//   useEffect(() => {
//     fetchVideos();
//   }, [query]);

//   const fetchVideos =
//     async () => {
//       try {
//         const res =
//           await searchVideos(
//             query
//           );

//         setVideos(
//           res.data
//         );
//       } catch (
//         error
//       ) {
//         console.log(
//           error
//         );
//       }
//     };

//   return (
//     <>
//       <Navbar />

//       <div
//         style={{
//           display:
//             "flex",
//           background:
//             "#f9f9f9",
//           minHeight:
//             "100vh",
//         }}
//       >
//         <Sidebar />

//         <div
//           style={{
//             flex: 1,
//             padding:
//               "30px",
//           }}
//         >
//           <h2
//             style={{
//               marginBottom:
//                 "25px",
//             }}
//           >
//             Search Results
//             for:{" "}
//             <span
//               style={{
//                 color:
//                   "red",
//               }}
//             >
//               {query}
//             </span>
//           </h2>

//           {videos.length ===
//           0 ? (
//             <h3>
//               No videos found
//             </h3>
//           ) : (
//             videos.map(
//               (
//                 video
//               ) => (
//                 <Link
//                   key={
//                     video._id
//                   }
//                   to={`/video/${video._id}`}
//                   style={{
//                     textDecoration:
//                       "none",
//                     color:
//                       "black",
//                   }}
//                 >
//                   <div
//                     style={{
//                       display:
//                         "flex",
//                       gap: "20px",
//                       background:
//                         "#fff",
//                       marginBottom:
//                         "20px",
//                       borderRadius:
//                         "15px",
//                       overflow:
//                         "hidden",
//                       boxShadow:
//                         "0 2px 10px rgba(0,0,0,0.08)",
//                       transition:
//                         "0.3s",
//                     }}
//                   >
//                     {/* Thumbnail */}
//                     <div
//                       style={{
//                         width:
//                           "360px",
//                         minWidth:
//                           "360px",
//                         height:
//                           "200px",
//                       }}
//                     >
//                       {video.thumbnail ? (
//                         <img
//                           src={
//                             video.thumbnail
//                           }
//                           alt="thumbnail"
//                           style={{
//                             width:
//                               "100%",
//                             height:
//                               "100%",
//                             objectFit:
//                               "cover",
//                           }}
//                         />
//                       ) : (
//                         <video
//                           width="100%"
//                           height="100%"
//                           muted
//                           style={{
//                             objectFit:
//                               "cover",
//                           }}
//                         >
//                           <source
//                             src={
//                               video.videoUrl
//                             }
//                             type="video/mp4"
//                           />
//                         </video>
//                       )}
//                     </div>

//                     {/* Details */}
//                     <div
//                       style={{
//                         padding:
//                           "20px",
//                         flex: 1,
//                       }}
//                     >
//                       <h2
//                         style={{
//                           margin:
//                             "0 0 12px",
//                         }}
//                       >
//                         {
//                           video.title
//                         }
//                       </h2>

//                       <p
//                         style={{
//                           color:
//                             "gray",
//                           margin:
//                             "8px 0",
//                         }}
//                       >
//                         👁️{" "}
//                         {
//                           video.views
//                         }{" "}
//                         views •{" "}
//                         {new Date(
//                           video.createdAt
//                         ).toLocaleDateString()}
//                       </p>

//                       <p
//                         style={{
//                           color:
//                             "#606060",
//                           fontWeight:
//                             "500",
//                         }}
//                       >
//                         {
//                           video
//                             .userId
//                             ?.username ||
//                           "Unknown Channel"
//                         }
//                       </p>

//                       <p
//                         style={{
//                           color:
//                             "#444",
//                           marginTop:
//                             "15px",
//                           lineHeight:
//                             "1.6",
//                         }}
//                       >
//                         {
//                           video.description
//                         }
//                       </p>
//                     </div>
//                   </div>
//                 </Link>
//               )
//             )
//           )}
import { useEffect, useState } from "react";

import { useParams, Link } from "react-router-dom";
import { FaCheckCircle, FaSearch, FaUserPlus } from "react-icons/fa";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import {
  searchVideos,
  searchChannels,
  subscribeChannel,
  getMediaUrl,
  isVideoUrl,
} from "../../services/api";
import { formatViews, timeAgo } from "../../utils/format";

const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

function Search() {
  const { query } = useParams();
  const decodedQuery = decodeURIComponent(query || "");
  const [videos, setVideos] = useState([]);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(decodedQuery));
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());

  useEffect(() => {
    let isMounted = true;

    if (!decodedQuery) {
      return () => {
        isMounted = false;
      };
    }

    async function fetchResults() {
      try {
        setLoading(true);
        const [videosRes, channelsRes] = await Promise.all([
          searchVideos(decodedQuery).catch(() => ({ data: [] })),
          searchChannels(decodedQuery).catch(() => ({ data: [] })),
        ]);
        if (isMounted) {
          setVideos(videosRes.data || []);
          setChannels(channelsRes.data || []);
        }
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchResults();

    return () => {
      isMounted = false;
    };
  }, [decodedQuery]);

  const handleSubscribe = async (e, channelId) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login to subscribe");
      return;
    }

    try {
      const res = await subscribeChannel(channelId);
      const isSubscribed = Boolean(res.data?.subscribed);

      if (res.data?.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
        setCurrentUser(res.data.user);
      }

      const myId = String(currentUser?._id || currentUser?.id || "");
      setChannels((prev) =>
        prev.map((ch) => {
          if (ch._id !== channelId) return ch;
          const subs = (ch.subscribers || []).map(String);
          const nextSubs = isSubscribed
            ? subs.includes(myId)
              ? subs
              : [...subs, myId]
            : subs.filter((id) => id !== myId);
          return { ...ch, subscribers: nextSubs };
        })
      );

      toast.success(isSubscribed ? "Subscribed!" : "Unsubscribed");
    } catch (error) {
      toast.error(error.response?.data?.message || "Subscription failed");
    }
  };

  return (
    <>
      <Navbar />

      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main">
          <div className="yt-page-header">
            <div className="yt-page-title-group">
              <div className="yt-page-icon">
                <FaSearch />
              </div>
              <div>
                <h1 className="yt-page-title">
                  Results for <span style={{ color: "#ff3b5c" }}>&ldquo;{decodedQuery}&rdquo;</span>
                </h1>
                <p className="yt-page-subtitle">
                  {channels.length} channels • {videos.length} videos
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : channels.length === 0 && videos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaSearch />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No channels or videos found
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Try searching for another channel @handle, name, or video title.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
              {/* Matching Channels Section */}
              {channels.length > 0 && (
                <section>
                  <h3 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 600, color: "#d4d4d4" }}>
                    Channels
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {channels.map((channel) => {
                      const myId = String(currentUser?._id || currentUser?.id || "");
                      const isOwnChannel = myId && String(channel._id) === myId;
                      const isSubscribed =
                        (currentUser?.subscribedChannels || []).some(
                          (id) => String(id) === String(channel._id)
                        ) ||
                        (channel.subscribers || []).some(
                          (id) => String(id) === myId
                        );

                      return (
                        <Link
                          key={channel._id}
                          to={`/channel/${channel._id}`}
                          className="yt-search-channel-card"
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                            <img
                              src={
                                channel.profilePic
                                  ? getMediaUrl(channel.profilePic)
                                  : DEFAULT_PROFILE
                              }
                              alt={channel.username}
                              onError={(e) => {
                                e.currentTarget.src = DEFAULT_PROFILE;
                              }}
                              className="yt-search-channel-avatar"
                            />
                            <div>
                              <h4 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "#f1f1f1" }}>
                                {channel.fullName || channel.username}
                              </h4>
                              <p style={{ margin: "3px 0", color: "#aaaaaa", fontSize: "13px", fontWeight: 500 }}>
                                @{channel.username} • {channel.subscribers?.length || 0} subscribers
                              </p>
                            </div>
                          </div>

                          {isOwnChannel ? (
                            <span className="yt-count-badge">Your Channel</span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => handleSubscribe(e, channel._id)}
                              className={`yt-search-sub-btn ${isSubscribed ? "subscribed" : ""}`}
                            >
                              {isSubscribed ? (
                                <>
                                  <FaCheckCircle size={13} /> Subscribed
                                </>
                              ) : (
                                <>
                                  <FaUserPlus size={13} /> Subscribe
                                </>
                              )}
                            </button>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Matching Videos Section */}
              {videos.length > 0 && (
                <section>
                  {channels.length > 0 && (
                    <h3 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 600, color: "#d4d4d4" }}>
                      Videos
                    </h3>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {videos.map((video) => {
                      const rawThumb = video.thumbnail?.trim() || video.videoUrl?.trim() || "";
                      const thumbUrl = getMediaUrl(rawThumb);

                      return (
                        <Link
                          key={video._id}
                          to={`/video/${video._id}`}
                          className="yt-search-video-row"
                        >
                          <div className="yt-search-thumb-wrap">
                            {!thumbUrl ? (
                              <img
                                src="https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800"
                                alt={video.title}
                                className="yt-search-thumb"
                              />
                            ) : isVideoUrl(rawThumb) ? (
                              <video
                                src={thumbUrl}
                                muted
                                preload="metadata"
                                playsInline
                                className="yt-search-thumb"
                              />
                            ) : (
                              <img
                                src={thumbUrl}
                                alt={video.title}
                                onError={(e) => {
                                  e.currentTarget.src =
                                    "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800";
                                }}
                                className="yt-search-thumb"
                              />
                            )}
                          </div>

                          <div className="yt-search-video-info">
                            <h2 className="yt-search-video-title truncate-2">{video.title}</h2>
                            <p className="yt-search-video-meta">
                              {formatViews(video.views)} views • {timeAgo(video.createdAt)}
                            </p>
                            <div className="yt-search-video-author">
                              <img
                                src={
                                  video.userId?.profilePic
                                    ? getMediaUrl(video.userId.profilePic)
                                    : DEFAULT_PROFILE
                                }
                                alt={video.userId?.username || "channel"}
                                onError={(e) => {
                                  e.currentTarget.src = DEFAULT_PROFILE;
                                }}
                                className="yt-search-mini-avatar"
                              />
                              <span>{video.userId?.fullName || video.userId?.username || "Unknown Channel"}</span>
                            </div>
                            {video.description && (
                              <p className="yt-search-video-desc truncate-2">
                                {video.description}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      <style>{`
        .yt-search-channel-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 20px;
          background: #181818;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.07);
          flex-wrap: wrap;
          transition: background 0.18s ease;
        }

        .yt-search-channel-card:hover {
          background: #222222;
        }

        .yt-search-channel-avatar {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid rgba(255, 255, 255, 0.14);
        }

        .yt-search-sub-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: #f1f1f1;
          color: #0f0f0f;
          padding: 9px 20px;
          border-radius: 999px;
          font-weight: 600;
          font-size: 13.5px;
        }

        .yt-search-sub-btn:hover {
          background: #d9d9d9;
        }

        .yt-search-sub-btn.subscribed {
          background: #272727;
          color: #f1f1f1;
        }

        .yt-search-video-row {
          display: flex;
          gap: 18px;
          padding: 10px;
          border-radius: 14px;
          transition: background 0.18s ease;
        }

        .yt-search-video-row:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .yt-search-thumb-wrap {
          width: 340px;
          aspect-ratio: 16 / 9;
          border-radius: 12px;
          overflow: hidden;
          background: #181818;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .yt-search-thumb {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .yt-search-video-info {
          flex: 1;
          min-width: 0;
          padding: 4px 0;
        }

        .yt-search-video-title {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
          color: #f1f1f1;
          line-height: 1.35;
        }

        .yt-search-video-meta {
          margin: 6px 0 10px;
          color: #aaaaaa;
          font-size: 13px;
        }

        .yt-search-video-author {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #cccccc;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 10px;
        }

        .yt-search-mini-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          object-fit: cover;
        }

        .yt-search-video-desc {
          margin: 0;
          color: #9a9a9a;
          font-size: 13px;
          line-height: 1.5;
        }

        @media (max-width: 768px) {
          .yt-search-video-row {
            flex-direction: column;
            padding: 0;
            gap: 10px;
          }

          .yt-search-thumb-wrap {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}

export default Search;
