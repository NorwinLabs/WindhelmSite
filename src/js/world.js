// world.html — lazy looping biome videos and the before/after slider.
(function () {
  var year = document.getElementById("copyright-year");
  if (year) year.textContent = new Date().getFullYear();

  // Looping clips: load when near the viewport, play only while visible.
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var still =
    (conn && conn.saveData) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var loops = document.querySelectorAll("video.w-loop[data-src]");
  if (!still && loops.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting) {
            if (!v.src) {
              v.src = v.getAttribute("data-src");
              v.preload = "auto";
            }
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else if (!v.paused) {
            v.pause();
          }
        });
      },
      { rootMargin: "200px 0px" },
    );
    loops.forEach(function (v) {
      io.observe(v);
    });
  }

  // Before / after comparison.
  var box = document.querySelector("[data-compare]");
  if (box) {
    var range = box.querySelector('input[type="range"]');
    var before = box.querySelector(".w-compare-before");
    var after = box.querySelector(".w-compare-after");
    var set = function () {
      box.style.setProperty("--pos", range.value + "%");
    };
    range.addEventListener("input", set);
    set();
    document.querySelectorAll(".w-compare-tabs button").forEach(function (btn, _, all) {
      btn.addEventListener("click", function () {
        all.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        before.src = btn.getAttribute("data-before");
        after.src = btn.getAttribute("data-after");
        range.value = 50;
        set();
      });
    });
  }
})();
