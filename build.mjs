import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const files = [
  "index.html",
  "app.js",
  "style.css",
  "starter-v07.js"
];

for (const file of files) {
  const source = path.join(root, file);

  if (fs.existsSync(source)) {
    fs.copyFileSync(source, path.join(dist, file));
    console.log(`Copied ${file}`);
  }
}

if (!fs.existsSync(path.join(dist, "index.html"))) {
  throw new Error("Missing index.html");
}

console.log("Hexxan frontend build complete.");
