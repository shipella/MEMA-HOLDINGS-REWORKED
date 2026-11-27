/* ─────────────────────────────────────────────────────────────
 * MEMA Holdings — Lead form validation + CSRF attach (T4)
 * Vanilla JS, no framework. Defer-loaded after js/ui.js.
 * Lucide icons only. No console output — user feedback via
 * window.memaToast (app.js) and inline .error elements.
 *
 * Tanzanian phones accepted: 07XXXXXXXX / 06XXXXXXXX (10 digits),
 * 2557XXXXXXXX / 2556XXXXXXXX (12 digits), +2557XXXXXXXX.
 * Normalized to 255XXXXXXXXX before submit.
 * ─────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var MAX = { name: 120, email: 190, phone: 20, location: 500, message: 2000, service: 80 };
  // 255 + 9 digits starting 6/7 (Vodacom/Halotel/Tigo/Airtel mobile ranges).
  var RE_TZ_LOCAL = /^0[67]\d{8}$/;
  var RE_TZ_FULL = /^255[67]\d{8}$/;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function toast(msg, type) {
    try {
      if (typeof window.memaToast === 'function') window.memaToast(msg, type);
    } catch (e) { /* toast is progressive enhancement */ }
  }

  /** Normalize any user-typed TZ phone to 255XXXXXXXXX, or '' when invalid. */
  function normalizeTzPhone(raw) {
    if (raw === null || raw === undefined) return '';
    var d = String(raw).trim().replace(/[\s\-().]/g, '');
    if (d.charAt(0) === '+') d = d.slice(1);
    if (RE_TZ_LOCAL.test(d)) d = '255' + d.slice(1);
    if (RE_TZ_FULL.test(d)) return d;
    return '';
  }

  function validEmail(v) {
    if (!v) return true; // optional on lead forms
    return /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/.test(v);
  }

  function setError(input, message) {
    var wrap = input.closest('.form-control') || input.parentElement;
    var err = wrap ? $('.error', wrap) : null;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (!err && wrap) {
        err = document.createElement('p');
        err.className = 'error';
        err.setAttribute('role', 'alert');
        wrap.appendChild(err);
      }
      if (err) {
        if (!err.id) err.id = 'err-' + (input.name || 'field') + '-' + Math.random().toString(36).slice(2, 7);
        err.textContent = message;
        input.setAttribute('aria-describedby', err.id);
      }
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      if (err) err.remove();
    }
  }

  /** Validate one lead form. Returns { ok, data } — data.phone normalized. */
  function validate(form) {
    var ok = true;
    var get = function (n) { return $('[name="' + n + '"]', form); };
    var name = get('name');
    var phone = get('phone');
    var email = get('email');
    var location = get('location');
    var message = get('message');
    var service = get('service');
    var data = {};

    if (name) {
      var nv = name.value.trim().replace(/\s+/g, ' ');
      if (nv.length < 2) { setError(name, 'Please enter your full name (min 2 characters).'); ok = false; }
      else if (nv.length > MAX.name) { setError(name, 'Name is too long (max 120 characters).'); ok = false; }
      else { setError(name, ''); data.name = nv; }
    }
    if (phone) {
      var norm = normalizeTzPhone(phone.value);
      if (!norm) {
        setError(phone, 'Enter a valid Tanzanian number, e.g. 0754 123 456 or +255 754 123 456.');
        ok = false;
      } else { setError(phone, ''); data.phone = norm; }
    }
    if (email && email.value.trim() !== '') {
      var ev = email.value.trim();
      if (ev.length > MAX.email || !validEmail(ev)) { setError(email, 'Enter a valid email address.'); ok = false; }
      else { setError(email, ''); data.email = ev; }
    }
    if (location && location.value.length > MAX.location) { setError(location, 'Location is too long (max 500 characters).'); ok = false; }
    else if (location) { setError(location, ''); data.location = location.value.trim(); }
    if (message && message.value.trim() === '' && message.hasAttribute('required')) { setError(message, 'Please tell us what you need.'); ok = false; }
    else if (message && message.value.length > MAX.message) { setError(message, 'Message is too long (max 2000 characters).'); ok = false; }
    else if (message) { setError(message, ''); data.message = message.value.trim(); }
    if (service && service.hasAttribute('required') && !service.value) { setError(service, 'Please choose a service.'); ok = false; }
    else if (service) { setError(service, ''); }

    return { ok: ok, data: data };
  }

  /* ── CSRF attach ────────────────────────────────────────────
   * Server renders <input type="hidden" name="_csrf" value="…">
   * via mema_csrf() (includes/helpers.php). This module:
   * 1. Warns (toast) if a POST form has no token — never silently drops.
   * 2. Mirrors the token into <meta name="csrf-token"> for fetch().
   * 3. Adds fetch() helper that always sends X-CSRF-Token. */
  function csrfToken(scopeForm) {
    var fromForm = scopeForm ? $('input[name="_csrf"]', scopeForm) : null;
    if (fromForm && fromForm.value) return fromForm.value;
    var any = $('input[name="_csrf"]');
    if (any && any.value) return any.value;
    var meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? (meta.getAttribute('content') || '') : '';
  }

  function ensureCsrf(form) {
    var token = csrfToken(form);
    var meta = document.querySelector('meta[name="csrf-token"]');
    if (token && !meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'csrf-token');
      meta.setAttribute('content', token);
      document.head.appendChild(meta);
    }
    if (!token && (form.method || '').toLowerCase() === 'post') {
      toast('Session expired — please reload the page and try again.', 'error');
      return '';
    }
    return token;
  }

  /** fetch() wrapper that attaches CSRF + same-origin credentials. */
  function csrfFetch(url, options) {
    options = options || {};
    options.credentials = options.credentials || 'same-origin';
    options.headers = Object.assign({}, options.headers || {});
    var token = csrfToken();
    if (token && !options.headers['X-CSRF-Token']) options.headers['X-CSRF-Token'] = token;
    if (!options.headers['X-Requested-With']) options.headers['X-Requested-With'] = 'XMLHttpRequest';
    return fetch(url, options);
  }

  function initLeadForms() {
    $all('form[data-lead], form[action*="/contact"], form[action*="/request-service"]').forEach(function (form) {
      // Live phone normalization hint on blur.
      var phone = $('[name="phone"]', form);
      if (phone) {
        phone.setAttribute('inputmode', 'tel');
        phone.setAttribute('autocomplete', 'tel');
        phone.setAttribute('placeholder', phone.getAttribute('placeholder') || '0754 123 456');
        phone.addEventListener('blur', function () {
          if (phone.value.trim() === '') return;
          var norm = normalizeTzPhone(phone.value);
          if (!norm) setError(phone, 'Enter a valid Tanzanian number, e.g. 0754 123 456 or +255 754 123 456.');
          else setError(phone, '');
        });
        phone.addEventListener('input', function () {
          if (phone.hasAttribute('aria-invalid')) {
            var norm = normalizeTzPhone(phone.value);
            if (norm) setError(phone, '');
          }
        });
      }
      var name = $('[name="name"]', form);
      if (name) name.setAttribute('autocomplete', 'name');

      form.setAttribute('novalidate', 'novalidate'); // our messages (EN) win over native bubbles
      form.addEventListener('submit', function (ev) {
        var res = validate(form);
        var token = ensureCsrf(form);
        if (!res.ok || !token) {
          ev.preventDefault();
          var firstBad = $('[aria-invalid="true"]', form);
          if (firstBad) firstBad.focus();
          toast('Please fix the highlighted fields and try again.', 'error');
          return;
        }
        // Write back the normalized 255… number so the server sees one format.
        if (phone && res.data.phone) phone.value = res.data.phone;
      });
    });
    window.memaForms = { validate: validate, normalizeTzPhone: normalizeTzPhone, csrfFetch: csrfFetch, csrfToken: csrfToken };
    window.memaPhone = { normalize: normalizeTzPhone, isValid: function (v) { return normalizeTzPhone(v) !== ''; } };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLeadForms);
  } else {
    initLeadForms();
  }
})();
