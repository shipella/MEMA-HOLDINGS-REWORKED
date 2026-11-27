# public/images — served at `/images/*`

> T12 cleanup note. Homepage uses `/images/` URLs with Blob fallback, but the
> canonical image folder is the repo-root `images/` which Next.js does NOT serve.
> Only files inside `public/` are served. Today `public/images/` has 7 agri
> JPGs — everything else 404s unless copied/optimized here.

## What to do

1. Audit: `node scripts/optimize-images.mjs --copy-only`
2. Full convert (needs `npm install -D sharp`): `node scripts/optimize-images.mjs`
3. Small WebP files can be copied directly:
   ```powershell
   Copy-Item "images/pocket mifi stock.webp" "public/images/"
   Copy-Item "images/stock 4G.webp" "public/images/"
   ```

## Files >500KB that MUST be compressed before copying (do not copy raw)

| Source (`images/`) | Size | Target (`public/images/`) |
|---|---|---|
| SME BUNDLES.png | ~11.83 MB | SME-BUNDLES.webp |
| lipa front mema.png | ~9.79 MB | lipa-front-mema.webp |
| uprint front.png | ~8.02 MB | uprint-front.webp |
| LOVENESS KOWERO-AGRI LEAD.png | ~3.11 MB | LOVENESS-KOWERO-AGRI-LEAD.webp |
| NEEMA SHULETETE-LIPA LEAD.png | ~2.19 MB | NEEMA-SHULETETE-LIPA-LEAD.webp |
| 10.png | ~1.13 MB | 10.webp |
| 5g-router.png / atel-router.png | ~0.93 MB each | 5g-router.webp / atel-router.webp |
| MICHAEL KITULIZO- MANAGING DIRECTOR.png | ~0.80 MB | MICHAEL-KITULIZO-MANAGING-DIRECTOR.webp |

## next/image guidance

`next.config.mjs` already enables `formats: ['image/avif','image/webp']`.
Prefer:

```tsx
import Image from 'next/image';
<Image src="/images/SME-BUNDLES.webp" alt="SME bundles" width={1080} height={720} priority={false} />
```

over raw `<img src="/images/...">` so AVIF/WebP negotiation + responsive
`deviceSizes` apply. Keep raw `<img>` + Blob fallback only where the
legacy homepage already relies on it.
