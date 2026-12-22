import { build } from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await Promise.all([
  copyFile("index.html", "dist/index.html"),
  copyFile("styles.css", "dist/styles.css"),
  copyFile("cong-an-hieu.webp", "dist/cong-an-hieu.webp"),
  copyFile("_headers", "dist/_headers")
]);
await build({ entryPoints: ["app.js"], bundle: true, minify: true, outfile: "dist/app.js", platform: "browser", target: ["es2020"] });
