import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FaClock, FaTimes, FaTrash } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import { clearHistory, getHistory, removeFromHistory } from "../../services/api";

function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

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

  const handleRemoveItem = async (videoId) => {
    try {
      await removeFromHistory(videoId);
      setHistory((prev) =>
        prev.filter((item) => String(item.videoId?._id) !== String(videoId))
      );
      toast.success("Removed from watch history");
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const handleClearAll = async () => {
    try {
      setClearing(true);
      await clearHistory();
      setHistory([]);
      toast.success("Watch history cleared");
    } catch {
      toast.error("Failed to clear watch history");
    } finally {
      setClearing(false);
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
                <FaClock />
              </div>
              <div>
                <h1 className="yt-page-title">Watch History</h1>
                <p className="yt-page-subtitle">Videos you&apos;ve recently watched</p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              {!loading && <span className="yt-count-badge">{history.length} videos</span>}
              {!loading && history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={clearing}
                  className="yt-btn-secondary"
                  style={{ color: "#ff6b6b" }}
                >
                  <FaTrash size={12} />
                  {clearing ? "Clearing..." : "Clear history"}
                </button>
              )}
            </div>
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
                <div key={item._id || item.videoId._id} style={{ position: "relative" }}>
                  <VideoCard video={item.videoId} />
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.videoId._id)}
                    title="Remove from watch history"
                    aria-label="Remove from watch history"
                    style={{
                      position: "absolute",
                      top: "8px",
                      left: "8px",
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: "rgba(0, 0, 0, 0.78)",
                      color: "#fff",
                      border: "1px solid rgba(255,255,255,0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 3,
                    }}
                  >
                    <FaTimes size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default History;
