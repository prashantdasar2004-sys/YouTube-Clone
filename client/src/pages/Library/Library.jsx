import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import {
  getHistory,
  getWatchLater,
  getLikedVideos,
  getMyVideos,
} from "../../services/api";

const LibrarySection = ({ title, icon, count, seeAllTo, videos, emptyText, emptyLinkTo, emptyLinkText }) => (
  <section style={{ marginBottom: "42px" }}>
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "18px",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span style={{ fontSize: "22px" }}>{icon}</span>
        <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "700", color: "#fff" }}>
          {title}
        </h2>
        <span
          style={{
            background: "#272727",
            color: "#ccc",
            fontSize: "12px",
            fontWeight: "600",
            padding: "3px 10px",
            borderRadius: "999px",
          }}
        >
          {count}
        </span>
      </div>

      {seeAllTo && (
        <Link
          to={seeAllTo}
          style={{
            color: "#ff4d4d",
            textDecoration: "none",
            fontSize: "14px",
            fontWeight: "600",
          }}
        >
          See all →
        </Link>
      )}
    </div>

    {videos.length === 0 ? (
      <div
        style={{
          padding: "28px",
          border: "1px dashed #333",
          borderRadius: "16px",
          background: "#161616",
          color: "#aaa",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <span>{emptyText}</span>
        {emptyLinkTo && (
          <Link
            to={emptyLinkTo}
            style={{
              background: "#272727",
              color: "#fff",
              textDecoration: "none",
              padding: "8px 16px",
              borderRadius: "20px",
              fontSize: "13px",
              fontWeight: "600",
            }}
          >
            {emptyLinkText}
          </Link>
        )}
      </div>
    ) : (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "22px",
        }}
      >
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

      <div
        style={{
          display: "flex",
          background: "#0f0f0f",
          color: "#fff",
          minHeight: "100vh",
        }}
      >
        <Sidebar />

        <div
          style={{
            flex: 1,
            marginLeft: "240px",
            padding: "95px 30px 40px",
          }}
        >
          <h1 style={{ fontSize: "32px", marginBottom: "8px" }}>
            📚 Library
          </h1>
          <p style={{ color: "#aaa", fontSize: "15px", marginBottom: "34px" }}>
            Your watch history, saved videos, liked videos, and uploads in one place.
          </p>

          {loading ? (
            <div style={{ color: "#aaa", marginTop: "40px" }}>
              <h2>Loading your library...</h2>
            </div>
          ) : (
            <>
              <LibrarySection
                title="History"
                icon="🕒"
                count={historyVideos.length}
                seeAllTo="/history"
                videos={historyVideos}
                emptyText="No watch history yet. Videos you watch appear here."
                emptyLinkTo="/"
                emptyLinkText="Browse Home"
              />

              <LibrarySection
                title="Watch Later"
                icon="⏰"
                count={watchLaterVideos.length}
                seeAllTo="/watch-later"
                videos={watchLaterVideos}
                emptyText="No saved videos yet. Open any video and click Save."
                emptyLinkTo="/"
                emptyLinkText="Find Videos"
              />

              <LibrarySection
                title="Liked Videos"
                icon="❤️"
                count={likedVideos.length}
                seeAllTo="/liked"
                videos={likedVideos}
                emptyText="No liked videos yet. Like any video or Short to save it here."
                emptyLinkTo="/"
                emptyLinkText="Explore Videos"
              />

              <LibrarySection
                title="Your Uploads"
                icon="🎬"
                count={myVideos.length}
                seeAllTo="/profile"
                videos={myVideos}
                emptyText="You haven't uploaded any videos yet."
                emptyLinkTo="/upload"
                emptyLinkText="Upload Video"
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default Library;
