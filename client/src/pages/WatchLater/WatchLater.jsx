import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBookmark } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import { getWatchLater } from "../../services/api";

function WatchLater() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchVideos() {
      try {
        setLoading(true);
        const res = await getWatchLater();
        if (isMounted) {
          setVideos(res.data || []);
        }
      } catch (error) {
        console.error("Error fetching watch later videos:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchVideos();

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
                <FaBookmark />
              </div>
              <div>
                <h1 className="yt-page-title">Watch Later</h1>
                <p className="yt-page-subtitle">Videos you bookmarked to watch anytime</p>
              </div>
            </div>
            {!loading && <span className="yt-count-badge">{videos.length} saved</span>}
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : videos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaBookmark />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No videos saved yet
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Open any video and click Save to add it to Watch Later.
              </p>
              <Link to="/" className="yt-btn-primary" style={{ marginTop: "6px" }}>
                Discover Videos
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

export default WatchLater;
