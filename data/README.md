# data/

## press-quotes.json

Hand-curated press and creator quotes shown in the "What players are saying"
section of the homepage, next to real Steam reviews. Only add quotes that were
actually published. Each entry:

```json
[
  {
    "quote": "A gorgeous procedural world that begs to be explored.",
    "source": "Outlet or creator name",
    "url": "https://link-to-the-article-or-video"
  }
]
```

`url` is optional. After editing, run `node scripts/update-reviews.js` (or wait
for the scheduled "Update Blog From Steam News" workflow) to refresh index.html.

## community-shots.json

Player screenshots for the "Shot by our community" wall on the homepage. Only
add a shot after its author has said it can be featured with their name. The
easiest way is:

```sh
node scripts/community-add.js path/to/shot.png --name "Discord name" --alt "What the shot shows" --caption "Optional caption"
npm run build
```

That converts the image into `media/community/` and adds an entry like this:

```json
[
  {
    "image": "media/community/robin-sunset.webp",
    "name": "Robin",
    "alt": "The hero watching the sun set over the dune sea",
    "caption": "Sunset over the dunes",
    "permission": true
  }
]
```

Entries without `"permission": true` are ignored. To take a shot down, delete
its entry (and its files in `media/community/`) and run `npm run build`. While
the list is empty, the wall shows an invitation to post screenshots in Discord.
