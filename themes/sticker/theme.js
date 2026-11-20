/* Sticker Sheet theme: renders projects, filters, expertise and the dialog from the shared data. */
(function () {
  "use strict";

  var MEDIA = "../../";
  var CAT_FILL = { fullstack: "fill-sky", automation: "fill-leaf", games: "fill-tomato" };
  var FILTERS = [
    { id: "all", label: "All" },
    { id: "fullstack", label: "Full Stack" },
    { id: "automation", label: "Automation" },
    { id: "games", label: "Games" }
  ];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hasIO = "IntersectionObserver" in window;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) {
    var i = el("i", "ph-bold " + name);
    i.setAttribute("aria-hidden", "true");
    return i;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var live = $("#live");
  function announce(msg) {
    live.textContent = "";
    window.setTimeout(function () { live.textContent = msg; }, 50);
  }

  /* ---------- Reveal on scroll (once) ---------- */
  var revealIO = hasIO ? new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target;
      if (t.classList.contains("rv")) {
        t.style.transitionDelay = Math.min(n * 60, 300) + "ms";
        window.setTimeout(function () { t.style.transitionDelay = ""; }, 1200);
        n++;
      }
      t.classList.add("in");
      revealIO.unobserve(t);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }) : null;

  function watchReveal(node) {
    if (revealIO) revealIO.observe(node); else node.classList.add("in");
  }
  $$(".reveal").forEach(watchReveal);

  /* ---------- Projects ---------- */
  var grid = $("#grid");
  var filtersEl = $("#filters");
  var statusEl = $("#status");
  var data = typeof PROJECTS !== "undefined" ? PROJECTS : [];
  var current = "all";
  var running = [];

  function renderTile(p, i) {
    var li = el("li", "tile-wrap rv");
    li.dataset.cat = p.category;
    li.dataset.i = String(i);
    var b = el("button", "tile " + (CAT_FILL[p.category] || "fill-sun"));
    b.type = "button";
    b.setAttribute("aria-haspopup", "dialog");

    var frame = el("div", "frame");
    if (p.media && p.media.type === "video" && p.media.poster || p.media && p.media.type === "image") {
      var src = p.media.type === "video" ? p.media.poster : p.media.src;
      var img = el("img");
      img.src = MEDIA + src;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      frame.appendChild(img);
    } else {
      frame.className = "frame frame--empty";
      frame.appendChild(icon("ph-browsers"));
      frame.appendChild(el("span", "body-6", "No preview yet"));
    }

    var meta = el("div", "tile__meta");
    meta.appendChild(el("span", "tag mono", p.categoryLabel));
    var title = el("span", "tile__title heading-6");
    title.appendChild(el("span", null, p.title));
    title.appendChild(icon("ph-arrow-up-right"));
    meta.appendChild(title);

    b.appendChild(frame);
    b.appendChild(meta);
    b.addEventListener("click", function () { openDialog(p, b); });
    li.appendChild(b);
    return li;
  }

  function countFor(id) {
    return id === "all" ? data.length : data.filter(function (p) { return p.category === id; }).length;
  }

  function renderFilters() {
    FILTERS.forEach(function (f) {
      var wrap = el("div");
      var b = el("button", "pop");
      b.type = "button";
      b.dataset.filter = f.id;
      b.setAttribute("aria-pressed", f.id === "all" ? "true" : "false");
      var face = el("span", "pop__face button-md");
      face.appendChild(el("span", null, f.label));
      face.appendChild(el("span", "count mono", String(countFor(f.id))));
      b.appendChild(face);
      b.addEventListener("click", function () { setFilter(f.id); });
      wrap.appendChild(b);
      filtersEl.appendChild(wrap);
    });
  }

  function updateStatus(cat) {
    statusEl.textContent = "Showing " + countFor(cat) + " of " + data.length + " projects";
  }

  function matches(li, cat) { return cat === "all" || li.dataset.cat === cat; }

  function setFilter(cat) {
    if (cat === current) return;
    current = cat;
    $$("button[data-filter]", filtersEl).forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.filter === cat ? "true" : "false");
    });
    updateStatus(cat);
    applyFilter(cat);
  }

  function finishRunning() {
    running.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
    running = [];
  }

  var runId = 0;
  function applyFilter(cat) {
    var id = ++runId;
    finishRunning();
    var items = $$(":scope > li", grid).filter(function (li) { return li.classList.contains("tile-wrap"); });
    var stay = items.filter(function (li) { return !li.hidden && matches(li, cat); });
    var leaving = items.filter(function (li) { return !li.hidden && !matches(li, cat); });
    var entering = items.filter(function (li) { return li.hidden && matches(li, cat); });

    if (reduce.matches) {
      leaving.forEach(function (li) { li.hidden = true; });
      entering.forEach(function (li) { li.hidden = false; });
      return;
    }

    var first = new Map();
    stay.forEach(function (li) { first.set(li, li.getBoundingClientRect()); });

    var ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    var out = leaving.map(function (li) {
      var a = li.animate(
        [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.9)" }],
        { duration: 200, easing: ease, fill: "forwards" }
      );
      running.push(a);
      return a.finished.catch(function () { return null; });
    });

    Promise.all(out).then(function () {
      if (id !== runId) return;
      finishRunning();
      leaving.forEach(function (li) { li.hidden = true; });
      entering.forEach(function (li) { li.hidden = false; });
      stay.forEach(function (li) {
        var f = first.get(li);
        var l = li.getBoundingClientRect();
        var dx = f.left - l.left;
        var dy = f.top - l.top;
        if (!dx && !dy) return;
        running.push(li.animate(
          [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
          { duration: 500, easing: ease }
        ));
      });
      entering.forEach(function (li) {
        running.push(li.animate(
          [{ opacity: 0, transform: "scale(0.9)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 500, easing: ease, delay: 100, fill: "backwards" }
        ));
      });
    });
  }

  function renderProjects() {
    data.forEach(function (p, i) {
      var li = renderTile(p, i);
      grid.appendChild(li);
      watchReveal(li);
    });
    var ns = $("noscript", grid);
    if (ns) ns.remove();
    renderFilters();
    updateStatus("all");
  }

  /* ---------- Dialog ---------- */
  var dlg = $("#dlg");
  var dlgOpener = null;

  function clearMedia() {
    var v = $("video", $("#dlg-media"));
    if (v) {
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    $("#dlg-media").textContent = "";
  }

  function openDialog(p, opener) {
    dlgOpener = opener;
    var label = $("#dlg-label");
    label.className = "label " + (CAT_FILL[p.category] || "fill-sun");
    $(".mono", label).textContent = p.categoryLabel;
    $("#dlg-title").textContent = p.title;
    $("#dlg-desc").textContent = p.description;

    var mediaBox = $("#dlg-media");
    mediaBox.textContent = "";
    mediaBox.className = "frame dlg__media";
    var m = p.media || { type: "none" };
    if (m.type === "video") {
      var v = el("video");
      v.controls = true;
      v.preload = "metadata";
      v.playsInline = true;
      v.poster = MEDIA + m.poster;
      v.setAttribute("aria-label", "Video walkthrough of " + p.title);
      v.src = MEDIA + m.src;
      mediaBox.appendChild(v);
    } else if (m.type === "image") {
      var img = el("img");
      img.src = MEDIA + m.src;
      img.alt = m.alt || "Screenshot of " + p.title;
      mediaBox.appendChild(img);
    } else {
      mediaBox.className = "frame dlg__media frame--empty";
      mediaBox.appendChild(icon("ph-browsers"));
      mediaBox.appendChild(el("span", "body-6", "No preview yet"));
    }

    var hl = $("#dlg-hl");
    hl.textContent = "";
    (p.highlights || []).forEach(function (h) {
      var d = el("div");
      d.appendChild(el("dt", null, h.label));
      d.appendChild(el("dd", null, h.text));
      hl.appendChild(d);
    });
    hl.hidden = !(p.highlights && p.highlights.length);

    var tech = $("#dlg-tech");
    tech.textContent = "";
    (p.tech || []).forEach(function (t) { tech.appendChild(el("li", null, t)); });
    tech.hidden = !(p.tech && p.tech.length);

    var links = $("#dlg-links");
    links.textContent = "";
    (p.links || []).forEach(function (l) {
      var a = el("a", "pop");
      a.href = l.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.style.setProperty("--rad", "12px");
      var face = el("span", "pop__face button-md" + (l.label === "Live" ? " fill-sun" : ""));
      face.appendChild(icon(l.label === "GitHub" ? "ph-github-logo" : "ph-arrow-up-right"));
      face.appendChild(document.createTextNode(l.label));
      var sr = el("span", "sr-only", " (opens in a new tab)");
      face.appendChild(sr);
      a.appendChild(face);
      links.appendChild(a);
    });
    links.hidden = !(p.links && p.links.length);

    dlg.scrollTop = 0;
    document.documentElement.classList.add("lock");
    dlg.showModal();
    announce("Opened " + p.title);
  }

  function closeDialog() { if (dlg.open) dlg.close(); }

  dlg.addEventListener("close", function () {
    clearMedia();
    document.documentElement.classList.remove("lock");
    if (dlgOpener && document.activeElement !== dlgOpener) dlgOpener.focus();
    dlgOpener = null;
  });
  $("#dlg-close").addEventListener("click", closeDialog);
  dlg.addEventListener("click", function (e) {
    if (e.target !== dlg) return;
    var r = dlg.getBoundingClientRect();
    var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) closeDialog();
  });

  /* ---------- Expertise ---------- */
  var GROUPS = [
    { title: "Web and legacy", color: "sky", span: 4, skills: [
      { n: "React & Next.js", d: "Full stack apps on Next.js 16 and React 19 with Server Components, SSR and route handlers, from marketing sites to an HR platform and a hiring marketplace.", t: ["Next.js", "React", "TypeScript"] },
      { n: "Design to Code", d: "Figma and wireframes turned into type safe interfaces with Tailwind, phone first layouts, real tap targets and motion that respects reduced motion.", t: ["Figma", "Tailwind", "Framer Motion"] },
      { n: "WordPress & WooCommerce", d: "Maintaining and extending WordPress sites: WooCommerce catalogs with bulk product and image imports, Elementor built themes, and PHP 8 stacks.", t: ["WordPress", "WooCommerce", "Elementor", "PHP"] },
      { n: "Headless CMS", d: "Content rich storefronts with Payload CMS and MongoDB, where the client edits products while the front end stays fast.", t: ["Payload CMS", "MongoDB"] },
      { n: "Legacy Systems", d: "Expert maintenance and refactoring across PHP 4 to PHP 8+ generational stacks, and inherited codebases nobody documented.", t: ["PHP 4 to 8", "MySQL", "Refactoring"] }
    ] },
    { title: "Beyond the browser", color: "tomato", span: 2, skills: [
      { n: "Mobile Development", d: "Cross platform apps with Flutter and Dart, including a POS that runs on Android tablets and desktops with receipt printers and cash drawers.", t: ["Flutter", "Dart"] },
      { n: "Game Development", d: "A Roblox game in Luau synced with Rojo, with a server side economy, timed rounds and DataStore saves, plus Forge and Fabric Minecraft server tooling over RCON.", t: ["Luau", "Roblox", "Rojo", "RCON"] },
      { n: "Hardware & IoT", d: "Python bridges to physical hardware: encrypted QR vehicle passes and RFID gate readers that log every entry.", t: ["Python", "Flask", "RFID"] }
    ] },
    { title: "Data and back end", color: "sun", span: 3, skills: [
      { n: "Data & Databases", d: "Schema and migration work across Postgres on Neon, Supabase, Cloudflare D1 and SQLite, including offline IndexedDB on shop tablets and imports that survive 2,000 row spreadsheets.", t: ["PostgreSQL", "Supabase", "D1", "SQLite"] },
      { n: "Auth & Access Control", d: "Google sign in and Better Auth sessions on D1, one time applicant links instead of accounts, per role access and row level rules so no one sees another company's data.", t: ["OAuth", "Better Auth", "RLS"] },
      { n: "API & Payments", d: "PayMongo checkout shipped with verified once only webhooks, the same pattern set up for Stripe, REST integrations, and internal report endpoints locked behind their own key.", t: ["PayMongo", "Stripe", "Webhooks", "REST"] },
      { n: "Cloudflare Platform", d: "Pages, Workers, D1 and R2 in production: serverless apps, cloud backups, rate limits and big file downloads, deployed with wrangler.", t: ["Pages", "Workers", "D1", "R2"] },
      { n: "Offline first PWA", d: "A shop tablet POS that keeps selling with the network down: IndexedDB as the source of truth, an outbox that syncs to D1 later, and updates that install only while idle.", t: ["PWA", "IndexedDB", "Dexie"] }
    ] },
    { title: "Automation and AI", color: "leaf", span: 3, skills: [
      { n: "AI & LLM Integration", d: "OpenAI, Gemini and DeepSeek inside real products: a grammar checker, FAQ answers, a RAG assistant grounded in a server's own messages, and screening that only flags for a human.", t: ["OpenAI", "Gemini", "RAG"] },
      { n: "Claude Code & Agents", d: "A working setup of 15 Claude Code agents in four departments with 25 reusable skills, MCP servers and manager to specialist handoffs, with approval gates before anything destructive.", t: ["Claude Code", "Subagents", "MCP"] },
      { n: "Automation & Scripting", d: "Python and Google Apps Script doing the repetitive work: scheduled reports, letters and contracts written into Docs, Sheets syncs, and n8n workflows for the agency side.", t: ["Python", "Apps Script", "CRON", "n8n"] },
      { n: "Local AI & Speech", d: "Speech to text on the PC with faster-whisper and WASAPI capture, mixed Filipino and English included, and local models through Ollama so audio never leaves the machine.", t: ["faster-whisper", "Ollama", "WASAPI"] },
      { n: "Second Brain", d: "An Obsidian vault of plain Markdown that every tool reads first: one line per topic in an index, decisions and tasks kept in their own notes, and a Graphify map that finds notes by how they connect.", t: ["Obsidian", "Graphify", "Markdown"] }
    ] },
    { title: "Ship and protect", color: "sky", span: 6, skills: [
      { n: "Testing & Performance", d: "Playwright end to end and visual tests, Vitest units, k6 load tests and Lighthouse CI, each with pass or fail limits so a bad change never ships quietly.", t: ["Playwright", "Vitest", "k6", "Lighthouse"] },
      { n: "CI/CD & Monitoring", d: "GitHub Actions pipelines and Docker builds, deploys on Vercel, Render, AWS and Cloudflare, error tracking, uptime checks and one step rollback.", t: ["GitHub Actions", "Docker", "Vercel", "Sentry"] },
      { n: "Security & Abuse Protection", d: "Free scanners for leaked keys and vulnerable packages, secret handling outside the repo, Turnstile captchas, request size caps and rate limits on every public form.", t: ["gitleaks", "Turnstile", "Rate Limits"] }
    ] }
  ];

  function renderGroups() {
    var host = $("#groups");
    GROUPS.forEach(function (g, gi) {
      var art = el("article", "group reveal");
      art.dataset.span = String(g.span);
      art.style.setProperty("--g", "var(--" + g.color + ")");
      var hid = "group-" + gi;
      var head = el("div", "group__head");
      var h = el("h3", "heading-5", g.title);
      h.id = hid;
      head.appendChild(h);
      head.appendChild(el("span", "group__count mono", String(g.skills.length)));
      art.appendChild(head);

      var body = el("div", "group__body");
      var ul = el("ul", "chips");
      ul.setAttribute("aria-labelledby", hid);
      var note = el("div", "note");
      note.setAttribute("aria-live", "polite");
      var noteTitle = el("p", "title-3");
      var noteText = el("p", "body-6");
      var noteTags = el("ul", "note__tags");
      note.appendChild(noteTitle);
      note.appendChild(noteText);
      note.appendChild(noteTags);

      var buttons = [];
      function select(idx) {
        var s = g.skills[idx];
        buttons.forEach(function (b, k) { b.setAttribute("aria-pressed", k === idx ? "true" : "false"); });
        noteTitle.textContent = s.n;
        noteText.textContent = s.d;
        noteTags.textContent = "";
        s.t.forEach(function (t) { noteTags.appendChild(el("li", null, t)); });
      }
      g.skills.forEach(function (s, idx) {
        var li = el("li");
        var b = el("button", "pop");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.appendChild(el("span", "pop__face button-md", s.n));
        b.addEventListener("click", function () { select(idx); });
        buttons.push(b);
        li.appendChild(b);
        ul.appendChild(li);
      });
      body.appendChild(ul);
      body.appendChild(note);
      art.appendChild(body);
      host.appendChild(art);
      select(0);
      watchReveal(art);
    });
  }

  /* ---------- Tagline reveal ---------- */
  function initTagline() {
    var p = $("#tagline");
    if (!p) return;
    var words = [];
    function wrapText(text, parent, mark) {
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(" ")); return; }
        var w = el("span", "w", part);
        if (mark) w.dataset.mark = "1";
        parent.appendChild(w);
        words.push(w);
      });
    }
    var kids = Array.prototype.slice.call(p.childNodes);
    p.textContent = "";
    kids.forEach(function (n) {
      if (n.nodeType === 3) wrapText(n.textContent, p, false);
      else {
        var clone = n.cloneNode(false);
        wrapText(n.textContent, clone, true);
        p.appendChild(clone);
      }
    });
    function turnOn(w) {
      w.classList.add("on");
      var m = w.closest(".mark");
      if (m) m.classList.add("on");
    }
    if (reduce.matches || !hasIO) { words.forEach(turnOn); return; }
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        var above = e.rootBounds ? e.boundingClientRect.bottom < e.rootBounds.top : false;
        if (!(e.isIntersecting || above)) return;
        e.target.style.transitionDelay = Math.min(n * 60, 400) + "ms";
        turnOn(e.target);
        n++;
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -40% 0px" });
    words.forEach(function (w) { io.observe(w); });
  }

  /* ---------- Nav ---------- */
  function initNav() {
    var nav = $(".nav");
    var toggle = $(".nav__toggle");
    var list = $("#nav-list");
    function setOpen(open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.documentElement.classList.toggle("lock", open);
    }
    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    $$("a", list).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 768px)").addEventListener("change", function (m) {
      if (m.matches && nav.classList.contains("open")) setOpen(false);
    });

    if (!hasIO) return;
    var links = {};
    $$("a", list).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = links[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          $$("a", list).forEach(function (x) { x.removeAttribute("aria-current"); });
          a.setAttribute("aria-current", "true");
        } else if (a.getAttribute("aria-current")) {
          a.removeAttribute("aria-current");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Copy email ---------- */
  function initCopy() {
    $$("[data-copy-email]").forEach(function (btn) {
      var label = $(".copy-label", btn);
      var original = label.textContent;
      var timer;
      btn.addEventListener("click", function () {
        var email = btn.dataset.copyEmail;
        function done(ok) {
          label.textContent = ok ? "Copied" : "Press Ctrl C to copy";
          announce(ok ? "Email address copied" : "Copy failed, select the address and copy it");
          window.clearTimeout(timer);
          timer = window.setTimeout(function () { label.textContent = original; }, 2000);
        }
        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = email;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
          ta.remove();
          btn.focus();
          done(ok);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(function () { done(true); }, fallback);
        } else fallback();
      });
    });
  }

  /* ---------- Boot ---------- */
  renderProjects();
  renderGroups();
  initTagline();
  initNav();
  initCopy();
  $("#year").textContent = String(new Date().getFullYear());
})();
