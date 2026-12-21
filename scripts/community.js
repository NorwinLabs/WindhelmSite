#!/usr/bin/env node
/**
 * Renders the "Shot by our community" wall on the homepage from
 * data/community-shots.json. Runs as part of `npm run build`; it rewrites the
 * HTML between the community-shots markers in index.html.
 *
 * With no entries the wall shows an invitation to post screenshots in
 * Discord. Only entries with "permission": true are shown, so a shot is never
 * published unless its author agreed. Add shots with scripts/community-add.js.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data/community-shots.json");
const INDEX = path.join(ROOT, "index.html");
const START = "<!-- community-shots:start -->";
const END = "<!-- community-shots:end -->";
const DISCORD = "https://discord.gg/PgGA8Zsj4g";

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function load() {
  if (!fs.existsSync(DATA)) return [];
  const list = JSON.parse(fs.readFileSync(DATA, "utf8"));
  if (!Array.isArray(list)) throw new Error("data/community-shots.json must be an array");
  return list.filter((s) => {
    if (s.permission !== true) return false;
    for (const key of ["image", "name", "alt"]) {
      if (!s[key]) throw new Error(`community shot is missing "${key}": ${JSON.stringify(s)}`);
    }
    if (!fs.existsSync(path.join(ROOT, s.image))) throw new Error(`community shot image not found: ${s.image}`);
    return true;
  });
}

function render(shots) {
  const pad = "          ";
  if (!shots.length) {
    return `${pad}<div class="cs-empty">
${pad}  <p class="cs-empty-title">Your screenshot could be the first one here.</p>
${pad}  <ol class="cs-steps">
${pad}    <li>Play the free demo and take a screenshot you're proud of.</li>
${pad}    <li>Post it in our Discord and tell us we can feature it.</li>
${pad}    <li>We add the best ones to this wall, with your name on them.</li>
${pad}  </ol>
${pad}  <a class="dc-btn" href="${DISCORD}" target="_blank" rel="noopener noreferrer">Share yours in Discord</a>
${pad}</div>`;
  }
  const items = shots
    .map((s) => {
      const small = s.image.replace(/\.webp$/, "-800.webp");
      const hasSmall = small !== s.image && fs.existsSync(path.join(ROOT, small));
      const srcset = hasSmall ? ` srcset="${esc(small)} 800w, ${esc(s.image)} 1600w" sizes="(max-width: 768px) 100vw, 33vw"` : "";
      const caption = s.caption ? `<span class="cs-caption">${esc(s.caption)}</span>` : "";
      return `${pad}  <figure class="cs-shot">
${pad}    <img src="${esc(hasSmall ? small : s.image)}"${srcset} alt="${esc(s.alt)}" loading="lazy" decoding="async" width="1600" height="900" />
${pad}    <figcaption>${caption}<span class="cs-credit">Shot by ${esc(s.name)}</span></figcaption>
${pad}  </figure>`;
    })
    .join("\n");
  return `${pad}<div class="cs-grid">
${items}
${pad}</div>
${pad}<p class="cs-more">Got a better one? <a href="${DISCORD}" target="_blank" rel="noopener noreferrer">Post it in our Discord</a> and it could be next.</p>`;
}

function run() {
  const html = fs.readFileSync(INDEX, "utf8");
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a === -1 || b === -1) return;
  const next = html.slice(0, a + START.length) + "\n" + render(load()) + "\n          " + html.slice(b);
  if (next !== html) {
    fs.writeFileSync(INDEX, next);
    console.log("Rendered community screenshot wall");
  }
}

module.exports = { run };
if (require.main === module) run();
