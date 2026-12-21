#!/usr/bin/env node
/**
 * Adds a player's screenshot to the community wall.
 *
 *   node scripts/community-add.js <image> --name "Discord name" --alt "What the shot shows" [--caption "..."]
 *
 * Only run this after the player has said the shot can be featured with their
 * name. It converts the image to media/community/<slug>.webp (1600px) and
 * <slug>-800.webp with ffmpeg, appends an entry to data/community-shots.json
 * with "permission": true, then you run `npm run build`.
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf(k);
  return i === -1 ? undefined : args[i + 1];
};
const src = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const name = opt("--name");
const alt = opt("--alt");
const caption = opt("--caption");

if (!src || !name || !alt) {
  console.error('Usage: node scripts/community-add.js <image> --name "Discord name" --alt "Description" [--caption "..."]');
  process.exit(1);
}

const slug =
  `${name}-${path.basename(src, path.extname(src))}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || `shot-${Date.now()}`;
const dir = path.join(ROOT, "media/community");
fs.mkdirSync(dir, { recursive: true });
for (const [w, suffix] of [[1600, ""], [800, "-800"]]) {
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", src,
    "-vf", `scale=${w}:-2:flags=lanczos`, "-quality", "82",
    path.join(dir, `${slug}${suffix}.webp`),
  ]);
}

const dataPath = path.join(ROOT, "data/community-shots.json");
const list = fs.existsSync(dataPath) ? JSON.parse(fs.readFileSync(dataPath, "utf8")) : [];
const entry = { image: `media/community/${slug}.webp`, name, alt, permission: true };
if (caption) entry.caption = caption;
list.unshift(entry);
fs.writeFileSync(dataPath, JSON.stringify(list, null, 2) + "\n");
console.log(`Added ${entry.image}. Run \`npm run build\` to update the homepage.`);
