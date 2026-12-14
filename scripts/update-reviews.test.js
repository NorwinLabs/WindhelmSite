const test = require("node:test");
const assert = require("node:assert");
const { cleanReviewText, renderQuotes, replaceBetween } = require("./update-reviews.js");

test("cleanReviewText strips BBCode, links and extra whitespace", () => {
  assert.strictEqual(
    cleanReviewText("[b]Great[/b]   game!\n see https://x.y/z [url=a]here[/url]"),
    "Great game! see here",
  );
});

test("renderQuotes escapes text and renders nothing when empty", () => {
  assert.match(renderQuotes(null, []), /No reviews or press quotes yet/);
  const html = renderQuotes(
    { total: 10, positive: 9, summary: "Very Positive", reviews: [{ text: "<b>Fun</b>", hours: 1, id: "1" }] },
    [{ quote: "Wow", source: "Mag", url: "https://e.x/a" }],
  );
  assert.match(html, /&lt;b&gt;Fun&lt;\/b&gt;/);
  assert.match(html, /1 hr played/);
  assert.match(html, /90% positive/);
  assert.match(html, /cine-quote--press/);
});

test("replaceBetween is idempotent", () => {
  const src = "a\n<!-- REVIEWS:START -->\nold\n            <!-- REVIEWS:END -->\nb";
  const once = replaceBetween(src, "REVIEWS", "new");
  assert.strictEqual(replaceBetween(once, "REVIEWS", "new"), once);
  assert.throws(() => replaceBetween("x", "REVIEWS", "y"));
});
