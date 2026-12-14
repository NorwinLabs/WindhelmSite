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
