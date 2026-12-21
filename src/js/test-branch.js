// test-branch.html — copy-to-clipboard for the access code, footer year.
(function () {
  var year = document.getElementById("copyright-year");
  if (year) year.textContent = new Date().getFullYear();

  var status = document.querySelector(".tb-copied");
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = document.querySelector(btn.getAttribute("data-copy"));
      if (!src) return;
      var text = src.textContent.trim();
      var done = function (ok) {
        if (status) status.textContent = ok ? "Copied. Paste it into Steam in step 3." : "Copy failed. Select the code and copy it by hand.";
        var nudge = document.querySelector("[data-dc-nudge]");
        if (nudge) nudge.hidden = false;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        var range = document.createRange();
        range.selectNodeContents(src);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        try { done(document.execCommand("copy")); } catch (e) { done(false); }
        sel.removeAllRanges();
      }
    });
  });
})();
