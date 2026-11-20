/* Night Garden: vine, nav, reveals, tagline, project rows, copy email.
   One shared rAF-throttled passive scroll handler. No unthrottled scroll listeners. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Copy normalizer: no hyphens or dashes in visible copy ---------- */
  var KEEP = ['faster-whisper', 'G-RBLX'];
  function clean(str) {
    var t = String(str);
    KEEP.forEach(function (k, i) { t = t.split(k).join('\u0001' + i + '\u0001'); });
    t = t.replace(/E-commerce/g, 'Ecommerce')
         .replace(/\s*[—–]\s*/g, ', ')
         .replace(/([A-Za-z0-9])-(?=[A-Za-z0-9])/g, '$1 ');
    KEEP.forEach(function (k, i) { t = t.split('\u0001' + i + '\u0001').join(k); });
    return t;
  }

  /* ---------- Year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Vine ---------- */
  var svg = $('#plant'), stem = $('#plant-stem'), tip = $('#plant-tip'), seed = $('#plant-seed');
  var leavesG = $('#plant-leaves');
  var STEP = 16;
  var geo = { pts: [], cum: [], total: 0, H: 0, leaves: [] };

  function vineParams() {
    var wide = window.matchMedia('(min-width: 768px)').matches;
    return wide ? { x: 32, amp: 6, wave: 110, leaf: 20 } : { x: 10, amp: 3, wave: 90, leaf: 10 };
  }
  function xAt(y, p) { return p.x + p.amp * Math.sin(y / p.wave); }

  function buildVine() {
    var p = vineParams();
    var H = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    geo.H = H;
    svg.setAttribute('width', 64);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 64 ' + H);
    var pts = [], cum = [0], d = '', i, n = Math.ceil(H / STEP);
    for (i = 0; i <= n; i++) {
      var y = Math.min(i * STEP, H);
      var pt = { x: xAt(y, p), y: y };
      if (i > 0) {
        var dx = pt.x - pts[i - 1].x, dy = pt.y - pts[i - 1].y;
        cum.push(cum[i - 1] + Math.sqrt(dx * dx + dy * dy));
      }
      pts.push(pt);
      d += (i ? 'L' : 'M') + pt.x.toFixed(2) + ' ' + pt.y.toFixed(2);
    }
    geo.pts = pts; geo.cum = cum; geo.total = cum[cum.length - 1];
    stem.setAttribute('d', d);
    seed.setAttribute('cx', pts[0].x); seed.setAttribute('cy', 3);

    // leaves, one per section
    leavesG.textContent = '';
    geo.leaves = [];
    var sx = window.scrollY || 0, L = p.leaf;
    $$('[data-leaf]').forEach(function (el, k) {
      var top = el.getBoundingClientRect().top + sx;
      var ly = top + (el.id === 'hero' ? 144 : 32);
      var lx = xAt(ly, p);
      var side = k % 2 ? -1 : 1;
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'leaf');
      g.setAttribute('transform', 'translate(' + lx.toFixed(2) + ' ' + ly.toFixed(2) + ') rotate(' + (side * -30) + ')');
      var inner = document.createElementNS(NS, 'g');
      inner.setAttribute('class', 'leaf-g');
      var path = document.createElementNS(NS, 'path');
      var w = L * 0.32;
      path.setAttribute('d',
        'M0 0C' + (L * .25) + ' ' + (-w) + ' ' + (L * .75) + ' ' + (-w) + ' ' + L + ' 0' +
        'C' + (L * .75) + ' ' + w + ' ' + (L * .25) + ' ' + w + ' 0 0Z' +
        'M0 0L' + (L * .85) + ' 0');
      inner.appendChild(path); g.appendChild(inner); leavesG.appendChild(g);
      geo.leaves.push({ y: ly, el: g, on: false });
    });
  }

  function pointAtY(y) {
    var pts = geo.pts, cum = geo.cum;
    var f = Math.max(0, Math.min(y / STEP, pts.length - 1));
    var i = Math.floor(f), j = Math.min(i + 1, pts.length - 1), t = f - i;
    return {
      x: pts[i].x + (pts[j].x - pts[i].x) * t,
      y: pts[i].y + (pts[j].y - pts[i].y) * t,
      len: cum[i] + (cum[j] - cum[i]) * t
    };
  }

  /* ---------- Nav ---------- */
  var toggle = $('.nav__toggle'), menu = $('#menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  var navLinks = $$('.nav__links a, .menu__links a');
  var sections = ['hero', 'projects', 'expertise', 'about', 'contact'].map(function (id) { return document.getElementById(id); });
  function setCurrent(id) {
    navLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  setCurrent('hero');
  var currentIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) setCurrent(en.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(function (s) { if (s) currentIO.observe(s); });
  // the tagline sits between hero and projects; keep Home lit there
  var tagEl = $('#tagline');
  new IntersectionObserver(function (en) { if (en[0].isIntersecting) setCurrent('hero'); }, { rootMargin: '-45% 0px -50% 0px' }).observe(tagEl);

  /* ---------- Tagline words ---------- */
  var tagText = $('#tagline-text');
  var words = tagText.textContent.trim().split(/\s+/);
  tagText.textContent = '';
  var wordEls = words.map(function (w, i) {
    var s = document.createElement('span');
    s.className = 'w'; s.textContent = w;
    tagText.appendChild(s);
    if (i < words.length - 1) tagText.appendChild(document.createTextNode(' '));
    return s;
  });

  /* ---------- Scroll tick (single rAF-throttled handler) ---------- */
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight, sy = window.scrollY;
    var max = Math.max(1, geo.H - vh);
    var prog = Math.min(1, Math.max(0, sy / max));

    if (sy + vh >= geo.H - 2) setCurrent('contact');

    // vine
    var targetY = reduce ? geo.H : Math.min(geo.H, sy + vh * (0.5 + 0.5 * prog));
    var pt = pointAtY(targetY);
    stem.style.strokeDashoffset = String(1 - (pt.len / geo.total));
    tip.style.transform = 'translate(' + pt.x.toFixed(2) + 'px,' + pt.y.toFixed(2) + 'px)';
    tip.classList.toggle('on', !reduce && prog > 0 && prog < 1);
    geo.leaves.forEach(function (lf) {
      var on = targetY >= lf.y;
      if (on !== lf.on) { lf.on = on; lf.el.classList.toggle('on', on); }
    });

    // tagline words
    if (reduce) {
      wordEls.forEach(function (w) { w.classList.add('on'); });
    } else {
      var r = tagText.getBoundingClientRect();
      var p = (vh * 0.85 - r.top) / (vh * 0.4 + r.height);
      var lit = Math.floor(Math.max(0, Math.min(1, p)) * (wordEls.length + 1));
      wordEls.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
    }
  }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', requestTick, { passive: true });

  var rebuildQueued = false;
  function rebuild() {
    rebuildQueued = false;
    buildVine();
    requestTick();
  }
  function queueRebuild() { if (!rebuildQueued) { rebuildQueued = true; requestAnimationFrame(rebuild); } }
  window.addEventListener('resize', queueRebuild);
  if ('ResizeObserver' in window) new ResizeObserver(queueRebuild).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRebuild);
  window.addEventListener('load', queueRebuild);

  /* ---------- Reveals ---------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  function observeReveals(root) { $$('.reveal:not(.in)', root).forEach(function (el) { revealIO.observe(el); }); }

  /* ---------- Projects ---------- */
  var rowsEl = $('#rows');
  var countEl = $('#filter-count');
  var active = null;   // the one playing video
  var PROJ = (typeof PROJECTS !== 'undefined') ? PROJECTS : [];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function setPlaying(v, on) {
    var btn = v.parentNode.querySelector('.row__play');
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      var ic = btn.querySelector('i');
      if (ic) ic.className = on ? 'ph ph-pause' : 'ph ph-play';
    }
  }
  function stopVideo(v) {
    if (!v) return;
    v.pause(); v.dataset.manual = '';
    setPlaying(v, false);
    if (active === v) active = null;
  }
  function startVideo(v, manual) {
    if (active && active !== v) stopVideo(active);
    active = v;
    v.dataset.manual = manual ? '1' : '';
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () { if (active === v) active = null; setPlaying(v, false); });
    setPlaying(v, true);
  }

  var videoIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (!en.isIntersecting && !en.target.paused) stopVideo(en.target); });
  }, { threshold: 0.15 });

  function buildRow(p, idx) {
    var li = el('li', 'row reveal');
    li.dataset.cat = p.category;

    var media = el('div', 'row__media');
    var m = p.media || { type: 'none' };
    var video = null;
    if (m.type === 'video') {
      video = document.createElement('video');
      video.muted = true; video.defaultMuted = true; video.loop = true;
      video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
      video.preload = 'none';
      if (m.poster) video.poster = '../../' + m.poster;
      video.src = '../../' + m.src;
      video.setAttribute('aria-label', 'Preview video of ' + clean(p.title));
      video.width = 1600; video.height = 1000;
      media.appendChild(video);
      var btn = el('button', 'row__play');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Play preview, ' + clean(p.title));
      btn.innerHTML = '<i class="ph ph-play" aria-hidden="true"></i>';
      btn.addEventListener('click', function () {
        if (video.paused) startVideo(video, true); else stopVideo(video);
      });
      media.appendChild(btn);
      videoIO.observe(video);
    } else if (m.type === 'image') {
      var img = document.createElement('img');
      img.src = '../../' + m.src; img.alt = m.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
      img.width = 1600; img.height = 1000;
      media.appendChild(img);
    } else {
      var ph = el('div', 'row__ph mono caption-4', clean(p.categoryLabel || p.category));
      ph.setAttribute('aria-hidden', 'true');
      media.appendChild(ph);
    }
    li.appendChild(media);

    var body = el('div', 'row__body');
    var top = el('p', 'row__top mono caption-4');
    top.appendChild(el('span', 'row__n', pad(idx + 1)));
    top.appendChild(el('span', '', clean(p.categoryLabel || '')));
    body.appendChild(top);
    body.appendChild(el('h3', 'row__title heading-4', clean(p.title)));
    body.appendChild(el('p', 'row__desc body-3', clean(p.description || '')));
    if (p.tech && p.tech.length) {
      var tech = el('ul', 'row__tech mono caption-5');
      tech.setAttribute('aria-label', 'Technologies');
      p.tech.forEach(function (t) { tech.appendChild(el('li', '', clean(t))); });
      body.appendChild(tech);
    }
    if (p.links && p.links.length) {
      var links = el('div', 'row__links');
      p.links.forEach(function (l) {
        var a = el('a', 'row__link');
        a.href = l.href; a.target = '_blank'; a.rel = 'noopener';
        a.setAttribute('aria-label', clean(l.label) + ', ' + clean(p.title) + ', opens in a new tab');
        a.appendChild(document.createTextNode(clean(l.label)));
        var ic = el('i', 'ph ph-arrow-up-right'); ic.setAttribute('aria-hidden', 'true');
        a.appendChild(ic);
        links.appendChild(a);
      });
      body.appendChild(links);
    }
    li.appendChild(body);

    if (video) {
      var hoverStarted = false;
      li.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || reduce) return;
        hoverStarted = true; startVideo(video, false);
      });
      li.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        if (hoverStarted && video.dataset.manual !== '1') stopVideo(video);
        hoverStarted = false;
      });
      li.addEventListener('focusin', function (e) {
        if (reduce || !e.target.matches(':focus-visible')) return;
        if (video.paused) startVideo(video, false);
      });
      li.addEventListener('focusout', function (e) {
        if (li.contains(e.relatedTarget)) return;
        if (video.dataset.manual !== '1' && !hoverStarted) stopVideo(video);
      });
    }
    return li;
  }

  PROJ.forEach(function (p, i) { rowsEl.appendChild(buildRow(p, i)); });

  var LABELS = { all: 'All', fullstack: 'Full Stack', automation: 'Automation', games: 'Games' };
  function applyFilter(f, animate) {
    var shown = 0;
    $$('.row', rowsEl).forEach(function (r) {
      var show = f === 'all' || r.dataset.cat === f;
      r.hidden = !show;
      if (show) {
        shown++;
        if (animate) {
          r.classList.remove('is-entering'); void r.offsetWidth;
          r.classList.add('in', 'is-entering');
        }
      } else {
        var v = r.querySelector('video'); if (v && !v.paused) stopVideo(v);
      }
    });
    countEl.textContent = (f === 'all' ? shown + ' projects' : shown + ' of ' + PROJ.length + ' projects, ' + LABELS[f]);
    queueRebuild();
  }
  $$('.seg__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.seg__btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      applyFilter(b.dataset.filter, true);
    });
  });
  applyFilter('all', false);
  observeReveals(document);

  /* ---------- Copy email ---------- */
  var status = $('#copy-status');
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }
  $$('.js-copy-email').forEach(function (btn) {
    var icon = btn.querySelector('i'), label = btn.querySelector('.js-copy-label');
    var origIcon = icon ? icon.className : '', origLabel = label ? label.textContent : '';
    var timer;
    btn.addEventListener('click', function () {
      copyText(btn.dataset.email).then(function () {
        if (icon) icon.className = 'ph ph-check';
        if (label) label.textContent = 'Copied';
        status.textContent = 'Email address copied';
      }, function () {
        if (label) label.textContent = 'Copy failed';
        status.textContent = 'Copy failed. The address is shown on the page.';
      });
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (icon) icon.className = origIcon;
        if (label) label.textContent = origLabel;
        status.textContent = '';
      }, 2000);
    });
  });

  /* ---------- Init ---------- */
  buildVine();
  update();
})();
