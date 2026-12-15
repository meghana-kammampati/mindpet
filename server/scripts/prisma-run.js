import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, "../../.env");
dotenv.config({ path: rootEnvPath });

const args = process.argv.slice(2);
if (args[0] === "generate" && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"))) {
  process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/postgres";
}
const prismaBin = path.resolve(
  __dirname,
  "../node_modules/.bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

const result = spawnSync(prismaBin, args, {
  stdio: "inherit",
  cwd: path.resolve(__dirname, ".."),
  env: process.env,
  shell: process.platform === "win32",
});

process.exit(result.status ?? 1);
