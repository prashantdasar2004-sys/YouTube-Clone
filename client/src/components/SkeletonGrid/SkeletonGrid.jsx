function SkeletonGrid({ count = 8 }) {
  return (
    <div className="yt-grid">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            className="yt-skeleton"
            style={{
              width: "100%",
              aspectRatio: "16 / 9",
              borderRadius: "12px",
            }}
          />
          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <div
              className="yt-skeleton"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
              <div className="yt-skeleton" style={{ height: "14px", width: "90%", borderRadius: "6px" }} />
              <div className="yt-skeleton" style={{ height: "14px", width: "65%", borderRadius: "6px" }} />
              <div className="yt-skeleton" style={{ height: "12px", width: "45%", borderRadius: "6px" }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default SkeletonGrid;
