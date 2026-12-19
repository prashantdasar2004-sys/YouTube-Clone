import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaExclamationTriangle, FaPlus, FaRedo, FaVideo } from "react-icons/fa";
import toast from "react-hot-toast";

import Navbar from "../components/Navbar/Navbar";
import Sidebar from "../components/Sidebar/Sidebar";
import VideoCard from "../components/VideoCard/VideoCard";
import SkeletonGrid from "../components/SkeletonGrid/SkeletonGrid";
import { getVideos } from "../services/api";

function Home() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const baseCategories = [
      "All",
      "Music",
      "Gaming",
      "News",
      "Movies",
      "Coding",
      "React",
      "JavaScript",
      "Technology",
      "Sports",
    ];

    const videoCategories = [
      ...new Set(videos.map((video) => video.category).filter(Boolean)),
    ];

    const uniqueCategories = videoCategories.filter(
      (category) => !baseCategories.includes(category)
    );

    return [...baseCategories, ...uniqueCategories];
  }, [videos]);

  useEffect(() => {
    let isMounted = true;

    async function fetchVideos() {
      try {
        setLoading(true);
        setError(null);

        const res = await getVideos({
          type: "all",
          category: selectedCategory,
          paginated: "true",
          page: 1,
          limit: 12,
        });
        if (!isMounted) return;

        const payload = res.data;
        if (Array.isArray(payload)) {
          setVideos(payload);
          setHasMore(false);
        } else {
          setVideos(payload?.videos || []);
          setPage(payload?.page || 1);
          setHasMore(Boolean(payload?.hasMore));
        }
      } catch (err) {
        if (!isMounted) return;
        const errorMsg =
          err.response?.data?.message ||
          err.message ||
          "Failed to load videos. Please try again.";

        console.error("Error fetching videos:", err);
        setError(errorMsg);
        toast.error(errorMsg);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchVideos();

    return () => {
      isMounted = false;
    };
  }, [selectedCategory]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const res = await getVideos({
        type: "all",
        category: selectedCategory,
        paginated: "true",
        page: nextPage,
        limit: 12,
      });
      const payload = res.data;
      const incoming = Array.isArray(payload) ? payload : payload?.videos || [];
      setVideos((prev) => [...prev, ...incoming]);
      setPage(nextPage);
      setHasMore(Boolean(payload?.hasMore));
    } catch {
      toast.error("Failed to load more videos");
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredVideos = useMemo(() => videos, [videos]);

  return (
    <>
      <Navbar />
      <div className="yt-shell">
        <Sidebar />

        <main className="yt-main" style={{ paddingTop: "68px" }}>
          {/* Sticky Category Chips Bar */}
          <div className="yt-chips-bar">
            <div className="yt-chips-scroll hide-scrollbar">
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`yt-chip ${active ? "active" : ""}`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <SkeletonGrid count={8} />
          ) : error ? (
            <div className="yt-empty-card" style={{ borderColor: "rgba(255, 59, 92, 0.35)" }}>
              <div className="yt-empty-icon" style={{ color: "#ff5c77" }}>
                <FaExclamationTriangle />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                Couldn&apos;t load videos
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa", maxWidth: "440px" }}>
                {error}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="yt-btn-accent"
                style={{ marginTop: "8px" }}
              >
                <FaRedo size={12} /> Try Again
              </button>
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="yt-empty-card">
              <div className="yt-empty-icon">
                <FaVideo />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
                No videos in {selectedCategory}
              </h2>
              <p style={{ margin: 0, color: "#aaaaaa" }}>
                Try another category or upload the first video!
              </p>
              <div style={{ display: "flex", gap: "10px", marginTop: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                {selectedCategory !== "All" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("All")}
                    className="yt-btn-secondary"
                  >
                    Show All
                  </button>
                )}
                <Link to="/upload" className="yt-btn-primary">
                  <FaPlus size={12} /> Upload Video
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="yt-grid">
                {filteredVideos.map((video) => (
                  <VideoCard key={video._id} video={video} />
                ))}
              </div>

              {hasMore && (
                <div style={{ display: "flex", justifyContent: "center", marginTop: "28px" }}>
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="yt-btn-secondary"
                  >
                    {loadingMore ? "Loading more..." : "Load more videos"}
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <style>{`
        .yt-chips-bar {
          position: sticky;
          top: 56px;
          z-index: 20;
          background: rgba(15, 15, 15, 0.94);
          backdrop-filter: blur(12px);
          padding: 12px 0 14px;
          margin-bottom: 18px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .yt-chips-scroll {
          display: flex;
          gap: 10px;
          overflow-x: auto;
        }

        .yt-chip {
          padding: 7px 14px;
          border-radius: 8px;
          background: #272727;
          color: #f1f1f1;
          font-size: 13.5px;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .yt-chip:hover {
          background: #3a3a3a;
        }

        .yt-chip.active {
          background: #f1f1f1;
          color: #0f0f0f;
          font-weight: 600;
        }
      `}</style>
    </>
  );
}

export default Home;
