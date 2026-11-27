# WEBSITE/ — DEPRECATED (frozen, do not delete)

> T12 cleanup. This legacy static site is **deprecated and frozen**.
> Source of truth is the Next.js app in `app/` (+ `components/`, `public/`).

## Status

- FROZEN — no new features, no bug fixes except security headers.
- NOT DELETED — kept for reference (cart logic, copy, static assets).
- `mema-crm/` (PHP) is likewise frozen.

## Redirect note

- Production serves the Next.js app (`next start` / `node app.js`), NOT `WEBSITE/index.html`.
- If this folder is ever statically hosted, add a redirect — currently only a
  commented-out `<meta http-equiv="refresh">` placeholder exists at the top of
  `WEBSITE/index.html` (left disabled intentionally so local file preview still works).
- Canonical redirect when needed: `WEBSITE/*` → `/` (Next.js app).

## What not to do

- Do not import from `WEBSITE/` into `app/`.
- Do not copy `WEBSITE/images/*` into `public/` without running
  `node scripts/optimize-images.mjs` (several PNGs are 8–12 MB).
- Do not delete the cart code here — port it to the Next.js cart before removing.
