require("dotenv").config();
const app = require("./app"); 
const connectDB = require("./config/db");

// DB Connection
connectDB();

const PORT = process.env.PORT || 5000;

if (app && typeof app.listen === "function") {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
  server.timeout = 900000; // 15 min timeout for large uploads
} else {
  console.error("FATAL ERROR: The 'app' object was not imported correctly.");
  process.exit(1);
}


