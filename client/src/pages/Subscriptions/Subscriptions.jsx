import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaVideo } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import API from "../../services/api";

function Subscriptions() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchSubscriptions() {
      try {
        setLoading(true);
        const res = await API.get("/user/subscriptions");
        if (isMounted) {
          setVideos(res.data || []);
        }
      } catch (error) {
        console.error("Error fetching subscriptions:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchSubscriptions();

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
                <FaVideo />
              </div>
              <div>
                <h1 className="yt-page-title">Subscriptions</h1>
                <p className="yt-page-subtitle">Latest uploads from channels you follow</p>
              </div>
            </div>
            {!loading && <span className="yt-count-badge">{videos.length} videos</span>}
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : videos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaVideo />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No subscriptions yet
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Subscribe to channels to see all their latest uploads here.
              </p>
              <Link to="/" className="yt-btn-primary" style={{ marginTop: "6px" }}>
                Browse Channels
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

export default Subscriptions;
