import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import { getLikedVideos } from "../../services/api";


function LikedVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchLiked() {
      try {
        setLoading(true);
        const res = await getLikedVideos();
        if (isMounted) {
          setVideos(res.data || []);
        }
      } catch (error) {
        console.error("Error fetching liked videos:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchLiked();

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
          background: "#0f0f0f",
          minHeight: "100vh",
          color: "#fff",
        }}
      >
        <Sidebar />

        <div
          style={{
            flex: 1,
            // Fixed the responsiveness bug: use a fixed margin
            // If you want this to change on mobile, use a CSS file with @media queries
            marginLeft: "240px", 
            padding: "95px 30px",
          }}
        >
          <h1 style={{ fontSize: "32px", marginBottom: "10px" }}>
            ❤️ Liked Videos
          </h1>

          {loading ? (
            <div style={{ marginTop: "40px", color: "#aaa" }}>
              <h2>Loading your liked videos...</h2>
            </div>
          ) : videos.length === 0 ? (
            <p style={{ color: "#aaa", marginTop: "20px" }}>
              No liked videos yet. Start liking some videos!
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "25px",
                marginTop: "30px",
              }}
            >
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default LikedVideos;
