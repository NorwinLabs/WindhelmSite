#!/usr/bin/env node
/**
 * Refreshes the "What players are saying" block in index.html with:
 *
 *   - the Steam review summary and a few real, positive player reviews
 *   - press quotes from data/press-quotes.json (hand-curated)
 *
 * Like update-blog.js this runs server-side on a schedule
 * (.github/workflows/update-blog.yml) because Steam's API sends no CORS
 * headers. The block is only rewritten when Steam answers, so an outage
 * never wipes what is already on the page. Nothing is invented: with no
 * reviews and no press quotes the block renders empty and stays hidden.
 *
 * Run manually with `node scripts/update-reviews.js`.
 */

const fs = require("fs");
const path = require("path");

const STEAM_APP_ID = "2171040";
const MAX_REVIEWS = 3;
const ROOT = path.join(__dirname, "..");
const INDEX_HTML = path.join(ROOT, "index.html");
const PRESS_JSON = path.join(ROOT, "data", "press-quotes.json");

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const IND = "            ";

function replaceBetween(html, name, inner) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const a = html.indexOf(start);
  const b = html.indexOf(end);
  if (a === -1 || b === -1 || b < a) throw new Error(`Missing ${name} markers in index.html`);
  return html.slice(0, a + start.length) + "\n" + inner + "\n" + IND + html.slice(b);
}

async function getJson(url) {
  const resp = await fetch(url, {
    headers: { "User-Agent": "windhelm.dev site updater", Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) throw new Error(`${url} -> HTTP ${resp.status}`);
  return resp.json();
}

const fmt = (n) => Number(n).toLocaleString("en-US");

// ---------- Steam reviews ----------
async function steamAppIds() {
  // The demo has its own app id; reviews may live on either.
  const ids = [STEAM_APP_ID];
  try {
    const d = await getJson(`https://store.steampowered.com/api/appdetails?appids=${STEAM_APP_ID}&filters=demos`);
    const demos = d?.[STEAM_APP_ID]?.data?.demos || [];
    for (const demo of demos) if (demo.appid) ids.push(String(demo.appid));
  } catch (e) {
    console.warn("Could not look up demo app id:", e.message);
  }
  return ids;
}

function cleanReviewText(s) {
  return String(s)
    .replace(/\[\/?[a-z0-9*]+(?:=[^\]]*)?\]/gi, "") // BBCode
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function steamReviews() {
  const ids = await steamAppIds();
  let total = 0;
  let positive = 0;
  let summary = "";
  const picks = [];
  let anyOk = false;
  for (const id of ids) {
    let d;
    try {
      d = await getJson(
        `https://store.steampowered.com/appreviews/${id}?json=1&filter=all&language=english&purchase_type=all&num_per_page=100`,
      );
    } catch (e) {
      console.warn(`Steam reviews for ${id} failed:`, e.message);
      continue;
    }
    if (d.success !== 1) continue;
    anyOk = true;
    const q = d.query_summary || {};
    total += q.total_reviews || 0;
    positive += q.total_positive || 0;
    if (id === STEAM_APP_ID && q.review_score_desc && q.total_reviews) summary = q.review_score_desc;
    for (const r of d.reviews || []) {
      if (!r.voted_up) continue;
      const text = cleanReviewText(r.review);
      if (text.length < 40 || text.length > 320) continue;
      picks.push({
        text,
        hours: Math.round((r.author?.playtime_at_review || r.author?.playtime_forever || 0) / 60),
        helpful: r.votes_up || 0,
        id,
      });
    }
  }
  if (!anyOk) throw new Error("No Steam review endpoint answered");
  picks.sort((a, b) => b.helpful - a.helpful || b.text.length - a.text.length);
  return { total, positive, summary, reviews: picks.slice(0, MAX_REVIEWS) };
}

// ---------- Press ----------
function pressQuotes() {
  try {
    const list = JSON.parse(fs.readFileSync(PRESS_JSON, "utf8"));
    return Array.isArray(list) ? list.filter((q) => q && q.quote && q.source) : [];
  } catch {
    return [];
  }
}

// ---------- Render ----------

function renderQuotes(steam, press) {
  const cards = [];
  for (const p of press) {
    const src = p.url
      ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.source)}</a>`
      : escapeHtml(p.source);
    cards.push(
      `${IND}  <figure class="cine-quote cine-quote--press"><blockquote>“${escapeHtml(p.quote)}”</blockquote><figcaption>${src}</figcaption></figure>`,
    );
  }
  for (const r of steam?.reviews || []) {
    const hrs = r.hours ? ` · ${r.hours} hr${r.hours === 1 ? "" : "s"} played` : "";
    cards.push(
      `${IND}  <figure class="cine-quote"><blockquote>“${escapeHtml(r.text)}”</blockquote><figcaption><a href="https://store.steampowered.com/app/${r.id}/#app_reviews_hash" target="_blank" rel="noopener noreferrer">Steam review</a>${hrs}</figcaption></figure>`,
    );
  }
  const head =
    steam && steam.total
      ? `${IND}<p class="cine-review-summary"><strong>${escapeHtml(steam.summary || "Player reviews")}</strong> · ${fmt(steam.total)} Steam review${steam.total === 1 ? "" : "s"}, ${Math.round((steam.positive / steam.total) * 100)}% positive</p>`
      : "";
  if (!cards.length && !head) return `${IND}<!-- No reviews or press quotes yet. -->`;
  return [head, `${IND}<div class="cine-quotes" data-has-quotes>`, ...cards, `${IND}</div>`]
    .filter(Boolean)
    .join("\n");
}

async function main() {
  let html = fs.readFileSync(INDEX_HTML, "utf8");
  const before = html;

  const press = pressQuotes();
  let steam = null;
  try {
    steam = await steamReviews();
    console.log(`Steam: ${steam.total} reviews, ${steam.reviews.length} quotes picked`);
  } catch (e) {
    console.warn("Steam reviews not updated:", e.message);
  }
  // Rewrite quotes when Steam answered, or when there is press to show and
  // nothing has been rendered yet.
  if (steam || (press.length && !/data-has-quotes/.test(html))) {
    html = replaceBetween(html, "REVIEWS", renderQuotes(steam, press));
  }

  if (html !== before) {
    fs.writeFileSync(INDEX_HTML, html);
    console.log("index.html updated.");
  } else {
    console.log("No changes.");
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { cleanReviewText, renderQuotes, replaceBetween };
