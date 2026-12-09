# Gameplay clips

Short, muted, looping MP4s used across index.html (hero reel, biome showcase,
feature rows, gallery, CTA band). MP4 loops are used instead of GIFs: they are
5–10x smaller at better quality and play like a GIF (`muted loop playsinline`).

All current clips are cut from `media/HeroVideoWorld.mp4` and `media/BGVideo.mp4`,
cropped below the "Beta / Work in Progress" watermark.

## Adding a new clip (e.g. a capture from the Unreal editor or a PIE session)

1. Record at 1080p or 720p, 30 fps, with no on-screen debug text.
2. Encode a 3–8 second loop plus a poster frame:

   ```sh
   ffmpeg -ss 0 -t 6 -i capture.mp4 -an -vf "scale=960:540:flags=lanczos" \
     -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart \
     media/clips/combat.mp4
   ffmpeg -ss 2 -i media/clips/combat.mp4 -frames:v 1 -c:v libwebp -quality 72 \
     media/clips/combat.webp
   ```

3. Use it:
   - **Feature row / anywhere:** swap `poster` and `data-src` on a
     `<video class="cine-loop" ...>`. script.js lazy-loads it and plays it only
     while it is on screen.
   - **Biome showcase:** copy a `.showcase-tab` button and set `data-src`,
     `data-poster`, `data-title`, `data-text`.
   - **Gallery:** copy a `.gallery-tile` with `data-lightbox-video`.

The Strategic Combat and Deep Character Development rows currently use
exploration footage; they are the best places for combat and character clips.
