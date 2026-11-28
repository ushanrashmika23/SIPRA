require("dotenv").config();
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  return ResponseEntity.ok(res, "SIPRA Auth API is running", {
    timestamp: new Date().toISOString(),
  });
});

const teacherRoutes = require("./routes/teacherRoutes");
const ResponseEntity = require("./util/responseEntity");
app.use("/api/auth", authRoutes);
app.use("/api/teachers", teacherRoutes);

app.use((_req, res) => {
  return ResponseEntity.notFound(res, "Route not found");
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  return ResponseEntity.send(
    res,
    err.statusCode || 500,
    err.message || "Internal server error"
  );
});

if (require.main === module) {
  app.listen(PORT, (err) => {
    if (err) {
      console.error(`Failed to start server on port ${PORT}:`, err.message);
      process.exit(1);
    }
    console.log(`SIPRA backend listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
