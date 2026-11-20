/* Paper Desk theme. Renders the project ledger from PROJECTS, plus nav, reveals, copy email. */
(function () {
  "use strict";

  var EMAIL = "e.luis.pelaez@gmail.com";
  var BASE = "../../";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hasIO = "IntersectionObserver" in window;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) {
    var i = el("i", "ph " + name);
    i.setAttribute("aria-hidden", "true");
    return i;
  }
  function src(path) { return /^(https?:)?\/\//.test(path) || path.charAt(0) === "/" ? path : BASE + path; }
  function pad(n) { return n < 10 ? "0" + n : String(n); }

  /* ---------- footer year ---------- */
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- hero entrance ---------- */
  var hero = $("#hero");
  if (hero) requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("in"); }); });

  /* ---------- reveal once ---------- */
  function observeReveals(root) {
    var items = $$(".reveal:not(.in)", root);
    if (!hasIO) { items.forEach(function (n) { n.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ---------- tagline: words light up one by one ---------- */
  (function tagline() {
    var p = $("#tagline");
    if (!p) return;
    var accent = { maintain: 1, build: 1, automate: 1 };
    var words = p.textContent.trim().split(/\s+/);
    p.textContent = "";
    var spans = words.map(function (w, i) {
      var s = el("span", "w", w);
      if (accent[w.toLowerCase().replace(/[^a-z]/g, "")]) s.className += " acc";
      p.appendChild(s);
      if (i < words.length - 1) p.appendChild(document.createTextNode(" "));
      return s;
    });
    if (!hasIO || reduce.matches) { spans.forEach(function (s) { s.classList.add("lit"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("lit"); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -35% 0px" });
    spans.forEach(function (s) { io.observe(s); });
  })();

  /* ---------- nav ---------- */
  (function nav() {
    var header = $(".nav");
    var toggle = $(".nav-toggle");
    if (!header || !toggle) return;
    var inertTargets = [$("#main"), $(".footer")];

    function setOpen(open, returnFocus) {
      header.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      inertTargets.forEach(function (t) { if (t) { if (open) t.setAttribute("inert", ""); else t.removeAttribute("inert"); } });
      if (!open && returnFocus) toggle.focus();
    }
    toggle.addEventListener("click", function () { setOpen(!header.classList.contains("is-open")); });
    $$(".menu-link").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-open")) setOpen(false, true);
    });
    window.matchMedia("(min-width: 768px)").addEventListener("change", function (m) { if (m.matches) setOpen(false); });

    // scroll spy, current section gets aria-current
    var links = $$(".nav-link, .menu-link");
    var ids = ["projects", "expertise", "about", "contact"];
    function mark(id) {
      links.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }
    if (hasIO) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) mark(e.target.id);
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      ids.forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
      var hs = document.getElementById("hero"), ts = $(".tagline-sec");
      [hs, ts].forEach(function (s) {
        if (!s) return;
        new IntersectionObserver(function (en) { if (en[0].isIntersecting) mark(""); }, { rootMargin: "-45% 0px -50% 0px" }).observe(s);
      });
    }
  })();

  /* ---------- copy email ---------- */
  (function copy() {
    var status = $("#copy-status");
    var buttons = $$("[data-copy-email]");
    var timer;
    function fallback() {
      var ta = el("textarea");
      ta.value = EMAIL; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    function done(ok) {
      var msg = ok ? "Email copied to clipboard." : "Could not copy. The address is " + EMAIL + ".";
      if (status) status.textContent = msg;
      buttons.forEach(function (b) {
        var l = $("[data-copy-label]", b);
        if (l) l.textContent = ok ? "Copied" : "Copy failed";
      });
      clearTimeout(timer);
      timer = setTimeout(function () {
        buttons.forEach(function (b) { var l = $("[data-copy-label]", b); if (l) l.textContent = "Copy email"; });
        if (status) status.textContent = "";
      }, 2400);
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(EMAIL).then(function () { done(true); }, function () { done(fallback()); });
        } else { done(fallback()); }
      });
    });
  })();

  /* ---------- project ledger ---------- */
  (function ledger() {
    var list = $("#ledger");
    var filtersEl = $("#filters");
    var countEl = $("#ledger-count");
    if (!list || typeof PROJECTS === "undefined") return;

    var CATS = [
      { id: "all", label: "All" },
      { id: "fullstack", label: "Full Stack" },
      { id: "automation", label: "Automation" },
      { id: "games", label: "Games" }
    ];
    var ROT = [-2, 1.5, -1, 2, -1.5, 1];
    var peek = $("#peek");
    var peekImg = peek ? $("img", peek) : null;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    var openRow = null;

    /* build rows */
    PROJECTS.forEach(function (p, idx) {
      var li = el("li", "row reveal");
      li.dataset.cat = p.category;
      li.style.setProperty("--d", Math.min(idx * 40, 400) + "ms");

      var h = el("h3", "row-h");
      var btn = el("button", "row-btn");
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      btn.id = "row-btn-" + idx;
      btn.setAttribute("aria-controls", "row-panel-" + idx);
      var num = el("span", "row-num mono caption-3", pad(idx + 1));
      var title = el("span", "row-title", p.title);
      var stamp = el("span", "stamp mono caption-3", p.categoryLabel);
      stamp.style.setProperty("--rot", ROT[idx % ROT.length] + "deg");
      btn.appendChild(num); btn.appendChild(title); btn.appendChild(stamp); btn.appendChild(icon("ph-plus row-icon"));
      h.appendChild(btn); li.appendChild(h);

      var panel = el("div", "panel");
      panel.id = "row-panel-" + idx;
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", btn.id);
      panel.hidden = true;
      li.appendChild(panel);

      // lazy poster for the hover thumbnail
      var poster = null;
      if (p.media && p.media.type === "video" && p.media.poster) poster = p.media.poster;
      else if (p.media && p.media.type === "image") poster = p.media.src;
      li._poster = poster;
      li._data = p;
      li._built = false;
      list.appendChild(li);

      btn.addEventListener("click", function () { toggle(li); });
      btn.addEventListener("mouseenter", function (e) { showPeek(li, e); });
      btn.addEventListener("mouseleave", hidePeek);
      btn.addEventListener("focus", hidePeek);
    });

    function buildPanel(li) {
      if (li._built) return;
      li._built = true;
      var p = li._data;
      var panel = $(".panel", li);
      var inner = el("div", "panel-in");

      if (p.media && p.media.type !== "none") {
        var m = el("div", "panel-media");
        if (p.media.type === "video") {
          var v = document.createElement("video");
          v.preload = "none";
          v.playsInline = true;
          if (p.media.poster) v.poster = src(p.media.poster);
          v.src = src(p.media.src);
          v.setAttribute("aria-label", p.title + " demo video");
          var pb = el("button", "play");
          pb.type = "button";
          pb.setAttribute("aria-label", "Play video: " + p.title);
          pb.appendChild(icon("ph-play"));
          pb.addEventListener("click", function () {
            v.controls = true;
            pb.hidden = true;
            var r = v.play();
            if (r && r.catch) r.catch(function () { pb.hidden = false; });
          });
          v.addEventListener("pause", function () { if (v.currentTime === 0) { v.controls = false; pb.hidden = false; } });
          m.appendChild(v); m.appendChild(pb);
        } else {
          var im = document.createElement("img");
          im.src = src(p.media.src);
          im.alt = p.media.alt || "";
          im.loading = "lazy";
          im.decoding = "async";
          m.appendChild(im);
        }
        inner.appendChild(m);
      }

      var t = el("div", "panel-text");
      if (p.description) t.appendChild(el("p", "desc body-3", p.description));
      if (p.highlights && p.highlights.length) {
        var dl = el("dl", "hl");
        p.highlights.forEach(function (hItem) {
          var d = el("div");
          d.appendChild(el("dt", "mono caption-3", hItem.label));
          d.appendChild(el("dd", "body-4", hItem.text));
          dl.appendChild(d);
        });
        t.appendChild(dl);
      }
      if (p.tech && p.tech.length) {
        var ul = el("ul", "chips");
        ul.setAttribute("aria-label", "Technology used");
        p.tech.forEach(function (x) { ul.appendChild(el("li", null, x)); });
        t.appendChild(ul);
      }
      if (p.links && p.links.length) {
        var lw = el("div", "panel-links");
        p.links.forEach(function (l) {
          var a = el("a", "btn btn-ghost button-sm");
          a.href = l.href; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.appendChild(icon(/github/i.test(l.href) ? "ph-github-logo" : "ph-arrow-up-right"));
          a.appendChild(document.createTextNode(l.label));
          a.appendChild(el("span", "visually-hidden", " for " + p.title + " (opens in a new tab)"));
          lw.appendChild(a);
        });
        t.appendChild(lw);
      }
      inner.appendChild(t);
      panel.appendChild(inner);
    }

    function setOpen(li, open) {
      var btn = $(".row-btn", li);
      var panel = $(".panel", li);
      if (open) buildPanel(li);
      btn.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      if (!open) {
        $$("video", panel).forEach(function (v) { v.pause(); });
      }
    }
    function toggle(li) {
      var willOpen = li !== openRow;
      if (openRow) setOpen(openRow, false);
      openRow = willOpen ? li : null;
      if (willOpen) {
        setOpen(li, true);
        hidePeek();
        requestAnimationFrame(function () {
          var r = li.getBoundingClientRect();
          if (r.top < 88 || r.bottom > window.innerHeight) {
            li.scrollIntoView({ block: "nearest", behavior: reduce.matches ? "auto" : "smooth" });
          }
        });
      }
    }

    /* filters */
    var active = "all";
    function counts() {
      var c = { all: PROJECTS.length };
      PROJECTS.forEach(function (p) { c[p.category] = (c[p.category] || 0) + 1; });
      return c;
    }
    var c = counts();
    CATS.forEach(function (cat) {
      if (!c[cat.id]) return;
      var b = el("button", "pill button-sm");
      b.type = "button";
      b.dataset.cat = cat.id;
      b.setAttribute("aria-pressed", String(cat.id === "all"));
      b.appendChild(el("span", null, cat.label));
      b.appendChild(el("span", "count mono", String(c[cat.id])));
      b.addEventListener("click", function () { applyFilter(cat.id); });
      filtersEl.appendChild(b);
    });

    function applyFilter(id) {
      active = id;
      $$(".pill", filtersEl).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.cat === id)); });
      var n = 0;
      $$(".row", list).forEach(function (li) {
        var show = id === "all" || li.dataset.cat === id;
        li.hidden = !show;
        if (show) {
          n++;
          $(".row-num", li).textContent = pad(n);
          li.classList.add("in");
          if (!reduce.matches) {
            li.style.setProperty("--k", Math.min(n - 1, 10));
            li.classList.remove("refilter");
            void li.offsetWidth;
            li.classList.add("refilter");
          }
        } else if (li === openRow) {
          setOpen(li, false); openRow = null;
        }
      });
      countEl.textContent = "Showing " + n + (n === 1 ? " project" : " projects");
    }
    countEl.textContent = "Showing " + PROJECTS.length + " projects";
    list.addEventListener("animationend", function (e) {
      if (e.target.classList && e.target.classList.contains("refilter")) e.target.classList.remove("refilter");
    });

    /* hover thumbnail that follows the cursor and tilts with speed */
    var tx = 0, ty = 0, cx = 0, cy = 0, rot = 0, raf = 0, shown = false;
    function showPeek(li, e) {
      if (!peek || !peekImg || !fine.matches) return;
      if (!li._poster || li === openRow) return;
      if (e) { tx = Math.min(e.clientX, window.innerWidth - 300); ty = e.clientY; if (!shown) { cx = tx; cy = ty; } }
      var s = src(li._poster);
      if (peekImg.getAttribute("data-s") !== s) { peekImg.src = s; peekImg.setAttribute("data-s", s); }
      peek.classList.add("on");
      shown = true;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function hidePeek() {
      if (!peek) return;
      peek.classList.remove("on");
      shown = false;
    }
    function tick() {
      raf = 0;
      var k = reduce.matches ? 1 : 0.18;
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      var vx = tx - cx;
      var target = reduce.matches ? 0 : Math.max(-8, Math.min(8, vx * 0.25));
      rot += (target - rot) * 0.2;
      peek.style.transform = "translate3d(" + Math.round(cx + 24) + "px," + Math.round(cy - 80) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
      if (shown || Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5 || Math.abs(rot) > 0.05) raf = requestAnimationFrame(tick);
    }
    list.addEventListener("mousemove", function (e) {
      tx = Math.min(e.clientX, window.innerWidth - 300);
      ty = e.clientY;
      if (!shown) { cx = tx; cy = ty; }
      if (shown && !raf) raf = requestAnimationFrame(tick);
    });
    list.addEventListener("mouseleave", hidePeek);
    window.addEventListener("scroll", function () { if (shown) hidePeek(); }, { passive: true });

  })();

  observeReveals(document);
})();
