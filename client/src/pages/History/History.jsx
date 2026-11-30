//                           "0.3s",
//                       }}
//                     >
//                       {/* Thumbnail */}
//                       {item
//                         .videoId
//                         ?.thumbnail ? (
//                         <img
//                           src={
//                             item
//                               .videoId
//                               ?.thumbnail
//                           }
//                           alt="thumbnail"
//                           style={{
//                             width:
//                               "100%",
//                             height:
//                               "220px",
//                             objectFit:
//                               "cover",
//                           }}
//                         />
//                       ) : (
//                         <video
//                           muted
//                           style={{
//                             width:
//                               "100%",
//                             height:
//                               "220px",
//                             objectFit:
//                               "cover",
//                           }}
//                         >
//                           <source
//                             src={
//                               item
//                                 .videoId
//                                 ?.videoUrl
//                             }
//                             type="video/mp4"
//                           />
//                         </video>
//                       )}

//                       {/* Details */}
//                       <div
//                         style={{
//                           padding:
//                             "15px",
//                         }}
//                       >
//                         <h3
//                           style={{
//                             margin:
//                               "0 0 10px",
//                           }}
//                         >
//                           {
//                             item
//                               .videoId
//                               ?.title
//                           }
//                         </h3>

//                         <p
//                           style={{
//                             color:
//                               "#606060",
//                             margin:
//                               "6px 0",
//                           }}
//                         >
//                           👁️{" "}
//                           {
//                             item
//                               .videoId
//                               ?.views
//                           }{" "}
//                           views
//                         </p>

//                         <p
//                           style={{
//                             color:
//                               "gray",
//                             fontSize:
//                               "14px",
//                           }}
//                         >
//                           Watched
//                           recently
//                         </p>
//                       </div>
//                     </div>
//                   </Link>
//                 )
//               )}
//             </div>
//           )}
//         </div>
//       </div>
//     </>
//   );
// }

// export default
// History;


import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import { getHistory } from "../../services/api";

function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchHistory() {
      try {
        setLoading(true);
        const res = await getHistory();
        if (isMounted) {
          setHistory(res.data || []);
        }
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <Navbar />

      <div
        style={{
          display: "flex",
          background: "#0f0f0f", // Changed to Dark Mode to match Channel page
          minHeight: "100vh",
          color: "#fff",
        }}
      >
        <Sidebar />

        <div
          style={{
            flex: 1,
            // Recommended: Use a CSS class instead of window.innerWidth
            marginLeft: "240px", 
            padding: "95px 30px", // Increased top padding to clear Navbar
          }}
        >
          <h1 style={{ marginBottom: "25px", fontSize: "32px" }}>
            Watch History
          </h1>

          {loading ? (
            <h2 style={{ color: "#fff" }}>Loading...</h2>
          ) : history.length === 0 ? (
            <div style={{ textAlign: "center", marginTop: "100px" }}>
              <h2 style={{ color: "#fff" }}>No watch history yet 😕</h2>
              <p style={{ color: "#aaa" }}>Watch videos and they will appear here.</p>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "25px",
              }}
            >
              {history.map((item) => {
                // Safety check: skip rendering if there is no videoId
                if (!item.videoId) return null;

                return (
                  <VideoCard key={item._id || item.videoId._id} video={item.videoId} />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default History;
