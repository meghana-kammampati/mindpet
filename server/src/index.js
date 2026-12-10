import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { env, isGeminiConfigured } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import moodRoutes from "./routes/mood.js";
import journalRoutes from "./routes/journal.js";
import companionRoutes from "./routes/companion.js";
import activitiesRoutes from "./routes/activities.js";
import habitsRoutes from "./routes/habits.js";
import petRoutes from "./routes/pet.js";
import insightsRoutes from "./routes/insights.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const isProd = process.env.NODE_ENV === "production";

app.use(
  cors({
    origin: isProd
      ? env.clientUrl && env.clientUrl !== "http://localhost:5173"
        ? [env.clientUrl]
        : true
      : [env.clientUrl, "http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "mindpet-api",
    mode: isProd ? "production" : "development",
    aiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/mood", moodRoutes);
app.use("/api/journal", journalRoutes);
app.use("/api/companion", companionRoutes);
app.use("/api/activities", activitiesRoutes);
app.use("/api/habits", habitsRoutes);
app.use("/api/pet", petRoutes);
app.use("/api/insights", insightsRoutes);

app.use("/api/*", (req, res) => {
  res.status(404).json({ error: "API route not found" });
});

if (isProd) {
  const clientDistPath = path.resolve(__dirname, "../../client/dist");
  app.use(express.static(clientDistPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

app.listen(env.port, () => {
  console.log(
    `MindPet ${isProd ? "production" : "API"} server running on http://localhost:${env.port}`
  );
  if (!isGeminiConfigured()) {
    console.warn(
      "[MindPet] GEMINI_API_KEY is not configured in .env — AI endpoints will return HTTP 503 until added."
    );
  }
});
