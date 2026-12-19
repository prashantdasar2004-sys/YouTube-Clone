import { Link } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { getMediaUrl, isVideoUrl } from "../../services/api";
import { formatViews, timeAgo } from "../../utils/format";

const DEFAULT_THUMBNAIL =
  "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1000";
const DEFAULT_PROFILE = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

function VideoCard({ video }) {
  const rawThumb = video?.thumbnail?.trim() || video?.videoUrl?.trim() || "";
  const thumbnail = rawThumb ? getMediaUrl(rawThumb) : DEFAULT_THUMBNAIL;
  const isVideoPreview = isVideoUrl(rawThumb);
  const profilePic = video?.userId?.profilePic
    ? getMediaUrl(video.userId.profilePic)
    : DEFAULT_PROFILE;

  const channelName =
    video?.userId?.fullName || video?.userId?.username || "Unknown Channel";
  const initialLetter = channelName.charAt(0).toUpperCase();

  return (
    <Link to={`/video/${video._id}`} className="yt-video-card">
      {/* 16:9 Thumbnail */}
      <div className="yt-thumb-wrap">
        {isVideoPreview ? (
          <video
            src={thumbnail}
            muted
            preload="metadata"
            playsInline
            className="yt-thumb-media"
          />
        ) : (
          <img
            src={thumbnail}
            alt={video.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_THUMBNAIL;
            }}
            className="yt-thumb-media"
          />
        )}

        <div className="yt-thumb-hover-overlay">
          <span className="yt-play-badge">
            <FaPlay size={12} />
          </span>
        </div>

        {video.type === "short" && (
          <span className="yt-short-badge">
            <FaPlay size={9} /> SHORT
          </span>
        )}

        {video.category && video.category !== "All" && (
          <span className="yt-category-badge">{video.category}</span>
        )}

        {video.duration && (
          <span className="yt-duration-badge">{video.duration}</span>
        )}
      </div>

      {/* Details Row */}
      <div className="yt-card-body">
        {video?.userId?.profilePic ? (
          <img
            src={profilePic}
            alt={channelName}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_PROFILE;
            }}
            className="yt-card-avatar"
          />
        ) : (
          <span className="yt-card-avatar-fallback">{initialLetter}</span>
        )}

        <div className="yt-card-meta">
          <h3 className="yt-card-title truncate-2">{video.title}</h3>
          <p className="yt-card-channel">{channelName}</p>
          <p className="yt-card-stats">
            {formatViews(video.views)} views
            {video.createdAt ? ` • ${timeAgo(video.createdAt)}` : ""}
          </p>
        </div>
      </div>

      <style>{`
        .yt-video-card {
          display: flex;
          flex-direction: column;
          gap: 12px;
          color: #f1f1f1;
          cursor: pointer;
        }

        .yt-thumb-wrap {
          width: 100%;
          aspect-ratio: 16 / 9;
          border-radius: 12px;
          overflow: hidden;
          background: #181818;
          position: relative;
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .yt-thumb-media {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.25s ease;
        }

        .yt-video-card:hover .yt-thumb-media {
          transform: scale(1.03);
        }

        .yt-thumb-hover-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.45), transparent 50%);
          opacity: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: opacity 0.2s ease;
          pointer-events: none;
        }

        .yt-video-card:hover .yt-thumb-hover-overlay {
          opacity: 1;
        }

        .yt-play-badge {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: rgba(15, 15, 15, 0.85);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding-left: 2px;
        }

        .yt-short-badge {
          position: absolute;
          top: 8px;
          left: 8px;
          background: rgba(255, 0, 51, 0.92);
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
          letter-spacing: 0.5px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .yt-category-badge {
          position: absolute;
          top: 8px;
          right: 8px;
          background: rgba(15, 15, 15, 0.78);
          backdrop-filter: blur(6px);
          color: #f1f1f1;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .yt-duration-badge {
          position: absolute;
          bottom: 8px;
          right: 8px;
          background: rgba(0, 0, 0, 0.85);
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .yt-card-body {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .yt-card-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          object-fit: cover;
          border: 1px solid rgba(255, 255, 255, 0.12);
          flex-shrink: 0;
          margin-top: 2px;
        }

        .yt-card-avatar-fallback {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: linear-gradient(135deg, #ff0033, #a80022);
          color: #fff;
          font-size: 14px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .yt-card-meta {
          flex: 1;
          min-width: 0;
        }

        .yt-card-title {
          margin: 0;
          font-size: 15px;
          font-weight: 600;
          line-height: 1.38;
          color: #f1f1f1;
        }

        .yt-video-card:hover .yt-card-title {
          color: #ffffff;
        }

        .yt-card-channel {
          margin: 5px 0 0;
          color: #aaaaaa;
          font-size: 13px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .yt-video-card:hover .yt-card-channel {
          color: #d4d4d4;
        }

        .yt-card-stats {
          margin: 2px 0 0;
          color: #aaaaaa;
          font-size: 12.5px;
        }
      `}</style>
    </Link>
  );
}

export default VideoCard;
