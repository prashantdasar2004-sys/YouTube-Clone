function Loader() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        width: "100%",
        background: "#0f0f0f",
        color: "#f1f1f1",
        gap: "16px",
      }}
    >
      <div
        style={{
          width: "42px",
          height: "42px",
          border: "3px solid rgba(255,255,255,0.12)",
          borderTopColor: "#ff0033",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p style={{ fontSize: "14px", fontWeight: "500", color: "#aaaaaa", margin: 0 }}>
        Loading...
      </p>
    </div>
  );
}

export default Loader;
