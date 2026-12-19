import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBars,
  FaBell,
  FaFolder,
  FaPlus,
  FaSearch,
  FaSignOutAlt,
  FaTimes,
  FaUserCircle,
  FaVideo,
  FaYoutube,
} from "react-icons/fa";
import {
  deleteNotification,
  getMediaUrl,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/api";
import { timeAgo } from "../../utils/format";

const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const getCurrentUser = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

function Navbar() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const menuRef = useRef(null);
  const notifRef = useRef(null);

  const token = localStorage.getItem("token");
  const user = getCurrentUser();

  useEffect(() => {
    if (!token) return;
    let isMounted = true;

    async function loadNotifications() {
      try {
        setNotifLoading(true);
        const res = await getNotifications();
        if (!isMounted) return;
        setNotifications(res.data?.notifications || []);
        setUnreadCount(res.data?.unreadCount || 0);
      } catch {
        // Silent fail so navbar stays clean if server is waking up
      } finally {
        if (isMounted) setNotifLoading(false);
      }
    }

    loadNotifications();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleOpenNotifs = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    setMenuOpen(false);
    if (nextOpen && token) {
      try {
        const res = await getNotifications();
        setNotifications(res.data?.notifications || []);
        setUnreadCount(res.data?.unreadCount || 0);
      } catch {
        // Ignore transient refresh failure
      }
    }
  };

  const handleNotifClick = async (notif) => {
    if (!notif?._id) return;
    if (!notif.isRead) {
      markNotificationRead(notif._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    setNotifOpen(false);
    const vid = notif.videoId?._id || notif.videoId;
    if (vid) {
      navigate(notif.videoId?.type === "short" ? `/shorts` : `/video/${vid}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore error
    }
  };

  const handleDismissNotif = async (e, notifId) => {
    e.stopPropagation();
    try {
      await deleteNotification(notifId);
      setNotifications((prev) => {
        const removed = prev.find((n) => n._id === notifId);
        if (removed && !removed.isRead) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n._id !== notifId);
      });
    } catch {
      // Ignore error
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSearch = () => {
    if (!search.trim()) return;
    navigate(`/search/${encodeURIComponent(search.trim())}`);
  };

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("yt:toggle-sidebar"));
  };

  const logout = () => {
    setMenuOpen(false);
    localStorage.clear();
    navigate("/login");
  };

  const initialLetter = (user?.fullName || user?.username || "U")
    .charAt(0)
    .toUpperCase();

  return (
    <nav className="yt-navbar">
      {/* Left: Hamburger + Brand */}
      <div className="yt-nav-left">
        <button
          type="button"
          onClick={handleToggleSidebar}
          className="yt-nav-icon-btn"
          aria-label="Toggle sidebar"
          title="Menu"
        >
          <FaBars size={18} />
        </button>

        <Link to="/" className="yt-brand">
          <span className="yt-brand-icon">
            <FaYoutube color="#ff0033" size={28} />
          </span>
          <span className="yt-brand-text">
            YouTube<sup className="yt-brand-country">IN</sup>
          </span>
        </Link>
      </div>

      {/* Center: Search */}
      <div className="yt-search-container">
        <div className={`yt-search-box ${searchFocused ? "focused" : ""}`}>
          {searchFocused && (
            <span className="yt-search-leading-icon">
              <FaSearch size={14} />
            </span>
          )}
          <input
            type="text"
            placeholder="Search videos or @channels"
            value={search}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="yt-search-input"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="yt-search-clear"
              aria-label="Clear search"
            >
              <FaTimes size={13} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleSearch}
          className="yt-search-submit"
          aria-label="Search"
          title="Search"
        >
          <FaSearch size={15} />
        </button>
      </div>

      {/* Right: Actions */}
      <div className="yt-nav-right">
        {token ? (
          <>
            <Link to="/upload" className="yt-create-pill" title="Create video or Short">
              <FaPlus size={13} />
              <span className="yt-create-label">Create</span>
            </Link>

            <div ref={notifRef} style={{ position: "relative" }}>
              <button
                type="button"
                onClick={handleOpenNotifs}
                className="yt-nav-icon-btn"
                style={{ position: "relative" }}
                aria-label="Notifications"
                title="Notifications"
              >
                <FaBell size={18} />
                {unreadCount > 0 && (
                  <span className="yt-notif-badge">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="yt-dropdown yt-notif-dropdown">
                  <div
                    className="yt-dropdown-header"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="yt-notif-mark-all"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifLoading && notifications.length === 0 ? (
                    <div className="yt-notif-empty">
                      <span>Loading notifications...</span>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="yt-notif-empty">
                      <FaBell size={22} color="#666" />
                      <p>You&apos;re all caught up</p>
                      <span>Subscribe to channels to see new uploads here.</span>
                    </div>
                  ) : (
                    <div className="yt-notif-list">
                      {notifications.map((notif) => (
                        <div
                          key={notif._id}
                          onClick={() => handleNotifClick(notif)}
                          className={`yt-notif-item ${!notif.isRead ? "unread" : ""}`}
                        >
                          <div className="yt-notif-dot-wrap">
                            {!notif.isRead && <span className="yt-notif-dot" />}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="yt-notif-msg">{notif.message}</div>
                            <div className="yt-notif-time">
                              {timeAgo(notif.createdAt)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDismissNotif(e, notif._id)}
                            className="yt-notif-dismiss"
                            aria-label="Dismiss notification"
                            title="Dismiss"
                          >
                            <FaTimes size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div ref={menuRef} style={{ position: "relative" }}>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="yt-avatar-btn"
                aria-label="Account menu"
              >
                {user?.profilePic ? (
                  <img
                    src={getMediaUrl(user.profilePic)}
                    alt={user.username || "profile"}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_PROFILE;
                    }}
                    className="yt-avatar-img"
                  />
                ) : (
                  <span className="yt-avatar-fallback">{initialLetter}</span>
                )}
              </button>

              {menuOpen && (
                <div className="yt-dropdown yt-user-dropdown">
                  <div className="yt-user-summary">
                    {user?.profilePic ? (
                      <img
                        src={getMediaUrl(user.profilePic)}
                        alt={user.username || "profile"}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_PROFILE;
                        }}
                        className="yt-dropdown-avatar"
                      />
                    ) : (
                      <span className="yt-dropdown-avatar-fallback">{initialLetter}</span>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div className="yt-user-fullname">
                        {user?.fullName || user?.username || "Creator"}
                      </div>
                      <div className="yt-user-handle">@{user?.username || "channel"}</div>
                    </div>
                  </div>

                  <div className="yt-dropdown-divider" />

                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="yt-dropdown-item"
                  >
                    <FaUserCircle size={16} />
                    <span>Your Channel &amp; Profile</span>
                  </Link>
                  <Link
                    to="/upload"
                    onClick={() => setMenuOpen(false)}
                    className="yt-dropdown-item"
                  >
                    <FaVideo size={15} />
                    <span>Upload Video / Short</span>
                  </Link>
                  <Link
                    to="/library"
                    onClick={() => setMenuOpen(false)}
                    className="yt-dropdown-item"
                  >
                    <FaFolder size={15} />
                    <span>Library</span>
                  </Link>

                  <div className="yt-dropdown-divider" />

                  <button
                    type="button"
                    onClick={logout}
                    className="yt-dropdown-item yt-dropdown-danger"
                  >
                    <FaSignOutAlt size={15} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="yt-guest-actions">
            <Link to="/signup" className="yt-signup-link">
              Sign up
            </Link>
            <Link to="/login" className="yt-signin-pill">
              <FaUserCircle size={17} />
              <span>Sign in</span>
            </Link>
          </div>
        )}
      </div>

      <style>{`
        .yt-navbar {
          height: 56px;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 16px;
          background: rgba(15, 15, 15, 0.92);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 1000;
          gap: 14px;
        }

        .yt-nav-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }

        .yt-nav-icon-btn {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: transparent;
          color: #f1f1f1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .yt-nav-icon-btn:hover {
          background: rgba(255, 255, 255, 0.1);
        }

        .yt-brand {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #f1f1f1;
        }

        .yt-brand-icon {
          display: inline-flex;
          align-items: center;
        }

        .yt-brand-text {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.7px;
          display: inline-flex;
          align-items: flex-start;
        }

        .yt-brand-country {
          font-size: 10px;
          font-weight: 500;
          color: #aaaaaa;
          margin-left: 3px;
          margin-top: 2px;
          letter-spacing: 0;
        }

        .yt-search-container {
          display: flex;
          align-items: center;
          flex: 1;
          max-width: 580px;
          height: 38px;
        }

        .yt-search-box {
          display: flex;
          align-items: center;
          flex: 1;
          height: 100%;
          background: #121212;
          border: 1px solid #303030;
          border-radius: 999px 0 0 999px;
          padding: 0 12px 0 16px;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .yt-search-box.focused {
          border-color: #1c62b9;
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.4);
        }

        .yt-search-leading-icon {
          color: #aaaaaa;
          margin-right: 10px;
          display: inline-flex;
        }

        .yt-search-input {
          width: 100%;
          background: transparent;
          border: none;
          outline: none;
          color: #f1f1f1;
          font-size: 14px;
        }

        .yt-search-input::placeholder {
          color: #777777;
        }

        .yt-search-clear {
          background: transparent;
          color: #aaaaaa;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .yt-search-clear:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
        }

        .yt-search-submit {
          height: 100%;
          padding: 0 20px;
          background: #222222;
          border: 1px solid #303030;
          border-left: none;
          border-radius: 0 999px 999px 0;
          color: #f1f1f1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .yt-search-submit:hover {
          background: #2d2d2d;
        }

        .yt-nav-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .yt-create-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          height: 36px;
          padding: 0 14px;
          border-radius: 999px;
          background: #272727;
          color: #f1f1f1;
          font-size: 13px;
          font-weight: 600;
        }

        .yt-create-pill:hover {
          background: #3a3a3a;
        }

        .yt-avatar-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          padding: 0;
          overflow: hidden;
          background: linear-gradient(135deg, #ff0033, #b90024);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255, 255, 255, 0.18);
        }

        .yt-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .yt-avatar-fallback {
          color: #fff;
          font-size: 14px;
          font-weight: 700;
        }

        .yt-dropdown {
          position: absolute;
          top: 46px;
          right: 0;
          background: #212121;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
          z-index: 1200;
          overflow: hidden;
        }

        .yt-user-dropdown {
          width: 260px;
          padding: 8px 0;
        }

        .yt-notif-dropdown {
          width: 300px;
        }

        .yt-dropdown-header {
          padding: 12px 16px;
          font-size: 14px;
          font-weight: 600;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .yt-notif-empty {
          padding: 28px 16px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }

        .yt-notif-empty p {
          margin: 4px 0 0;
          font-weight: 600;
          font-size: 14px;
        }

        .yt-notif-empty span {
          font-size: 12px;
          color: #aaaaaa;
        }

        .yt-notif-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          border-radius: 999px;
          background: #ff0033;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #0f0f0f;
          line-height: 1;
        }

        .yt-notif-mark-all {
          background: transparent;
          color: #3ea6ff;
          font-size: 12px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 6px;
        }

        .yt-notif-mark-all:hover {
          background: rgba(62, 166, 255, 0.12);
        }

        .yt-notif-list {
          max-height: 360px;
          overflow-y: auto;
        }

        .yt-notif-item {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 11px 14px;
          cursor: pointer;
          transition: background 0.15s ease;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04);
        }

        .yt-notif-item:hover {
          background: rgba(255, 255, 255, 0.06);
        }

        .yt-notif-item.unread {
          background: rgba(62, 166, 255, 0.06);
        }

        .yt-notif-dot-wrap {
          width: 8px;
          padding-top: 6px;
          flex-shrink: 0;
        }

        .yt-notif-dot {
          display: block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #3ea6ff;
        }

        .yt-notif-msg {
          font-size: 13px;
          line-height: 1.4;
          color: #f1f1f1;
          word-break: break-word;
        }

        .yt-notif-time {
          font-size: 11.5px;
          color: #888;
          margin-top: 3px;
        }

        .yt-notif-dismiss {
          background: transparent;
          color: #777;
          padding: 4px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .yt-notif-dismiss:hover {
          color: #f1f1f1;
          background: rgba(255, 255, 255, 0.1);
        }

        .yt-user-summary {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px 12px;
        }

        .yt-dropdown-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          object-fit: cover;
          flex-shrink: 0;
        }

        .yt-dropdown-avatar-fallback {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: linear-gradient(135deg, #ff0033, #b90024);
          color: #fff;
          font-weight: 700;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .yt-user-fullname {
          font-size: 14px;
          font-weight: 600;
          color: #f1f1f1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .yt-user-handle {
          font-size: 12px;
          color: #aaaaaa;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .yt-dropdown-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.08);
          margin: 6px 0;
        }

        .yt-dropdown-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          background: transparent;
          color: #f1f1f1;
          font-size: 13.5px;
          font-weight: 500;
          text-align: left;
        }

        .yt-dropdown-item:hover {
          background: rgba(255, 255, 255, 0.08);
        }

        .yt-dropdown-danger {
          color: #ff6b6b;
        }

        .yt-guest-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .yt-signup-link {
          font-size: 13px;
          font-weight: 600;
          color: #cccccc;
          padding: 7px 12px;
          border-radius: 999px;
        }

        .yt-signup-link:hover {
          background: rgba(255, 255, 255, 0.08);
          color: #fff;
        }

        .yt-signin-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          height: 36px;
          padding: 0 14px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          color: #3ea6ff;
          font-size: 13.5px;
          font-weight: 600;
        }

        .yt-signin-pill:hover {
          background: rgba(62, 166, 255, 0.14);
          border-color: transparent;
        }

        @media (max-width: 768px) {
          .yt-navbar {
            padding: 0 10px;
            gap: 8px;
          }

          .yt-brand-text,
          .yt-create-label,
          .yt-signup-link {
            display: none;
          }

          .yt-create-pill {
            width: 36px;
            padding: 0;
            justify-content: center;
          }

          .yt-search-submit {
            padding: 0 13px;
          }

          .yt-search-box {
            padding: 0 8px 0 12px;
          }
        }
      `}</style>
    </nav>
  );
}

export default Navbar;
