import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaBookmark,
  FaClock,
  FaFilm,
  FaFolder,
  FaHeart,
  FaList,
  FaPlus,
  FaTrash,
} from "react-icons/fa";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import VideoCard from "../../components/VideoCard/VideoCard";
import SkeletonGrid from "../../components/SkeletonGrid/SkeletonGrid";
import {
  createPlaylist,
  deletePlaylist,
  getHistory,
  getLikedVideos,
  getMyPlaylists,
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
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchLibrary() {
      try {
        setLoading(true);
        const [historyRes, watchLaterRes, likedRes, myRes, playlistsRes] =
          await Promise.allSettled([
            getHistory(),
            getWatchLater(),
            getLikedVideos(),
            getMyVideos(),
            getMyPlaylists(),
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

        if (playlistsRes.status === "fulfilled") {
          setPlaylists(playlistsRes.value.data?.playlists || []);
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

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      setCreatingPlaylist(true);
      const res = await createPlaylist({ name: newPlaylistName.trim() });
      const created = res.data?.playlist;
      if (created) {
        setPlaylists((prev) => [{ ...created, videos: [] }, ...prev]);
        setNewPlaylistName("");
        toast.success("Playlist created!");
      }
    } catch {
      toast.error("Failed to create playlist");
    } finally {
      setCreatingPlaylist(false);
    }
  };

  const handleDeletePlaylist = async (playlistId) => {
    try {
      await deletePlaylist(playlistId);
      setPlaylists((prev) => prev.filter((p) => p._id !== playlistId));
      if (selectedPlaylistId === playlistId) setSelectedPlaylistId(null);
      toast.success("Playlist deleted");
    } catch {
      toast.error("Failed to delete playlist");
    }
  };

  const activePlaylist = playlists.find((p) => p._id === selectedPlaylistId) || null;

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

              {/* Playlists Section */}
              <section style={{ marginBottom: "40px" }}>
                <div className="yt-lib-section-head" style={{ flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span className="yt-lib-icon">
                      <FaList size={15} />
                    </span>
                    <h2 style={{ margin: 0, fontSize: "19px", fontWeight: "700", color: "#f1f1f1" }}>
                      Playlists
                    </h2>
                    <span className="yt-count-badge">{playlists.length}</span>
                  </div>

                  <form
                    onSubmit={handleCreatePlaylist}
                    style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
                  >
                    <input
                      type="text"
                      placeholder="New playlist name..."
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "999px",
                        border: "1px solid rgba(255,255,255,0.14)",
                        background: "#181818",
                        color: "#f1f1f1",
                        fontSize: "13px",
                        outline: "none",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={creatingPlaylist || !newPlaylistName.trim()}
                      className="yt-btn-primary"
                    >
                      <FaPlus size={11} />
                      {creatingPlaylist ? "Creating..." : "Create"}
                    </button>
                  </form>
                </div>

                {playlists.length === 0 ? (
                  <div className="yt-lib-empty">
                    <span>No playlists yet. Create one above or save any video into a playlist.</span>
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                        gap: "14px",
                      }}
                    >
                      {playlists.map((pl) => {
                        const isSelected = selectedPlaylistId === pl._id;
                        return (
                          <div
                            key={pl._id}
                            onClick={() =>
                              setSelectedPlaylistId(isSelected ? null : pl._id)
                            }
                            style={{
                              padding: "16px",
                              borderRadius: "14px",
                              background: isSelected ? "#262626" : "#181818",
                              border: isSelected
                                ? "1px solid rgba(62, 166, 255, 0.5)"
                                : "1px solid rgba(255,255,255,0.08)",
                              cursor: "pointer",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 600,
                                  fontSize: "15px",
                                  color: "#f1f1f1",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {pl.name}
                              </div>
                              <div style={{ fontSize: "12.5px", color: "#aaa", marginTop: "4px" }}>
                                {(pl.videos || []).length} videos
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePlaylist(pl._id);
                              }}
                              title="Delete playlist"
                              style={{
                                background: "transparent",
                                color: "#ff6b6b",
                                padding: "6px",
                                borderRadius: "8px",
                              }}
                            >
                              <FaTrash size={13} />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {activePlaylist && (
                      <div style={{ marginTop: "20px" }}>
                        <h3 style={{ margin: "0 0 14px", fontSize: "16px", color: "#3ea6ff" }}>
                          {activePlaylist.name} ({(activePlaylist.videos || []).length})
                        </h3>
                        {(activePlaylist.videos || []).length === 0 ? (
                          <div className="yt-lib-empty">
                            <span>This playlist is empty. Open any video and click Save to Playlist.</span>
                          </div>
                        ) : (
                          <div className="yt-grid">
                            {activePlaylist.videos.map((v) => (
                              <VideoCard key={v._id} video={v} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>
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
