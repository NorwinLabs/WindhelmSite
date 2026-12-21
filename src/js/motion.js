// Shared "Pause motion" control for pages with looping background video.
//
// Pauses every looping or autoplaying video and stops decorative CSS
// animations (ticker, Ken Burns, pulses). The choice is remembered, and it
// starts paused when the system asks for reduced motion. Videos the visitor
// starts on purpose (the trailer) are left alone.
(function () {
  var KEY = "wh-motion";
  var root = document.documentElement;

  function saved() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }
  function save(v) {
    try {
      localStorage.setItem(KEY, v);
    } catch (e) {
      /* the choice just won't persist */
    }
  }

  var prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var paused = saved() ? saved() === "paused" : prefersReduce;

  function isBackground(v) {
    // The biome showcase advances clip to clip instead of looping, but it is
    // background motion too.
    return v.loop || v.hasAttribute("autoplay") || v.classList.contains("showcase-video");
  }

  function apply() {
    root.classList.toggle("motion-paused", paused);
    document.querySelectorAll("video").forEach(function (v) {
      if (!isBackground(v)) return;
      if (paused) v.pause();
      else if (v.src || v.currentSrc || v.querySelector("source")) {
        var r = v.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) v.play().catch(function () {});
      }
    });
    if (btn) {
      btn.setAttribute("aria-pressed", paused ? "true" : "false");
      label.textContent = paused ? "Play motion" : "Pause motion";
      icon.innerHTML = paused
        ? '<path d="M8 5v14l11-7z"/>'
        : '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>';
    }
  }

  // Stop background videos that other scripts start while paused.
  document.addEventListener(
    "play",
    function (e) {
      var v = e.target;
      if (paused && v.tagName === "VIDEO" && isBackground(v)) v.pause();
    },
    true,
  );

  var style = document.createElement("style");
  style.textContent =
    ".motion-paused *,.motion-paused *::before,.motion-paused *::after{animation:none!important}" +
    ".wh-motion{position:fixed;left:1rem;bottom:1rem;z-index:900;display:inline-flex;align-items:center;gap:.45rem;" +
    "margin-bottom:var(--wh-consent-h,0px);padding:.5rem .85rem;min-height:40px;border-radius:999px;cursor:pointer;" +
    "font:600 12px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;" +
    "color:#f7d996;background:rgba(10,11,16,.85);border:1px solid rgba(232,180,90,.35);backdrop-filter:blur(8px)}" +
    ".wh-motion:hover{border-color:#e8b45a}.wh-motion:focus-visible{outline:2px solid #e8b45a;outline-offset:3px}" +
    "@media(max-width:768px){.wh-motion span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}" +
    ".wh-motion{padding:.55rem;min-width:40px;justify-content:center}}";
  document.head.appendChild(style);

  var btn, label, icon;
  function build() {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wh-motion";
    btn.title = "Pause or play background video and animation";
    icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("width", "14");
    icon.setAttribute("height", "14");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "currentColor");
    icon.setAttribute("aria-hidden", "true");
    label = document.createElement("span");
    btn.appendChild(icon);
    btn.appendChild(label);
    btn.addEventListener("click", function () {
      paused = !paused;
      save(paused ? "paused" : "playing");
      apply();
    });
    document.body.appendChild(btn);
    apply();
  }

  root.classList.toggle("motion-paused", paused);
  if (document.body) build();
  else document.addEventListener("DOMContentLoaded", build);
})();
