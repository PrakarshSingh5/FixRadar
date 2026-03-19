import "dotenv/config";
import express from "express";
import cors from "cors";
import webhookRoutes from "./routes/webhooks.js";
import errorRoutes from "./routes/errors.js";
import teamRoutes from "./routes/teams.js";
import { startWorker } from "./workers/analysisWorker.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: (origin, callback) => {
    // Allow any localhost port in development, or the configured FRONTEND_URL
    const allowed = process.env.FRONTEND_URL || 'http://localhost:3000'
    if (!origin || origin === allowed || /^http:\/\/localhost:\d+$/.test(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  }
}))
app.use(express.json());

// Raw body only for Sentry (needed for HMAC signature verification)
app.use("/webhooks/sentry", express.raw({ type: "application/json" }));

app.use("/webhooks", webhookRoutes);
app.use("/api/errors", errorRoutes);
app.use("/api/teams", teamRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`FixRadar backend running on http://localhost:${PORT}`);
  startWorker();
});
