/* ─────────────────────────────────────────────────────────────
 * MEMA Holdings — UI interactions (T4 + T12)
 * Depends on: tokens.css, components.css, animations.css,
 * responsive.css, js/app.js (base).
 * Vanilla JS, no framework. Defer-loaded. Lucide icons only.
 *
 * Covers: search overlay, swipe sliders, animated counters,
 * accordion FAQ, modals, toasts (extends app.js), lazy images.
 * ─────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function refreshIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    } catch (e) { /* progressive enhancement */ }
  }

  /* ── Search overlay ─────────────────────────────────────────
   * Markup contract (progressive enhancement over .search-inline):
   *   <button data-search-open aria-label="Search">…</button>
   *   <div data-search-overlay hidden> <form>…<button data-search-close>… */
  function initSearchOverlay() {
    var overlay = $('[data-search-overlay]');
    var openers = $all('[data-search-open]');
    var inline = $('.search-inline input');
    if (!overlay && openers.length === 0) {
      // Fallback: focus the inline navbar search on "/" keypress.
      document.addEventListener('keydown', function (ev) {
        if (ev.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
          if (inline) { ev.preventDefault(); inline.focus(); }
        }
      });
      return;
    }
    var lastFocus = null;
    var field = overlay ? $('input[type="search"], input[name="q"]', overlay) : null;

    function open() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      if (field) field.focus();
    }
    function close() {
      overlay.hidden = true;
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    openers.forEach(function (b) { b.addEventListener('click', open); });
    if (inline) {
      // Mobile: tapping the cramped inline input opens the roomy overlay.
      inline.addEventListener('focus', function () {
        if (window.innerWidth < 1020 && overlay) open();
      });
    }
    $all('[data-search-close]', overlay).forEach(function (b) { b.addEventListener('click', close); });
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) close();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !overlay.hidden) close();
    });
  }

  /* ── Swipe sliders ──────────────────────────────────────────
   * Generic carousel: [data-slider] > [data-slides] > * ,
   * controls [data-slider-prev] [data-slider-next], dots [data-slider-dots].
   * Touch/pointer swipe + auto-advance (6s) + arrow keys. */
  function initSliders() {
    $all('[data-slider]').forEach(function (root) {
      var track = $('[data-slides]', root);
      if (!track) return;
      var slides = Array.prototype.slice.call(track.children);
      if (slides.length < 2) return;
      var dotsBox = $('[data-slider-dots]', root);
      var prev = $('[data-slider-prev]', root);
      var next = $('[data-slider-next]', root);
      var i = 0;
      var timer = null;

      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'carousel');
      slides.forEach(function (s, k) {
        s.setAttribute('role', 'group');
        s.setAttribute('aria-roledescription', 'slide');
        s.setAttribute('aria-label', (k + 1) + ' of ' + slides.length);
      });

      var dots = [];
      if (dotsBox) {
        slides.forEach(function (_, k) {
          var d = document.createElement('button');
          d.type = 'button';
          d.setAttribute('aria-label', 'Go to slide ' + (k + 1));
          d.setAttribute('aria-selected', k === 0 ? 'true' : 'false');
          d.addEventListener('click', function () { go(k); restart(); });
          dotsBox.appendChild(d);
          dots.push(d);
        });
      }

      function paint() {
        slides.forEach(function (s, k) { s.classList.toggle('is-current', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
        dots.forEach(function (d, k) { d.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
        // Horizontal strip mode (overflow-x) vs fade mode (.is-current CSS).
        if (track.hasAttribute('data-strip')) {
          track.scrollTo({ left: slides[i].offsetLeft, behavior: REDUCED ? 'auto' : 'smooth' });
        }
      }
      function go(n) { i = (n + slides.length) % slides.length; paint(); }
      function restart() {
        if (timer) clearInterval(timer);
        if (REDUCED) return;
        var interval = parseInt(root.getAttribute('data-autoplay') || '6000', 10);
        if (!interval) return;
        timer = setInterval(function () { go(i + 1); }, interval);
        root.addEventListener('pointerenter', function h() {
          clearInterval(timer);
          root.addEventListener('pointerleave', function g() {
            root.removeEventListener('pointerleave', g);
            root.removeEventListener('pointerenter', h);
            restart();
          });
        }, { once: true });
      }

      if (prev) prev.addEventListener('click', function () { go(i - 1); restart(); });
      if (next) next.addEventListener('click', function () { go(i + 1); restart(); });
      root.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowLeft') { go(i - 1); restart(); }
        if (ev.key === 'ArrowRight') { go(i + 1); restart(); }
      });

      // Pointer swipe (mouse + touch via Pointer Events).
      var startX = null;
      track.addEventListener('pointerdown', function (ev) { startX = ev.clientX; });
      track.addEventListener('pointerup', function (ev) {
        if (startX === null) return;
        var dx = ev.clientX - startX;
        startX = null;
        if (Math.abs(dx) < 40) return;
        go(i + (dx < 0 ? 1 : -1));
        restart();
      });

      paint();
      restart();
    });
  }

  /* ── Animated counters ──────────────────────────────────────
   * <strong data-count-to="1200" data-suffix="+">0</strong> */
  function initCounters() {
    var els = $all('[data-count-to]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animate(en.target);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });

    function animate(el) {
      var target = parseFloat(el.getAttribute('data-count-to') || '0');
      var suffix = el.getAttribute('data-suffix') || '';
      if (REDUCED || !isFinite(target)) { el.textContent = fmt(target) + suffix; return; }
      var t0 = null;
      var dur = 1400;
      function frame(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    function fmt(n) {
      return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
  }

  /* ── Accordion FAQ ──────────────────────────────────────────
   * [data-accordion] > [data-accordion-item] > button + [data-panel].
   * data-accordion-single="true" keeps one open. Full keyboard WAI. */
  function initAccordion() {
    $all('[data-accordion]').forEach(function (acc) {
      var single = acc.getAttribute('data-accordion-single') !== 'false';
      var items = $all('[data-accordion-item]', acc);
      items.forEach(function (item) {
        var btn = $('button', item);
        var panel = $('[data-panel]', item);
        if (!btn || !panel) return;
        if (!panel.id) panel.id = 'acc-panel-' + Math.random().toString(36).slice(2, 8);
        btn.setAttribute('aria-expanded', item.hasAttribute('data-open') ? 'true' : 'false');
        btn.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'region');
        panel.hidden = btn.getAttribute('aria-expanded') !== 'true';

        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') === 'true';
          if (single && !open) {
            items.forEach(function (o) {
              var b = $('button', o);
              var p = $('[data-panel]', o);
              if (b && p && o !== item) { b.setAttribute('aria-expanded', 'false'); p.hidden = true; }
            });
          }
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          panel.hidden = open;
        });
      });
    });
  }

  /* ── Modals ─────────────────────────────────────────────────
   * Openers: [data-modal-open="modal-id"]; dialog: [data-modal="modal-id"]
   * inside .modal-backdrop. ESC + backdrop click close, focus restore. */
  function initModals() {
    var lastFocus = null;
    function open(id) {
      var wrap = document.querySelector('[data-modal="' + id + '"]');
      if (!wrap) return;
      lastFocus = document.activeElement;
      wrap.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      var dlg = $('.modal', wrap) || wrap;
      dlg.setAttribute('tabindex', '-1');
      dlg.focus({ preventScroll: true });
      refreshIcons();
    }
    function close(wrap) {
      wrap.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $all('[data-modal-open]').forEach(function (b) {
      b.addEventListener('click', function () { open(b.getAttribute('data-modal-open')); });
    });
    $all('[data-modal]').forEach(function (wrap) {
      $all('[data-modal-close]', wrap).forEach(function (b) {
        b.addEventListener('click', function () { close(wrap); });
      });
      wrap.addEventListener('click', function (ev) {
        if (ev.target === wrap) close(wrap);
      });
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      $all('[data-modal].is-open, .modal-backdrop.is-open').forEach(close);
    });
    window.memaModal = { open: open, close: close };
  }

  /* ── Toasts (extends app.js) ────────────────────────────────
   * app.js owns window.memaToast; here we add duration + dismiss. */
  function initToasts() {
    if (!window.memaToast) {
      window.memaToast = function (msg, type) {
        var stack = $('#mema-toasts');
        if (!stack) return;
        var el = document.createElement('div');
        el.className = 'toast' + (type === 'error' ? ' toast--error' : type === 'success' ? ' toast--success' : '');
        el.setAttribute('role', 'status');
        el.textContent = String(msg || '');
        stack.appendChild(el);
        setTimeout(function () { el.remove(); }, 4200);
      };
    }
    // Click a toast to dismiss it early (both app.js + fallback toasts).
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('#mema-toasts .toast') : null;
      if (t) t.remove();
    });
  }

  /* ── Lazy images + responsive srcset ────────────────────────
   * 1. Force loading="lazy" decoding="async" on below-fold <img>.
   * 2. data-src / data-srcset hydration via IntersectionObserver.
   * Usage: <img data-src="/assets/img/x.webp"
   *              data-srcset="/assets/img/x-400.webp 400w, /assets/img/x-800.webp 800w"
   *              sizes="(max-width:640px) 100vw, 50vw" alt="…"> */
  function initLazy() {
    $all('img:not([fetchpriority]):not([data-no-lazy])').forEach(function (img) {
      if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
      if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
    });
    var pending = $all('img[data-src]');
    if (!pending.length) return;
    if (!('IntersectionObserver' in window)) {
      pending.forEach(hydrate);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        hydrate(en.target);
      });
    }, { rootMargin: '200px 0px' });
    pending.forEach(function (img) { io.observe(img); });

    function hydrate(img) {
      var src = img.getAttribute('data-src');
      var srcset = img.getAttribute('data-srcset');
      if (srcset) img.setAttribute('srcset', srcset);
      if (src) img.setAttribute('src', src);
      img.removeAttribute('data-src');
      img.removeAttribute('data-srcset');
    }
  }

  /* ── Smooth scrolling (sticky-header aware) ─────────────────
   * Native smooth scroll + header offset. Respects reduced-motion.
   * Enhances: a[href^="#"] in-page anchors. */
  function initSmoothScroll() {
    var header = document.getElementById('mema-navbar');
    function offset() {
      return (header ? header.offsetHeight : 72) + 12;
    }
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute('href');
      if (!id || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      var y = target.getBoundingClientRect().top + window.scrollY - offset();
      window.scrollTo({ top: y, behavior: REDUCED ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', id); } catch (e) { /* noop */ }
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }

  /* ── Scroll reveal (pairs with animations.css) ──────────────
   * [data-reveal] / .reveal → .is-visible via IntersectionObserver.
   * data-reveal-delay="1..4" staggers. One-shot, no re-hide. */
  function initReveal() {
    var els = $all('[data-reveal], .reveal:not(.is-visible):not(.active)');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || REDUCED) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('is-visible');
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── Subtle parallax (pairs with animations.css) ────────────
   * [data-parallax="0.12"] shifts Y by scroll * rate (rAF-throttled).
   * Disabled on reduced-motion + coarse pointers + small screens. */
  function initParallax() {
    if (REDUCED) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.innerWidth < 1024) return;
    var els = $all('[data-parallax]');
    if (!els.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var rate = parseFloat(el.getAttribute('data-parallax') || '0.1');
        if (!isFinite(rate)) rate = 0.1;
        rate = Math.max(-0.15, Math.min(0.15, rate));
        var delta = (r.top + r.height / 2 - vh / 2) * rate * -1;
        el.style.setProperty('--parallax-y', delta.toFixed(1) + 'px');
      });
    }
    function request() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
  }

  function boot() {
    initSearchOverlay();
    initSliders();
    initCounters();
    initAccordion();
    initModals();
    initToasts();
    initLazy();
    initSmoothScroll();
    initReveal();
    initParallax();
    refreshIcons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
