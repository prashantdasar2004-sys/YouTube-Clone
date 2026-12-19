import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaClock } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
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
          setHistory((res.data || []).filter((item) => item?.videoId));
        }
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        if (isMounted) setLoading(false);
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
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main">
          <div className="yt-page-header">
            <div className="yt-page-title-group">
              <div className="yt-page-icon">
                <FaClock />
              </div>
              <div>
                <h1 className="yt-page-title">Watch History</h1>
                <p className="yt-page-subtitle">Videos you&apos;ve recently watched</p>
              </div>
            </div>
            {!loading && <span className="yt-count-badge">{history.length} videos</span>}
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : history.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaClock />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                Your watch history is empty
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Videos you watch will automatically appear here.
              </p>
              <Link to="/" className="yt-btn-primary" style={{ marginTop: "6px" }}>
                Start Watching
              </Link>
            </div>
          ) : (
            <div className="yt-grid">
              {history.map((item) => (
                <VideoCard key={item._id || item.videoId._id} video={item.videoId} />
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default History;
