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
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import {
  searchVideos,
  searchChannels,
  subscribeChannel,
  getMediaUrl,
  isVideoUrl,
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

      <div
        style={{
          display: "flex",
          background: "#0f0f0f", // Changed to Dark Mode
          minHeight: "100vh",
          color: "#fff",
        }}
      >
        <Sidebar />

        <div
          style={{
            flex: 1,
            marginLeft: "240px", // Consistency with other pages
            padding: "95px 30px",
          }}
        >
          <h2 style={{ marginBottom: "25px", fontSize: "28px" }}>
            Search Results for:{" "}
            <span style={{ color: "#ff0000" }}>{decodedQuery}</span>
          </h2>

          {loading ? (
            <div style={{ color: "#aaa", marginTop: "20px" }}>
              <h2>Searching...</h2>
            </div>
          ) : channels.length === 0 && videos.length === 0 ? (
            <div style={{ textAlign: "center", marginTop: "50px", color: "#aaa" }}>
              <h3>No channels or videos found 😕</h3>
              <p>Try searching for another channel ID, name, or video title!</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
              {/* Matching Channels Section */}
              {channels.length > 0 && (
                <section>
                  <h3 style={{ margin: "0 0 14px", fontSize: "18px", color: "#ccc" }}>
                    Channels
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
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
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "18px",
                              padding: "18px 22px",
                              background: "#181818",
                              borderRadius: "16px",
                              border: "1px solid #272727",
                              flexWrap: "wrap",
                            }}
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
                                  e.target.src = DEFAULT_PROFILE;
                                }}
                                style={{
                                  width: "68px",
                                  height: "68px",
                                  borderRadius: "50%",
                                  objectFit: "cover",
                                  border: "2px solid #333",
                                }}
                              />
                              <div>
                                <h4 style={{ margin: 0, fontSize: "19px", color: "#fff" }}>
                                  {channel.fullName || channel.username}
                                </h4>
                                <p style={{ margin: "4px 0", color: "#ff4d4d", fontSize: "14px", fontWeight: "600" }}>
                                  @{channel.username}
                                </p>
                                <p style={{ margin: 0, color: "#aaa", fontSize: "13px" }}>
                                  {channel.subscribers?.length || 0} subscribers
                                </p>
                              </div>
                            </div>

                            {isOwnChannel ? (
                              <span
                                style={{
                                  padding: "9px 18px",
                                  borderRadius: "999px",
                                  background: "#272727",
                                  color: "#aaa",
                                  fontSize: "13px",
                                  fontWeight: "600",
                                }}
                              >
                                Your Channel
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => handleSubscribe(e, channel._id)}
                                style={{
                                  border: "none",
                                  background: isSubscribed ? "#272727" : "#ff0000",
                                  color: "#fff",
                                  padding: "10px 22px",
                                  borderRadius: "999px",
                                  cursor: "pointer",
                                  fontWeight: "600",
                                  fontSize: "14px",
                                }}
                              >
                                {isSubscribed ? "✓ Subscribed" : "Subscribe"}
                              </button>
                            )}
                          </div>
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
                    <h3 style={{ margin: "0 0 14px", fontSize: "18px", color: "#ccc" }}>
                      Videos
                    </h3>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {videos.map((video) => (
                <Link
                  key={video._id}
                  to={`/video/${video._id}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "20px",
                      background: "#181818", // Dark card background
                      borderRadius: "15px",
                      overflow: "hidden",
                      boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
                      transition: "0.3s",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#252525")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "#181818")}
                  >
                    {/* Thumbnail Section */}
                    <div style={{ width: "360px", minWidth: "360px", height: "200px", background: "#111" }}>
                      {(() => {
                        const rawThumb = video.thumbnail?.trim() || video.videoUrl?.trim() || "";
                        const thumbUrl = getMediaUrl(rawThumb);
                        if (!thumbUrl) {
                          return (
                            <img
                              src="https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800"
                              alt="placeholder"
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          );
                        }
                        if (isVideoUrl(rawThumb)) {
                          return (
                            <video
                              src={thumbUrl}
                              muted
                              preload="metadata"
                              playsInline
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          );
                        }
                        return (
                          <img
                            src={thumbUrl}
                            alt={video.title}
                            onError={(e) => {
                              e.target.src = "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800";
                            }}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        );
                      })()}
                    </div>

                    {/* Details Section */}
                    <div style={{ padding: "20px", flex: 1 }}>
                      <h2 style={{ margin: "0 0 12px", fontSize: "22px" }}>
                        {video.title}
                      </h2>

                      <p style={{ color: "#aaa", margin: "8px 0", fontSize: "14px" }}>
                        👁️ {video.views} views • {new Date(video.createdAt).toLocaleDateString()}
                      </p>

                      <p style={{ color: "#fff", fontWeight: "600", fontSize: "14px", marginBottom: "10px" }}>
                        {video.userId?.username || "Unknown Channel"}
                      </p>

                      <p style={{ color: "#888", marginTop: "15px", lineHeight: "1.6", fontSize: "15px" }}>
                        {video.description?.length > 150 
                          ? `${video.description.substring(0, 150)}...` 
                          : video.description}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Search;
