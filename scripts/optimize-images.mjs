/**
 * Image optimization helper (T12 cleanup).
 *
 * Goal: convert heavy PNG/JPEG in `images/` (>500KB) to WebP in `public/images/`
 * so Next.js can serve them from `/images/*` without 404 risk.
 *
 * Large files detected (Sort-Object Length -Descending):
 * - images/SME BUNDLES.png            ~11.83 MB  -> SME-BUNDLES.webp
 * - images/lipa front mema.png        ~ 9.79 MB  -> lipa-front-mema.webp
 * - images/uprint front.png           ~ 8.02 MB  -> uprint-front.webp
 * - images/LOVENESS KOWERO-AGRI LEAD.png ~3.11 MB
 * - images/NEEMA SHULETETE-LIPA LEAD.png ~2.19 MB
 * - images/10.png                     ~ 1.13 MB
 * - images/5g-router.png / atel-router.png ~0.93 MB each
 * - images/MICHAEL KITULIZO- MANAGING DIRECTOR.png ~0.80 MB
 *
 * Usage:
 *   1. npm install -D sharp          # one-time (not in package.json yet)
 *   2. node scripts/optimize-images.mjs
 *   3. node scripts/optimize-images.mjs --copy-only   # just print copy commands
 *
 * Without sharp installed the script runs in audit mode: it lists files >500KB,
 * prints equivalent `cwebp` / `magick` commands, and exits 0 without touching binaries.
 * No binary conversion is done by the agent (no tools) — run this locally.
 *
 * Manual fallback (if sharp unavailable):
 *   cwebp -q 75 "images/SME BUNDLES.png" -o "public/images/SME-BUNDLES.webp"
 *   cwebp -q 75 "images/lipa front mema.png" -o "public/images/lipa-front-mema.webp"
 *   cwebp -q 75 "images/uprint front.png" -o "public/images/uprint-front.webp"
 * Or PowerShell copy for small files already WebP-ready:
 *   Copy-Item "images/pocket mifi stock.webp" "public/images/"
 *   Copy-Item "images/stock 4G.webp" "public/images/"
 *
 * next/image guidance: next.config.mjs already sets
 *   images: { formats: ['image/avif','image/webp'] }
 * so importing from `/images/*.webp` gets automatic AVIF/WebP negotiation.
 * Prefer `import Image from 'next/image'` over raw `<img src="/images/...">`.
 */

import { readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'images');
const DEST = join(ROOT, 'public', 'images');
const LIMIT_BYTES = 500 * 1024;
const args = new Set(process.argv.slice(2));

async function main() {
  if (!existsSync(SRC)) {
    console.error(`[optimize-images] missing dir: ${SRC}`);
    process.exit(1);
  }
  if (!existsSync(DEST)) mkdirSync(DEST, { recursive: true });

  const entries = readdirSync(SRC).filter((f) =>
    ['.png', '.jpg', '.jpeg'].includes(extname(f).toLowerCase()),
  );

  const rows = entries
    .map((f) => ({ file: f, bytes: statSync(join(SRC, f)).size }))
    .sort((a, b) => b.bytes - a.bytes);

  const heavy = rows.filter((r) => r.bytes > LIMIT_BYTES);
  console.log(`[optimize-images] scanned ${rows.length} raster files, ${heavy.length} over 500KB.`);
  for (const r of heavy) {
    const mb = (r.bytes / 1048576).toFixed(2);
    const safe = r.file.replace(/\s+/g, '-').replace(/\.png$/i, '.webp').replace(/\.jpe?g$/i, '.webp');
    console.log(`  NEED_COMPRESS ${mb} MB  "${r.file}" -> "public/images/${safe}"`);
    console.log(`    cwebp -q 75 "images/${r.file}" -o "public/images/${safe}"`);
  }

  if (args.has('--copy-only')) return;

  let sharp = null;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.log('[optimize-images] sharp not installed — audit only. Run: npm install -D sharp');
    console.log('[optimize-images] No files written (safe mode).');
    return;
  }

  for (const r of heavy) {
    const safe = r.file.replace(/\s+/g, '-').replace(/\.png$/i, '.webp').replace(/\.jpe?g$/i, '.webp');
    const from = join(SRC, r.file);
    const to = join(DEST, safe);
    if (existsSync(to)) {
      console.log(`  SKIP exists: ${safe}`);
      continue;
    }
    await sharp(from).webp({ quality: 75 }).toFile(to);
    console.log(`  WROTE ${safe}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
