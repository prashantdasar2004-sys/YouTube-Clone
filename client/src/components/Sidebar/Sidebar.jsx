import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaBookmark,
  FaClock,
  FaFire,
  FaFolder,
  FaHeart,
  FaHome,
  FaPlay,
  FaPlus,
  FaUser,
  FaVideo,
} from "react-icons/fa";

const mainMenu = [
  { name: "Home", path: "/", icon: <FaHome /> },
  { name: "Shorts", path: "/shorts", icon: <FaPlay /> },
  { name: "Trending", path: "/trending", icon: <FaFire /> },
  { name: "Subscriptions", path: "/subscriptions", icon: <FaVideo /> },
];

const youMenu = [
  { name: "Library", path: "/library", icon: <FaFolder /> },
  { name: "History", path: "/history", icon: <FaClock /> },
  { name: "Watch Later", path: "/watch-later", icon: <FaBookmark /> },
  { name: "Liked Videos", path: "/liked", icon: <FaHeart /> },
  { name: "Your Channel", path: "/profile", icon: <FaUser /> },
];

function Sidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() =>
    document.body.classList.contains("yt-sidebar-collapsed")
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onToggle = () => {
      if (window.innerWidth <= 768) {
        setMobileOpen((prev) => !prev);
      } else {
        setCollapsed((prev) => {
          const next = !prev;
          document.body.classList.toggle("yt-sidebar-collapsed", next);
          return next;
        });
      }
    };

    window.addEventListener("yt:toggle-sidebar", onToggle);
    return () => window.removeEventListener("yt:toggle-sidebar", onToggle);
  }, []);

  const renderLinks = (items) =>
    items.map((item) => {
      const active = location.pathname === item.path;
      return (
        <Link
          key={item.path}
          to={item.path}
          onClick={() => setMobileOpen(false)}
          title={item.name}
          className={`yt-sidebar-link ${active ? "active" : ""}`}
        >
          <span className="yt-sidebar-icon">{item.icon}</span>
          <span className="yt-sidebar-label">{item.name}</span>
        </Link>
      );
    });

  return (
    <>
      {mobileOpen && (
        <div
          className="yt-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`yt-sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`}
      >
        <div className="yt-sidebar-scroll">
          <div className="yt-sidebar-group">{renderLinks(mainMenu)}</div>

          <div className="yt-sidebar-divider" />

          <div className="yt-sidebar-section-title">You</div>
          <div className="yt-sidebar-group">{renderLinks(youMenu)}</div>
        </div>

        <div className="yt-sidebar-footer">
          <span>YouTube Clone • MERN</span>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <nav className="yt-mobile-bottom-nav" aria-label="Mobile Navigation">
        <Link
          to="/"
          className={`yt-mobile-tab ${location.pathname === "/" ? "active" : ""}`}
        >
          <FaHome size={18} />
          <span>Home</span>
        </Link>
        <Link
          to="/shorts"
          className={`yt-mobile-tab ${location.pathname === "/shorts" ? "active" : ""}`}
        >
          <FaPlay size={16} />
          <span>Shorts</span>
        </Link>
        <Link to="/upload" className="yt-mobile-tab yt-mobile-create">
          <span className="yt-mobile-plus">
            <FaPlus size={15} />
          </span>
        </Link>
        <Link
          to="/subscriptions"
          className={`yt-mobile-tab ${
            location.pathname === "/subscriptions" ? "active" : ""
          }`}
        >
          <FaVideo size={17} />
          <span>Subs</span>
        </Link>
        <Link
          to="/library"
          className={`yt-mobile-tab ${location.pathname === "/library" ? "active" : ""}`}
        >
          <FaFolder size={17} />
          <span>Library</span>
        </Link>
      </nav>

      <style>{`
        .yt-sidebar {
          width: 240px;
          height: calc(100vh - 56px);
          background: #0f0f0f;
          border-right: 1px solid rgba(255, 255, 255, 0.07);
          position: fixed;
          top: 56px;
          left: 0;
          z-index: 950;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 12px;
          transition: width 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s ease;
        }

        .yt-sidebar.collapsed {
          width: 72px;
          padding: 12px 8px;
        }

        .yt-sidebar-scroll {
          overflow-y: auto;
          flex: 1;
        }

        .yt-sidebar-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .yt-sidebar-section-title {
          font-size: 13px;
          font-weight: 700;
          color: #f1f1f1;
          padding: 4px 12px 8px;
          letter-spacing: 0.2px;
        }

        .yt-sidebar.collapsed .yt-sidebar-section-title,
        .yt-sidebar.collapsed .yt-sidebar-footer {
          display: none;
        }

        .yt-sidebar-link {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 10px 12px;
          border-radius: 10px;
          color: #f1f1f1;
          font-size: 14px;
          font-weight: 400;
          transition: background-color 0.15s ease;
        }

        .yt-sidebar-link:hover {
          background: rgba(255, 255, 255, 0.08);
        }

        .yt-sidebar-link.active {
          background: #272727;
          font-weight: 600;
        }

        .yt-sidebar-link.active .yt-sidebar-icon {
          color: #ff0033;
        }

        .yt-sidebar-icon {
          font-size: 18px;
          width: 22px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .yt-sidebar-label {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .yt-sidebar.collapsed .yt-sidebar-link {
          flex-direction: column;
          gap: 5px;
          padding: 12px 4px;
          justify-content: center;
        }

        .yt-sidebar.collapsed .yt-sidebar-label {
          font-size: 10px;
        }

        .yt-sidebar-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.08);
          margin: 12px 4px;
        }

        .yt-sidebar-footer {
          padding: 10px 12px 2px;
          font-size: 11px;
          color: #6f6f6f;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
        }

        .yt-sidebar-backdrop {
          display: none;
        }

        .yt-mobile-bottom-nav {
          display: none;
        }

        @media (max-width: 1024px) {
          .yt-sidebar {
            width: 72px;
            padding: 12px 8px;
          }

          .yt-sidebar-section-title,
          .yt-sidebar-footer {
            display: none;
          }

          .yt-sidebar-link {
            flex-direction: column;
            gap: 5px;
            padding: 12px 4px;
            justify-content: center;
          }

          .yt-sidebar-label {
            font-size: 10px;
          }
        }

        @media (max-width: 768px) {
          .yt-sidebar {
            width: 240px;
            padding: 12px;
            transform: translateX(-100%);
            z-index: 1100;
          }

          .yt-sidebar.mobile-open {
            transform: translateX(0);
          }

          .yt-sidebar.mobile-open .yt-sidebar-section-title,
          .yt-sidebar.mobile-open .yt-sidebar-footer {
            display: block;
          }

          .yt-sidebar.mobile-open .yt-sidebar-link {
            flex-direction: row;
            gap: 18px;
            padding: 10px 12px;
            justify-content: flex-start;
          }

          .yt-sidebar.mobile-open .yt-sidebar-label {
            font-size: 14px;
          }

          .yt-sidebar-backdrop {
            display: block;
            position: fixed;
            inset: 56px 0 0 0;
            background: rgba(0, 0, 0, 0.65);
            z-index: 1050;
          }

          .yt-mobile-bottom-nav {
            display: flex;
            align-items: center;
            justify-content: space-around;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            height: 58px;
            background: rgba(15, 15, 15, 0.96);
            backdrop-filter: blur(12px);
            border-top: 1px solid rgba(255, 255, 255, 0.09);
            z-index: 990;
          }

          .yt-mobile-tab {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            color: #aaaaaa;
            font-size: 10px;
            font-weight: 500;
            flex: 1;
            height: 100%;
          }

          .yt-mobile-tab.active {
            color: #f1f1f1;
          }

          .yt-mobile-plus {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            border: 1px solid rgba(255, 255, 255, 0.25);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #f1f1f1;
            background: #272727;
          }
        }
      `}</style>
    </>
  );
}

export default Sidebar;
