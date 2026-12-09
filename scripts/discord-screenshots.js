#!/usr/bin/env node
/**
 * Downloads image attachments (screenshots, clips' thumbnails, embeds) from a
 * Discord channel using a bot account, so they can be curated for the site.
 *
 * Setup (once):
 *   1. https://discord.com/developers/applications -> New Application -> Bot.
 *      Under "Privileged Gateway Intents" turn on MESSAGE CONTENT INTENT
 *      (without it Discord hides attachments on messages from other users).
 *   2. OAuth2 -> URL Generator: scope "bot", permissions "View Channels" and
 *      "Read Message History". Open the URL and add the bot to the server.
 *   3. Copy the bot token (Bot -> Reset Token). Never commit it.
 *
 * Usage:
 *   DISCORD_BOT_TOKEN=... node scripts/discord-screenshots.js --channel <id>
 *   DISCORD_BOT_TOKEN=... DISCORD_WEBHOOK_URL=... node scripts/discord-screenshots.js
 *     (the webhook URL is only used to look up which channel it posts to)
 *
 * Options:
 *   --channel <id>     Channel to read (or set DISCORD_CHANNEL_ID).
 *   --out <dir>        Output folder (default: discord-screenshots/, git-ignored).
 *   --limit <n>        Stop after scanning n messages (default: all history).
 *   --since <date>     Only messages on/after this date (YYYY-MM-DD).
 *   --webhook-only     Only messages posted by the webhook in DISCORD_WEBHOOK_URL.
 *   --dry-run          List what would be downloaded without saving anything.
 *
 * Already-downloaded files are skipped, so re-running only fetches new images.
 * A manifest.json next to the images records message link, author, date and
 * caption for each file.
 */

const fs = require("fs");
const path = require("path");

const API = "https://discord.com/api/v10";
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif)$/i;

function parseArgs(argv) {
  const opts = { out: "discord-screenshots", limit: Infinity };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--channel") opts.channel = next();
    else if (a === "--out") opts.out = next();
    else if (a === "--limit") opts.limit = Number(next());
    else if (a === "--since") opts.since = new Date(next());
    else if (a === "--webhook-only") opts.webhookOnly = true;
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a === "-h" || a === "--help") opts.help = true;
    else throw new Error(`Unknown option: ${a}`);
  }
  return opts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function discord(url, token, attempt = 0) {
  const res = await fetch(url, {
    headers: token
      ? { Authorization: `Bot ${token}`, "User-Agent": "DiscordBot (windhelm-site, 1.0)" }
      : { "User-Agent": "DiscordBot (windhelm-site, 1.0)" },
  });
  if (res.status === 429 && attempt < 5) {
    const body = await res.json().catch(() => ({}));
    await sleep(((body.retry_after || 1) * 1000) + 250);
    return discord(url, token, attempt + 1);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const hint = {
      401: "The bot token was rejected. Check DISCORD_BOT_TOKEN.",
      403: "The bot can't read this channel. Give it View Channels + Read Message History there.",
      404: "Channel not found, or the bot isn't in that server.",
    }[res.status];
    throw new Error(`Discord ${res.status} for ${url.replace(/webhooks\/\d+\/[^/?]+/, "webhooks/…")}${hint ? `\n  ${hint}` : ""}\n  ${text.slice(0, 200)}`);
  }
  return res.json();
}

function imagesIn(msg) {
  const found = [];
  for (const a of msg.attachments || []) {
    const isImage = (a.content_type || "").startsWith("image/") || IMAGE_EXT.test(a.filename || "");
    if (isImage) found.push({ url: a.url, name: a.filename, width: a.width, height: a.height });
  }
  for (const e of msg.embeds || []) {
    for (const img of [e.image, e.thumbnail]) {
      if (img && img.url && (IMAGE_EXT.test(new URL(img.url).pathname) || e.type === "image")) {
        found.push({ url: img.url, name: path.basename(new URL(img.url).pathname), width: img.width, height: img.height });
      }
    }
  }
  return found;
}

function safeName(s) {
  return s.replace(/[^\w.-]+/g, "_").replace(/_+/g, "_").slice(0, 80);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(fs.readFileSync(__filename, "utf8").split("*/")[0]);
    return;
  }
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new Error("Set DISCORD_BOT_TOKEN (see the setup notes at the top of this file).");

  let channel = opts.channel || process.env.DISCORD_CHANNEL_ID;
  let webhookId = null;
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (webhookUrl) {
    // A webhook's own URL is enough to read its channel and guild (no bot needed).
    const wh = await discord(webhookUrl.replace("/api/webhooks/", "/api/v10/webhooks/"), null);
    webhookId = wh.id;
    if (!channel) channel = wh.channel_id;
    console.log(`Webhook "${wh.name}" posts to channel ${wh.channel_id}`);
  }
  if (!channel) throw new Error("Pass --channel <id>, or set DISCORD_CHANNEL_ID or DISCORD_WEBHOOK_URL.");
  if (opts.webhookOnly && !webhookId) throw new Error("--webhook-only needs DISCORD_WEBHOOK_URL.");

  const out = path.resolve(opts.out);
  const manifestPath = path.join(out, "manifest.json");
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
  if (!opts.dryRun) fs.mkdirSync(out, { recursive: true });

  const info = await discord(`${API}/channels/${channel}`, token);
  console.log(`Scanning #${info.name || channel}…`);

  let before = null;
  let scanned = 0;
  let saved = 0;
  let skipped = 0;
  outer: while (scanned < opts.limit) {
    const page = await discord(
      `${API}/channels/${channel}/messages?limit=100${before ? `&before=${before}` : ""}`,
      token,
    );
    if (!page.length) break;
    for (const msg of page) {
      scanned++;
      before = msg.id;
      const when = new Date(msg.timestamp);
      if (opts.since && when < opts.since) break outer;
      if (opts.webhookOnly && msg.webhook_id !== webhookId) continue;
      const images = imagesIn(msg);
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const file = `${when.toISOString().slice(0, 10)}_${msg.id}_${i}_${safeName(img.name || "image.png")}`;
        if (manifest[file] && fs.existsSync(path.join(out, file))) {
          skipped++;
          continue;
        }
        if (opts.dryRun) {
          console.log(`  would save ${file}`);
          saved++;
          continue;
        }
        const res = await fetch(img.url);
        if (!res.ok) {
          console.warn(`  ! ${file}: HTTP ${res.status}`);
          continue;
        }
        fs.writeFileSync(path.join(out, file), Buffer.from(await res.arrayBuffer()));
        manifest[file] = {
          message: `https://discord.com/channels/${info.guild_id || "@me"}/${channel}/${msg.id}`,
          author: msg.author && (msg.author.global_name || msg.author.username),
          date: msg.timestamp,
          caption: (msg.content || "").slice(0, 300),
          width: img.width,
          height: img.height,
        };
        saved++;
        console.log(`  saved ${file}`);
      }
      if (scanned >= opts.limit) break;
    }
    if (page.length < 100) break;
  }

  if (!opts.dryRun) fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\nScanned ${scanned} messages: ${saved} image(s) ${opts.dryRun ? "found" : "saved"}, ${skipped} already present.`);
  if (!opts.dryRun && saved) console.log(`Output: ${out}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
