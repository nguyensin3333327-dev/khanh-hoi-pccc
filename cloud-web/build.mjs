import { build } from "esbuild";
import { mkdir, copyFile, rm } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await Promise.all(["dist/app.js", "dist/styles.css"].map((file) => rm(file, { force: true })));
await Promise.all([
  copyFile("index.html", "dist/index.html"),
  copyFile("styles.css", "dist/cloud-styles.css"),
  copyFile("node_modules/leaflet/dist/leaflet.css", "dist/cloud-leaflet.css"),
  copyFile("cong-an-hieu.webp", "dist/cong-an-hieu.webp"),
  copyFile("_headers", "dist/_headers"),
  copyFile("legacy-sw-migration.js", "dist/legacy-sw-migration.js")
]);
await build({
  entryPoints: ["app.js"], bundle: true, minify: true, outfile: "dist/cloud-app.js",
  platform: "browser", target: ["es2020"],
  define: { __GEOAPIFY_BROWSER_KEY__: JSON.stringify(process.env.GEOAPIFY_BROWSER_KEY || "") }
});
