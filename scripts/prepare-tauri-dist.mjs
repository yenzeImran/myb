import { mkdir, writeFile } from "node:fs/promises";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
await mkdir("dist", { recursive: true });
await writeFile(
  "dist/index.html",
  `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${appUrl}"><title>SmallBiz</title></head><body><p>Loading <a href="${appUrl}">SmallBiz</a>...</p></body></html>\n`,
);
