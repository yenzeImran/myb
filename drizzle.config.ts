import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env" });
config(); // fallback to .env

const url = process.env.TURSO_DATABASE_URL;

if (!url) {
  throw new Error(
    "TURSO_DATABASE_URL is not set. Add it to .env.local:\n" +
    '  TURSO_DATABASE_URL="file:local.db"\n'
  );
}

const authToken = process.env.TURSO_AUTH_TOKEN;

// Build dbCredentials, omitting authToken entirely when empty
const dbCredentials = authToken && authToken.trim() !== ""
  ? { url, authToken }
  : { url };

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "turso",
  dbCredentials,
});