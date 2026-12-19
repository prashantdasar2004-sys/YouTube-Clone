import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBookmark, FaClock, FaFilm, FaFolder, FaHeart } from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import {
  getHistory,
  getLikedVideos,
  getMyVideos,
  getWatchLater,
} from "../../services/api";

const LibrarySection = ({
  title,
  icon,
  count,
  seeAllTo,
  videos,
  emptyText,
  emptyLinkTo,
  emptyLinkText,
}) => (
  <section style={{ marginBottom: "40px" }}>
    <div className="yt-lib-section-head">
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span className="yt-lib-icon">{icon}</span>
        <h2 style={{ margin: 0, fontSize: "19px", fontWeight: "700", color: "#f1f1f1" }}>
          {title}
        </h2>
        <span className="yt-count-badge">{count}</span>
      </div>

      {seeAllTo && (
        <Link to={seeAllTo} className="yt-lib-see-all">
          View all
        </Link>
      )}
    </div>

    {videos.length === 0 ? (
      <div className="yt-lib-empty">
        <span>{emptyText}</span>
        {emptyLinkTo && (
          <Link to={emptyLinkTo} className="yt-btn-secondary">
            {emptyLinkText}
          </Link>
        )}
      </div>
    ) : (
      <div className="yt-grid">
        {videos.slice(0, 4).map((video) => (
          <VideoCard key={video._id} video={video} />
        ))}
      </div>
    )}
  </section>
);

function Library() {
  const [historyVideos, setHistoryVideos] = useState([]);
  const [watchLaterVideos, setWatchLaterVideos] = useState([]);
  const [likedVideos, setLikedVideos] = useState([]);
  const [myVideos, setMyVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchLibrary() {
      try {
        setLoading(true);
        const [historyRes, watchLaterRes, likedRes, myRes] =
          await Promise.allSettled([
            getHistory(),
            getWatchLater(),
            getLikedVideos(),
            getMyVideos(),
          ]);

        if (!isMounted) return;

        if (historyRes.status === "fulfilled") {
          const items = (historyRes.value.data || [])
            .map((item) => item?.videoId)
            .filter(Boolean);
          setHistoryVideos(items);
        }

        if (watchLaterRes.status === "fulfilled") {
          setWatchLaterVideos(watchLaterRes.value.data || []);
        }

        if (likedRes.status === "fulfilled") {
          setLikedVideos(likedRes.value.data || []);
        }

        if (myRes.status === "fulfilled") {
          setMyVideos(myRes.value.data || []);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchLibrary();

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
                <FaFolder />
              </div>
              <div>
                <h1 className="yt-page-title">Library</h1>
                <p className="yt-page-subtitle">
                  Your history, saved videos, liked videos, and uploads in one place
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <SkeletonGrid count={8} />
          ) : (
            <>
              <LibrarySection
                title="History"
                icon={<FaClock size={15} />}
                count={historyVideos.length}
                seeAllTo="/history"
                videos={historyVideos}
                emptyText="No watch history yet. Videos you watch appear here."
                emptyLinkTo="/"
                emptyLinkText="Browse Home"
              />

              <LibrarySection
                title="Watch Later"
                icon={<FaBookmark size={15} />}
                count={watchLaterVideos.length}
                seeAllTo="/watch-later"
                videos={watchLaterVideos}
                emptyText="No saved videos yet. Open any video and click Save."
                emptyLinkTo="/"
                emptyLinkText="Find Videos"
              />

              <LibrarySection
                title="Liked Videos"
                icon={<FaHeart size={15} />}
                count={likedVideos.length}
                seeAllTo="/liked"
                videos={likedVideos}
                emptyText="No liked videos yet. Like any video or Short to save it here."
                emptyLinkTo="/"
                emptyLinkText="Explore Videos"
              />

              <LibrarySection
                title="Your Uploads"
                icon={<FaFilm size={15} />}
                count={myVideos.length}
                seeAllTo="/profile"
                videos={myVideos}
                emptyText="You haven't uploaded any videos yet."
                emptyLinkTo="/upload"
                emptyLinkText="Upload Video"
              />
            </>
          )}
        </main>
      </div>

      <style>{`
        .yt-lib-section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 12px;
        }

        .yt-lib-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: #272727;
          color: #f1f1f1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .yt-lib-see-all {
          color: #3ea6ff;
          font-size: 13.5px;
          font-weight: 600;
          padding: 6px 14px;
          border-radius: 999px;
        }

        .yt-lib-see-all:hover {
          background: rgba(62, 166, 255, 0.14);
        }

        .yt-lib-empty {
          padding: 22px 24px;
          border: 1px dashed rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.02);
          color: #aaaaaa;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }
      `}</style>
    </>
  );
}

export default Library;
