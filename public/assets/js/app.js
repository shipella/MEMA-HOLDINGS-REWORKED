/* MEMA Holdings — base interactions (T3). Defer-loaded. Lucide only, no emoji. */
(function () {
  'use strict';

  function initIcons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      } else {
        // Lucide CDN may still be loading (both defer) — retry briefly.
        var tries = 0;
        var t = setInterval(function () {
          tries += 1;
          if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
            clearInterval(t);
          } else if (tries > 25) {
            clearInterval(t);
          }
        }, 200);
      }
    } catch (e) { /* icons are progressive enhancement */ }
  }

  function initNavbar() {
    var bar = document.getElementById('mema-navbar');
    if (!bar) return;
    var onScroll = function () {
      bar.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileMenu() {
    var btn = document.getElementById('mema-hamburger');
    var menu = document.getElementById('mema-mobile-menu');
    if (!btn || !menu) return;
    var iconOpen = 'menu';
    var iconClose = 'x';
    btn.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      menu.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      var icon = btn.querySelector('[data-lucide], svg');
      if (icon) {
        // Swap lucide icon by re-rendering <i>.
        btn.innerHTML = '<i data-lucide="' + (open ? iconClose : iconOpen) + '"></i>';
        initIcons();
      }
    });
    menu.addEventListener('click', function (ev) {
      var a = ev.target.closest('a');
      if (!a) return;
      menu.hidden = true;
      menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  function initWishlist() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.wishlist-btn');
      if (!btn) return;
      var on = btn.classList.toggle('is-active');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Add to wishlist');
    });
  }

  function initHeroDots() {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var slides = hero.querySelectorAll('.hero__bg img');
    var dots = hero.querySelectorAll('.hero__dots button');
    if (slides.length < 2 || dots.length < 2) return;
    var i = 0;
    var timer = null;
    var go = function (n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-current', k === i); });
      dots.forEach(function (d, k) { d.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    };
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () {
        go(k);
        restart();
      });
    });
    var restart = function () {
      if (timer) clearInterval(timer);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      timer = setInterval(function () { go(i + 1); }, 6000);
    };
    restart();
  }

  // Minimal toast API used by T4+ forms: window.memaToast(msg, type).
  function initToasts() {
    window.memaToast = function (msg, type) {
      var stack = document.getElementById('mema-toasts');
      if (!stack) return;
      var el = document.createElement('div');
      el.className = 'toast' + (type === 'error' ? ' toast--error' : type === 'success' ? ' toast--success' : '');
      el.setAttribute('role', 'status');
      var icon = type === 'error' ? 'circle-alert' : type === 'success' ? 'circle-check' : 'info';
      el.innerHTML = '<i data-lucide="' + icon + '"></i><span></span>';
      el.querySelector('span').textContent = String(msg || '');
      stack.appendChild(el);
      initIcons();
      setTimeout(function () {
        el.style.opacity = '0';
        el.style.transition = 'opacity 300ms ease';
        setTimeout(function () { el.remove(); }, 320);
      }, 4200);
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initIcons(); initNavbar(); initMobileMenu(); initWishlist(); initHeroDots(); initToasts();
    });
  } else {
    initIcons(); initNavbar(); initMobileMenu(); initWishlist(); initHeroDots(); initToasts();
  }
})();
