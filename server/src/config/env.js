import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, "../../../.env");
dotenv.config({ path: rootEnvPath });

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./dev.db";
}

export const env = {
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET || "",
  encryptionKey: process.env.ENCRYPTION_KEY || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
};

export function isGeminiConfigured() {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  return Boolean(key && key !== "your-gemini-api-key" && key !== "your_gemini_api_key");
}
