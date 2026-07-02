const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const { searchTrends } = require("./src/routes/search");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 8000);

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post("/api/search", searchTrends);

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  res.status(status).json({ ok: false, error: message });
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Trend Intelligence Dashboard backend running on http://127.0.0.1:${port}`);
});
