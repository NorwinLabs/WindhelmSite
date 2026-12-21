// play.html — browser demo page.
//
// The build URL lives on <main data-build-url="…"> in play.html. While it is
// empty the page shows "Coming soon". Once set, desktop browsers that can run
// WebAssembly + WebGL2 get a click-to-load player; everyone else gets a
// friendly "desktop only" panel that points to the Steam demo.

(function () {
  var year = document.getElementById("copyright-year");
  if (year) year.textContent = new Date().getFullYear();

  var main = document.getElementById("main");
  var stage = document.getElementById("play-stage");
  if (!main || !stage) return;

  var buildUrl = (main.getAttribute("data-build-url") || "").trim();
  var panels = {};
  stage.querySelectorAll(".play-panel").forEach(function (p) {
    panels[p.getAttribute("data-state")] = p;
  });
  var frameWrap = stage.querySelector(".play-frame");
  var iframe = document.getElementById("play-iframe");
  var toolbar = stage.querySelector(".play-toolbar");
  var bg = stage.querySelector(".play-stage-bg");

  function show(state) {
    Object.keys(panels).forEach(function (k) {
      panels[k].hidden = k !== state;
    });
  }

  // Respect reduced-motion / data-saver for the background reel.
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (
    bg &&
    ((conn && conn.saveData) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  ) {
    bg.removeAttribute("autoplay");
    bg.pause();
  }

  function unsupportedReason() {
    var touchOnly =
      window.matchMedia("(pointer: coarse)").matches &&
      !window.matchMedia("(any-pointer: fine)").matches;
    if (touchOnly || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      return "The browser demo needs a keyboard and mouse (or a controller) on a desktop or laptop. Open this page on your computer to play.";
    }
    if (typeof WebAssembly !== "object") {
      return "Your browser doesn't support WebAssembly. Try a recent version of Chrome, Edge or Firefox.";
    }
    try {
      var c = document.createElement("canvas");
      if (!c.getContext("webgl2")) {
        return "Your browser or graphics driver doesn't support WebGL 2. Try a recent Chrome, Edge or Firefox, and make sure hardware acceleration is turned on.";
      }
    } catch (e) {
      return "Your browser can't start 3D graphics. Try a recent Chrome, Edge or Firefox.";
    }
    return null;
  }

  if (!buildUrl) {
    show("soon");
  } else {
    var reason = unsupportedReason();
    if (reason) {
      var el = panels.unsupported.querySelector("[data-unsupported-reason]");
      if (el) el.textContent = reason;
      show("unsupported");
    } else {
      show("ready");
    }
  }

  var launch = document.getElementById("play-launch");
  if (launch) {
    launch.addEventListener("click", function () {
      if (!buildUrl) return;
      show(null);
      if (bg) {
        bg.pause();
        bg.hidden = true;
      }
      iframe.src = buildUrl;
      frameWrap.hidden = false;
      toolbar.hidden = false;
      iframe.focus();
    });
  }

  var fsBtn = document.getElementById("play-fullscreen");
  if (fsBtn) {
    fsBtn.addEventListener("click", function () {
      var req = stage.requestFullscreen || stage.webkitRequestFullscreen;
      if (req) req.call(stage);
      iframe.focus();
    });
  }

  var exitBtn = document.getElementById("play-exit");
  if (exitBtn) {
    exitBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen();
      iframe.src = "about:blank";
      frameWrap.hidden = true;
      toolbar.hidden = true;
      if (bg) {
        bg.hidden = false;
        bg.play().catch(function () {});
      }
      show("ready");
    });
  }
})();

// "Notify me" — same Buttondown list as the homepage newsletter form.
(function () {
  var ENDPOINT = "https://buttondown.com/api/emails/embed-subscribe/NorwinLabs";
  var form = document.getElementById("newsletter-form");
  var input = document.getElementById("newsletter-email");
  var msg = document.getElementById("newsletter-message");
  if (!(form && input && msg)) return;

  function say(text, ok) {
    msg.textContent = text;
    msg.className = "play-form-msg " + (ok ? "is-ok" : "is-err");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = input.value.trim();
    if (!email || !input.checkValidity()) {
      say("Please enter a valid email address.", false);
      input.focus();
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Sending…";
    fetch(ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      body: new URLSearchParams({ email: email, embed: "1" }),
    })
      .then(function () {
        say("You're on the list! Check your inbox to confirm.", true);
        var nudge = document.querySelector("[data-dc-nudge]");
        if (nudge) nudge.hidden = false;
        input.value = "";
      })
      .catch(function () {
        say("Something went wrong. Please try again in a moment.", false);
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
  });
})();
