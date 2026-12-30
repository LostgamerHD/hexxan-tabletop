import fs from "node:fs";
import path from "node:path";

function copy(source, destination) {
  fs.mkdirSync(path.dirname(destination), {
    recursive: true
  });

  fs.copyFileSync(source, destination);
  console.log(`Copied ${source} -> ${destination}`);
}

// Updated frontend files
const frontend = [
  "index.html",
  "atelier.html",
  "app.js",
  "battle.js",
  "duel-fx.js",
  "rules.js",
  "style.css",
  "fonts.css",
  "visual.css",
  "combat.css"
];

for (const file of frontend) {
  copy(file, `public/${file}`);
}

// Updated backend files
for (const file of [
  "worker.js",
  "seed.js",
  "starter-v07.js"
]) {
  copy(file, `src/${file}`);
}

// New 0.7 card artwork
for (const file of fs.readdirSync(".")) {
  if (/^hx07-.*\.webp$/i.test(file)) {
    copy(file, `public/assets/${file}`);
  }
}

// Generate deployment directory
fs.rmSync("dist", {
  recursive: true,
  force: true
});

fs.cpSync("public", "dist", {
  recursive: true
});

console.log("HEXXAN 0.7 build complete.");
