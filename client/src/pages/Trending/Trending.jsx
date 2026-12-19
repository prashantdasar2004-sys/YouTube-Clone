import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaFire } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import { getVideos } from "../../services/api";

function Trending() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchTrending() {
      try {
        setLoading(true);
        const res = await getVideos();

        if (isMounted) {
          const sorted = (res.data || [])
            .filter((video) => video.type !== "short")
            .sort((a, b) => (b.views || 0) - (a.views || 0));

          setVideos(sorted);
        }
      } catch (error) {
        console.error("Error fetching trending videos:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchTrending();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main">
          <div className="yt-page-header">
            <div className="yt-page-title-group">
              <div className="yt-page-icon">
                <FaFire />
              </div>
              <div>
                <h1 className="yt-page-title">Trending</h1>
                <p className="yt-page-subtitle">Most watched videos across the platform</p>
              </div>
            </div>
            {!loading && <span className="yt-count-badge">{videos.length} videos</span>}
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : videos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaFire />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No trending videos yet
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Upload videos and start watching to build trending rankings.
              </p>
              <Link to="/" className="yt-btn-primary" style={{ marginTop: "6px" }}>
                Explore Home
              </Link>
            </div>
          ) : (
            <div className="yt-grid">
              {videos.map((video) => (
                <VideoCard key={video._id} video={video} />
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default Trending;
