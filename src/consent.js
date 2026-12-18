// Cookie consent + analytics loader, shared by every page.
//
// Google Analytics 4 (page views and traffic sources) and Microsoft Clarity
// (session replay and heatmaps) both set cookies, so neither is loaded until
// the visitor clicks Accept. A browser Global Privacy
// Control or Do Not Track signal counts as Decline and shows no banner.
// The choice is kept in localStorage; any element with [data-cookie-settings]
// reopens the banner so it can be changed later.
(function () {
  var KEY = "wh-consent";
  var CLARITY_ID = "r99n3cjmzk";
  // GA4 measurement ID ("G-XXXXXXXXXX"). Leave empty to keep GA4 switched off.
  var GA_ID = "";

  function read() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function write(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (e) {
      /* storage unavailable: the choice just won't persist */
    }
  }

  function optedOutBySignal() {
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  }

  function loadClarity() {
    if (window.__clarityLoaded) return;
    window.__clarityLoaded = true;
    (function (c, l, a, r, i, t, y) {
      c[a] =
        c[a] ||
        function () {
          (c[a].q = c[a].q || []).push(arguments);
        };
      t = l.createElement(r);
      t.async = 1;
      t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", CLARITY_ID);
  }

  function loadGA() {
    if (!GA_ID || window.__gaLoaded) return;
    window.__gaLoaded = true;
    window["ga-disable-" + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
    var t = document.createElement("script");
    t.async = true;
    t.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.appendChild(t);
  }

  function loadAnalytics() {
    loadGA();
    loadClarity();
  }

  function revokeAnalytics() {
    if (typeof window.clarity === "function") {
      window.clarity("consent", false); // clears Clarity's cookies
    }
    if (GA_ID) {
      // Stop GA4 sending anything more on this page, and remove its cookies.
      window["ga-disable-" + GA_ID] = true;
      var host = location.hostname.replace(/^www\./, "");
      document.cookie.split(";").forEach(function (c) {
        var name = c.split("=")[0].trim();
        if (name === "_ga" || name.indexOf("_ga_") === 0) {
          ["", "; domain=" + host, "; domain=." + host].forEach(function (d) {
            document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
          });
        }
      });
    }
  }

  var banner = null;

  function closeBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  function choose(value) {
    write(value);
    closeBanner();
    if (value === "granted") loadAnalytics();
    else revokeAnalytics();
  }

  function addStyles() {
    if (document.getElementById("wh-consent-style")) return;
    var s = document.createElement("style");
    s.id = "wh-consent-style";
    s.textContent =
      ".wh-consent{position:fixed;left:.75rem;bottom:.75rem;z-index:2147483000;max-width:20rem;" +
      "background:#0f152a;color:#c3cae3;border:1px solid rgba(255,255,255,.12);border-radius:14px;" +
      "padding:.75rem .9rem;box-shadow:0 10px 40px rgba(0,0,0,.5);font:13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
      ".wh-consent p{margin:0 0 .6rem;font:inherit;color:inherit;max-width:none}.wh-consent a{color:#9aa8ff;text-decoration:underline}" +
      ".wh-consent-actions{display:flex;gap:.6rem;flex-wrap:wrap}" +
      ".wh-consent button{font:inherit;font-weight:600;border-radius:10px;padding:.4rem .85rem;cursor:pointer;" +
      "border:1px solid #4f5bef;background:#4f5bef;color:#fff}" +
      ".wh-consent button.wh-secondary{background:transparent;color:#c3cae3;border-color:rgba(255,255,255,.25)}" +
      ".wh-consent button:focus-visible{outline:2px solid #9aa8ff;outline-offset:2px}" +
      "@media(max-width:520px){.wh-consent{left:.5rem;right:.5rem;bottom:.5rem;max-width:none;padding:.6rem .75rem}.wh-consent p{margin-bottom:.45rem}}";
    document.head.appendChild(s);
  }

  function showBanner() {
    if (banner) return;
    addStyles();
    banner = document.createElement("div");
    banner.className = "wh-consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie preferences");

    var p = document.createElement("p");
    p.appendChild(
      document.createTextNode(
        (GA_ID ? "We use Google Analytics and Microsoft Clarity" : "We use Microsoft Clarity analytics") +
          " (cookies) to see how visitors use the site. It only runs if you accept. ",
      ),
    );
    var link = document.createElement("a");
    link.href = "privacy.html";
    link.textContent = "Privacy policy";
    p.appendChild(link);
    banner.appendChild(p);

    var actions = document.createElement("div");
    actions.className = "wh-consent-actions";
    var accept = document.createElement("button");
    accept.type = "button";
    accept.textContent = "Accept analytics";
    accept.addEventListener("click", function () {
      choose("granted");
    });
    var decline = document.createElement("button");
    decline.type = "button";
    decline.className = "wh-secondary";
    decline.textContent = "Decline";
    decline.addEventListener("click", function () {
      choose("denied");
    });
    actions.appendChild(accept);
    actions.appendChild(decline);
    banner.appendChild(actions);
    document.body.appendChild(banner);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (t) {
      e.preventDefault();
      showBanner();
    }
  });

  function init() {
    var saved = read();
    if (saved === "granted") {
      loadAnalytics();
    } else if (saved !== "denied" && !optedOutBySignal()) {
      showBanner();
    }
  }

  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);
})();
