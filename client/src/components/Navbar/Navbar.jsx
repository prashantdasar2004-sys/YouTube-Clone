import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaYoutube, FaSearch, FaBell, FaPlus } from "react-icons/fa";
import { getMediaUrl } from "../../services/api";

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

  const token = localStorage.getItem("token");
  const user = getCurrentUser();

  const handleSearch = () => {
    if (!search.trim()) return;
    navigate(`/search/${encodeURIComponent(search.trim())}`);
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <nav className="navbar-container">
      {/* Left: Logo */}
      <Link to="/" className="navbar-logo">
        <FaYoutube color="red" size={34} />
        <span>YouTube</span>
      </Link>

      {/* Center: Search Bar */}
      <div className="search-wrapper">
        <input
          type="text"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="search-input"
        />
        <button onClick={handleSearch} className="search-button">
          <FaSearch />
        </button>
      </div >

      {/* Right: Actions */}
      <div className="navbar-actions">
        {token ? (
          <>
            <Link to="/upload" className="create-btn">
              <FaPlus /> Create
            </Link>

            <button className="icon-btn">
              <FaBell />
            </button>

            <Link to="/profile" className="profile-link">
              <img
                src={getMediaUrl(user?.profilePic) || DEFAULT_PROFILE}
                alt="profile"
                onError={(e) => { e.target.src = DEFAULT_PROFILE; }}
                className="profile-img"
              />
              <span className="username-text">{user?.username}</span>
            </Link>

            <button onClick={logout} className="logout-btn">
              Logout
            </button>
          </>
        ) : (
          <div className="guest-links">
            <Link to="/login" className="guest-link">Login</Link>
            <Link to="/signup" className="guest-link">Signup</Link>
          </div>
        )}
      </div>

      {/* Centralized CSS for complete responsive navbar */}
      <style>{`
        .navbar-container {
          height: 60px;
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 16px;
          background: #0f0f0f;
          border-bottom: 1px solid #272727;
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: 9999;
          backdrop-filter: blur(10px);
          box-sizing: border-box;
          gap: 10px;
        }
        .navbar-logo {
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          color: #fff;
          font-size: 20px;
          font-weight: bold;
          flex-shrink: 0;
        }
        .search-wrapper {
          display: flex;
          align-items: center;
          flex: 1;
          max-width: 500px;
          margin: 0 10px;
        }
        .search-input {
          width: 100%;
          padding: 8px 14px;
          border: 1px solid #303030;
          border-radius: 40px 0 0 40px;
          outline: none;
          background: #121212;
          color: #fff;
          font-size: 14px;
          box-sizing: border-box;
        }
        .search-button {
          padding: 8px 16px;
          border: 1px solid #303030;
          border-left: none;
          border-radius: 0 40px 40px 0;
          background: #222;
          color: #fff;
          cursor: pointer;
          flex-shrink: 0;
        }
        .navbar-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        .create-btn {
          color: #fff;
          background: #272727;
          padding: 8px 14px;
          border-radius: 999px;
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
        }
        .icon-btn {
          border: none;
          background: transparent;
          color: #fff;
          font-size: 18px;
          cursor: pointer;
          display: flex;
          align-items: center;
        }
        .profile-link {
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 8px;
          color: #fff;
        }
        .profile-img {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid #333;
        }
        .username-text {
          font-size: 13px;
        }
        .logout-btn {
          border: 1px solid rgba(255, 77, 77, 0.35);
          background: rgba(255, 77, 77, 0.12);
          color: #ff4d4d;
          padding: 7px 16px;
          border-radius: 999px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          transition: all 0.2s ease;
        }
        .logout-btn:hover {
          background: rgba(255, 77, 77, 0.25);
          border-color: rgba(255, 77, 77, 0.6);
        }
        .guest-links {
          display: flex;
          gap: 12px;
        }
        .guest-link {
          color: #fff;
          text-decoration: none;
          font-size: 13px;
        }

        /* MOBILE RESPONSIVENESS */
        @media (max-width: 768px) {
          .navbar-container {
            padding: 0 10px;
          }
          .username-text, .logout-btn {
            display: none;
          }
          .navbar-logo span {
            display: none;
          }
          .search-input {
            padding: 7px 10px;
            font-size: 13px;
          }
          .search-button {
            padding: 7px 12px;
          }
          .create-btn {
            padding: 8px;
            border-radius: 50%;
          }
          .create-btn span {
            display: none;
          }
        }

        @media (max-width: 480px) {
          .search-wrapper {
            margin: 0 5px;
          }
          .search-input {
            font-size: 12px;
          }
        }
      `}</style>

    </nav>
  );
}

export default Navbar;
