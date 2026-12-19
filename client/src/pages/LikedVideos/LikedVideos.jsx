import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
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
        if (isMounted) setLoading(false);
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
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main">
          <div className="yt-page-header">
            <div className="yt-page-title-group">
              <div className="yt-page-icon">
                <FaHeart />
              </div>
              <div>
                <h1 className="yt-page-title">Liked Videos</h1>
                <p className="yt-page-subtitle">Videos and Shorts you&apos;ve liked</p>
              </div>
            </div>
            {!loading && <span className="yt-count-badge">{videos.length} liked</span>}
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : videos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaHeart />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No liked videos yet
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Like any video or Short and it will appear right here.
              </p>
              <Link to="/" className="yt-btn-primary" style={{ marginTop: "6px" }}>
                Explore Feed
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

export default LikedVideos;
