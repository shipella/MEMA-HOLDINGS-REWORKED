# MEMA Premium Rework — Vodacom Partner Ecommerce

> **Superseded for the React rework (December 2026):** this document describes the previous implementation, including PostgreSQL, mock payments and mock coverage. The current deployment uses Next.js + MySQL. See `docs/CPANEL-HOSTING.md` and `docs/rework/IMPLEMENTATION.md`. Do not use the old credentials or SQL setup below.

> Single source of truth for the premium rework: new public APIs, pages,
> components, i18n, promos, M-Pesa flow, env, setup and preview.
> Codebase root: `E:\OPENCODE_PROJECTS\MEMA\`

## 1. What changed (overview)

Vodacom partner shop rework — FWA routers, SME bundles, VodaFibre tiers
(VF30 55k → VF200 240k), Lipa Till, M-Kulima agri, M2M — with cart,
M-Pesa checkout (mock STK + WhatsApp fallback), coverage checker, EN/SW,
and CRM leads API.

- **Homepage:** `HeroV2` 5 slides (5G FWA → SME routers → Lipa → VodaFibre
  → M-Kulima), red-mesh dark shell, autoplay 6s, stagger 0.08s,
  `cubic-bezier(0.22,1,0.36,1)`, trust marquee.
- **Shop:** `/#products` (routers), `/#packages` (8 unlimited plans),
  `/#fibre` (VF30–VF200 + `<CoverageChecker/>`), `/#agri`, `/cart`.
- **Checkout:** `POST /api/orders` re-prices server-side, mock STK push,
  `wa.me/255763444442` fallback link.
- **Catalogue:** `lib/data/products.ts` — PRODUCTS, FIBRE_TIERS,
  PACKAGES, PROMOS, `formatTZS()`.
- **i18n:** `lib/i18n.ts` + `dictionaries/en.json` + `dictionaries/sw.json`
  (~110 mirrored keys), `mema_lang` + `mema:lang` event.
- **Cart:** `hooks/use-cart.tsx` + `lib/store/cart.ts`, key `mema_cart_v2`.

## 2. Quick start / setup

### Prerequisites

- Node.js 18+ / 20+, npm 9+
- PostgreSQL 14+ (or preview without DB — orders API falls back to mock)
- Git, PowerShell 5.1 (Windows)

### Install

```powershell
# from E:\OPENCODE_PROJECTS\MEMA\
npm install
npm install jose bcryptjs @prisma/client
npx prisma generate
npx prisma migrate dev   # skip in preview — mock fallback keeps shop working
npm run dev
# open http://localhost:3000
```

> `package.json` currently ships without `jose` / `bcryptjs` /
> `@prisma/client` — the `npm install <3 pkgs>` step above is **required**
> or `lib/auth.ts` + login route fail at build.

### Env (`.env`)

```env
# REQUIRED — JWT signing for CRM session (12h). App throws without it.
AUTH_SECRET=change-me-to-32-plus-random-chars

# Shop WhatsApp (sales). Code falls back to 255763444442 when empty/garbage.
NEXT_PUBLIC_MEMA_WHATSAPP=255763444442

# DB. When missing/unreachable, POST /api/orders returns { mock: true }.
DATABASE_URL=postgresql://user:pass@localhost:5432/mema
DIRECT_URL=postgresql://user:pass@localhost:5432/mema

# Canonical base URL used in links / metadata.
APP_BASE_URL=https://mema.co.tz
```

| Variable | Required | Default | Used by |
|----------|----------|---------|---------|
| `AUTH_SECRET` | Yes | — (throws) | `lib/auth.ts` `createToken`/`verifyToken` (HS256, 12h), cookie `crm_session` 12h |
| `NEXT_PUBLIC_MEMA_WHATSAPP` | No | `255763444442` | `lib/constants.ts` `getShopWhatsApp()`, `SHOP_WHATSAPP`, cart `MEMA_WHATSAPP_NUMBER`, `buildWhatsAppLink()` |
| `DATABASE_URL` | No (preview) / Yes (prod) | — (mock fallback) | `lib/db.ts` prisma, orders + leads persistence |
| `APP_BASE_URL` | No | `https://mema.co.tz` | metadata / share links |

Verify:

```powershell
npm run dev
# expect: ✓ Ready on http://localhost:3000
# visit /cart, /#fibre, toggle EN/SW, add ? — no console errors
npx tsc --noEmit   # optional type check
```

## 3. Public API reference

Base: `http://localhost:3000`. All JSON unless noted. Phone validation
everywhere = `validateMpesaPhone()` (`lib/store/cart.ts`): accepts
`07…` / `7…` / `255…` / `+255…` with spaces/dashes, normalises to
`255XXXXXXXXX` (`255[67]xxxxxxxx`), else 400.

Rate limits are in-memory per-process (`lib/rate-limit.ts`): key =
`<route>:<x-forwarded-for|x-real-ip|unknown>`. Behind proxies set
`x-forwarded-for`.

### POST /api/orders — checkout

Creates order, server **re-prices** every line from catalogue by
`id|slug` (client `priceTZS` ignored). Unknown id → 400. Max 50 lines,
qty 1–99.

- Limit: **10/h per IP** → 429 `{ error: "Too many requests" }`
- Persists via Prisma (`Order` + `OrderItem`); rolls back on unresolvable
  Package; falls back to `{ mock: true }` when DB unreachable.

**Request:**

```json
{
  "items": [{ "id": "fwa-zte-k12", "qty": 1 }],
  "phone": "0754000000",
  "method": "mpesa",
  "promo": "WELCOME10",
  "customerName": "Asha Juma",
  "customerEmail": "asha@example.com"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `items[] .id\|.slug` | string | Yes | catalogue id or slug (`fwa-*`, `sme-*`, `m2m-*`, `fibre-vf30-home`, `VF30`… or package slug). `qty`/`quantity` 1–99 default 1 |
| `phone` | string | Yes | M-Pesa MSISDN, normalised to `255…` |
| `method` | string | No | `mpesa`\|`visa`\|`cod`, case-insensitive, default `mpesa` |
| `promo`/`promoCode` | string | No | e.g. `WELCOME10` (case-insensitive). Invalid → still 201 with `promoError` |
| `customerName` | string | No | max 120, default `WhatsApp customer` |
| `customerEmail` | string | No | max 160, must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` when present |

**Response `201`:**

```json
{
  "orderId": "MEMA-20250101-7KQ2",
  "id": "uuid",
  "prismaId": 12,
  "mock": false,
  "status": "stk_sent",
  "stkId": "STK-MOCK-XXXXXX",
  "subtotalTZS": 135000,
  "discountTZS": 13500,
  "totalTZS": 121500,
  "promoCode": "WELCOME10",
  "promoError": null,
  "phone": "255754000000",
  "method": "mpesa",
  "whatsappLink": "https://wa.me/255763444442?text=Hello%20MEMA!...",
  "message": "STK push sent to 255754**** (mock ...). Complete the M-Pesa PIN prompt, or finish on WhatsApp."
}
```

- `status`: `stk_sent` (mpesa) | `pending` (visa/cod).
- Errors: 400 empty items / unknown product / bad phone / bad email /
  unresolvable Package, 429 too many, 500 save failed.

**curl:**

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"id":"fwa-zte-k12","qty":1}],"phone":"0754000000","method":"mpesa","promo":"WELCOME10"}'

# visa (no STK, pending + WhatsApp link)
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"slug":"5g-basic-30mbps","qty":2}],"phone":"+255754000000","method":"visa"}'

# unknown id → 400
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"id":"nope","qty":1}],"phone":"0754000000"}'
```

### POST /api/coverage — VodaFibre eligibility (mock)

- Limit: **30/h per IP** → 429. Accepts JSON **or** formData
  (`ward|area`, `phone`, `lang`).
- Rule (`lib/fibre/coverage.ts`): eligible when ward contains
  `kigamboni|goba|dodoma|mlimwa|bagamoyo|tegeta` (case-insensitive
  partial). Else callback triage.

**Request:** `{ ward, phone?, lang?: "en"|"sw" }`
(`area` alias accepted; phone optional but validated when present.)

**Response `200`:**

```json
{
  "eligible": true,
  "matchedArea": "Kigamboni",
  "ward": "Kigamboni — Vijibweni",
  "phone": "255754000000",
  "tiers": [{ "id": "VF30", "downMbps": 30, "priceTZS": 55000, "tier": "Essential", "name": "VF30 — 30 Mbps Essential" }],
  "message": "Good news! Fibre is live in Kigamboni — pick a plan below. Free router + install within 5 days."
}
```

**curl:**

```bash
curl -X POST http://localhost:3000/api/coverage \
  -H "Content-Type: application/json" \
  -d '{"ward":"Kigamboni","lang":"en"}'

curl -X POST http://localhost:3000/api/coverage \
  -H "Content-Type: application/json" \
  -d '{"ward":"Kigamboni","phone":"0754000000","lang":"sw"}'

# not covered → eligible:false + callback message
curl -X POST http://localhost:3000/api/coverage \
  -H "Content-Type: application/json" \
  -d '{"ward":"Arusha"}'
```

### GET / POST /api/leads — CRM leads

**GET** — gated. Requires `crm_session` cookie (login first).
Returns latest **50** leads, `signedContract` blob **omitted**.
No token → `401 { error: "Unauthorized" }`.

```bash
# login, save cookie, then list
curl -c jar.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"staff@mema.co.tz","password":"secret"}'
curl -b jar.txt http://localhost:3000/api/leads
```

**POST** — `multipart/form-data`. Limit **20/h per IP** → 429.
Contract file: max **5MB**, MIME `application/pdf|image/jpeg|image/png`
**plus magic-byte check** (`%PDF`, `FFD8FF`, `89504E47`), stored base64.

| Field | Required | Validation |
|-------|----------|------------|
| `name` | Yes | trim, max 120 |
| `phone` | Yes | `validateMpesaPhone` → `255…` |
| `planType` | Yes | max 60, must contain `FWA\|M2M\|LIPA\|MKULIMA\|M-KULIMA\|FIBRE\|FIBER\|FTTX\|DEDICATED\|SME` (case-insensitive) |
| `packageSelected` | No | max 200 |
| `location` | No | max 500 |
| `gpsLocation` | No | max 200 |
| `contract` | No | File, 5MB, pdf/jpg/png magic check |

```bash
curl -X POST http://localhost:3000/api/leads \
  -F "name=Asha Juma" -F "phone=0754000000" \
  -F "planType=FWA 5G Basic" -F "packageSelected=5G Basic — 30 Mbps" \
  -F "location=Goba, Dar" -F "contract=@/path/contract.pdf"
```

### POST /api/auth/login — staff login

- Limit: **5/min per IP** → 429 (brute-force guard).
- `POST { email, password }` → `200 { user: { id, email, name, role } }`
  + `Set-Cookie: crm_session=<HS256 JWT, 12h>; HttpOnly; SameSite=Lax; Path=/`
  (Secure in production). Cookie maxAge 12h matches JWT exp.
- Errors: 400 missing, 401 invalid (same message for unknown user /
  wrong password), 500 login failed / `AUTH_SECRET` missing.

```bash
curl -i -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"staff@mema.co.tz","password":"secret"}'
# → Set-Cookie: crm_session=eyJhbGciOi...
```

Related: `GET /api/auth/me` (session check), `POST /api/auth/logout`
(clears cookie). See `lib/auth.ts`.

## 4. Pages

| Route | File | What |
|-------|------|------|
| `/` | `app/page.tsx` + `components/hero-slider-v2.tsx` | HeroV2 5 slides (ids `5g-fwa`, `sme-routers`, `lipa`, `vodafibre`, `mkulima`), single CTA each, 6s autoplay, dots + 48px arrows, trust marquee, `locale` prop `en\|sw` |
| `/cart` | `app/cart/page.tsx` | items + qty stepper (48px), promo input (`WELCOME10`), subtotal/discount/total via `formatTZS`, `<MpesaCheckout/>`, track box `MEMA-YYYYMMDD-XXXX` (checks `lastOrder` in this browser), EN/SW toggle, trust row, WhatsApp help `wa.me/255763444442` |
| `/#fibre` | homepage fibre section + `components/fibre/coverage-checker.tsx` | VF30 55k / VF50 70k / VF75 100k / VF100 130k / VF200 240k + `<CoverageChecker lang defaultWard className/>` (API-first, local-mock fallback, EN/SW toggle, free-router panel) |
| `/#products` `/#packages` `/#agri` | `products-section`, `packages-section`, `agri-section` | grids of `<ProductCard/>` / `<PackageCard/>` / `<FibreTierCard/>` |

## 5. Components (new public surface)

### `hero-slider-v2.tsx` — `<HeroSliderV2 locale?>`

```tsx
import HeroSliderV2 from "@/components/hero-slider-v2";
<HeroSliderV2 locale="sw" />   // default "en"
import { HERO_V2_SLIDES } from "@/components/hero-slider-v2"; // slide data
```

5 slides, `|` marks accent word. Zero-dep motion (CSS + rAF parallax,
mouse ±26px / bg −18px, scroll 0.3/0.5). `prefers-reduced-motion` =
static. Images `/images/…` + Blob `fallbackImage` via `onError`.

### Commerce — `components/commerce/`

```tsx
import { ProductCard } from "@/components/commerce/product-card";
<ProductCard product={p} lang="en" index={0} />
// product: IProduct { id, slug, category m2m|fwa|fibre|sme|agri|lipa,
//   name {en,sw}, priceTZS, oldPriceTZS?, bonus?, image, specs[], badge? }

import { PackageCard } from "@/components/commerce/package-card";
// 8 unlimited plans, popular flag, red featured style

import { FibreTierCard, FibreTier } from "@/components/commerce/fibre-tier";
<FibreTierCard tier={t} lang="sw" index={2} />
// tier: IFibreTier { id VF30|VF50|VF75|VF100|VF200, downMbps, priceTZS, tier Essential|Family|Premium, name {en,sw} }
// Family = featured red. CTA: coverage link + add-to-cart (id `fibre-VF100`).
```

All cards: 48px CTAs, `-{percent}%` badge when `oldPriceTZS`,
Lipa-mdogo-mdogo hint ≥ TSh 100,000, `encodeURI` + `/placeholder.svg`
image fallback, stagger `index*80ms` entrance, EN/SW via `lang`.

### `coverage-checker.tsx` — `<CoverageChecker/>` (+ `components/coverage-checker.tsx` legacy re-export)

```tsx
import { CoverageChecker } from "@/components/fibre/coverage-checker";
<CoverageChecker lang="en" defaultWard="Goba" className="…" />
```

Ward + optional phone → `POST /api/coverage` → eligible ? tier groups
(Essential VF30–50 / Family VF75–100 / Premium VF200) + WhatsApp order
link : callback CTA. Local `checkCoverage()` fallback offline. EN/SW
toggle in header, 48px red CTA, `aria-live` result.

### `mpesa-checkout.tsx` — `<MpesaCheckout/>`

```tsx
import MpesaCheckout from "@/components/checkout/mpesa-checkout";
<MpesaCheckout lang={lang} onSuccess={(orderId, link) => toast.success(orderId)} />
// props: { totalTZS?, compact?, onSuccess?(orderId, whatsappLink), lang? }
```

Method radio (`mpesa|visa|cod`), M-Pesa phone input with live
`validateMpesaPhone`, CTA `Pay now · TSh X` → `POST /api/orders`
(`stk_sent|paid|pending|failed` status line, retry + green WhatsApp
fallback button, Lipa-mdogo-mdogo hint unless `compact`).
Must sit inside `<CartProvider>` (uses `useCart()`).

### Animations — `components/animations/`

```tsx
import { Reveal } from "@/components/animations/reveal";
<Reveal delay={0.16} threshold={0.15} as="div">…</Reveal>
// fade-up once on scroll into view, SSR-safe, reduced-motion = instant

import { Stagger, StaggerItem } from "@/components/animations/stagger";
import { Counter } from "@/components/animations/counter";   // tabular count-up
import { Marquee } from "@/components/animations/marquee";   // trust strip
```

Motion tokens: `lib/tokens.ts` `motion` — ease `[0.22,1,0.36,1]`,
`stagger 0.08`, durations 0.25/0.6/0.9, `staggerDelay(i)`.

## 6. Hooks / lib

### `hooks/use-cart.ts` — `useCart()` + `<CartProvider>`

```tsx
// app/layout.tsx
import { CartProvider } from "@/hooks/use-cart";
<html><body><CartProvider>{children}</CartProvider></body></html>

// any client component
const { items, count, totalTZS, add, addItem, setQty, remove, clear,
  promoCode, applyPromoCode, phone, setPhone, method, setMethod,
  checkoutViaWhatsApp, lastOrder, hydrated } = useCart();
add(product); add(product, 2); setQty(id, 3); // 0 removes
applyPromoCode("WELCOME10"); // → boolean
checkoutViaWhatsApp({ customerName }); // → { order, link } (status whatsapp)
```

Storage: canonical `mema_cart_v2` → `{ version:2, items, promoCode,
updatedAt }`; auto-migrates legacy `mema_cart` / `cart` (bare array or
`{items}` + `{id,name,price} ` shapes) then deletes legacy keys.
SSR-safe (empty until hydrate — gate cart UI on `hydrated`).
Throws outside provider. Toast on add (never breaks add).

### `lib/store/cart.ts` (pure, framework-free)

`CART_STORAGE_KEY`, `validateMpesaPhone` / `normalizeTzPhone`,
`calcSubtotal`, `applyPromo(code, subtotal)`, `calcTotals(items, promo)`,
`generateOrderNumber(date)` → `MEMA-YYYYMMDD-XXXX`,
`generateOrderId()` (uuid), `buildWhatsAppLink(items, totals, phone,
method, { shopNumber?, customerName?, orderNumber?, locale? })`,
`sanitizeLines` / `normalizeLegacyLine`, `toPrismaCartPayload` /
`toPrismaOrderPayload` (client `whatsapp→PENDING`, `stk_sent→PROCESSING`,
`paid→CONFIRMED`).

### `lib/data/products.ts`

`PRODUCTS` (FWA 105k–550k, SME 115k–250k, M2M, fibre anchor 55k,
Lipa 0, agri 95k–450k), `FIBRE_TIERS` (VF30 55k … VF200 240k),
`PACKAGES` (8: 4G 50k–115k, 5G 120k–600k), `PROMOS`,
`getProductBySlug` / `getProductsByCategory` / `getFibreTierById`.

### `lib/i18n.ts` + `dictionaries/`

```tsx
import { useLang, setLang, getLang, getDictionary, pick, localized, t, tx, formatTZS } from "@/lib/i18n";
const lang = useLang();            // subscribes to mema:lang
setLang("sw");                     // persists mema_lang + dispatches mema:lang
pick(product.name, lang);          // {en,sw} → string
t("Buy now", "Nunua", lang);
tx("nav.products", lang);          // dotted JSON lookup, fallback = path
formatTZS(105000);                 // → "TSh 105,000" (re-export, do not duplicate)
```

`mema_lang` is shared with navbar/homepage; `LANG_EVENT = "mema:lang"`.
Dictionaries `en.json`/`sw.json` mirror keys (`nav`, `hero`, `products`,
`packages`, `fibre`, `services`, `agri`, `cart`, `coverage`, `contact`,
`footer`, `promo`, `trust`, `common`…).

### `lib/constants.ts`

```ts
import { SHOP_WHATSAPP, MEMA_PHONE, MEMA_PHONE_ALT, MEMA_SUPPORT_EMAIL, getShopWhatsApp, MEMA_TEL_HREF } from "@/lib/constants";
SHOP_WHATSAPP; // "255763444442"
getShopWhatsApp(); // env NEXT_PUBLIC_MEMA_WHATSAPP (digits ≥9) else SHOP_WHATSAPP — never placeholder
```

### `lib/rate-limit.ts`

`rateLimit(key, limit, windowMs)` (in-memory Map), `getClientIp(req)`,
`maskPhone()` (first 6 + `****` for logs), `logErrorInfo()` (name+message
≤500 chars, no PII).

### `lib/promo.ts` (+ `lib/data/products.ts` PROMOS)

`WELCOME10` → 10% off, `FREEDELIVERY` → 0% goods (Dar fee waived,
`/cart` shows `FREE (Dar)`). `getPromo(code)` / `isValidPromo(code)` /
`promoDiscountTZS(code, subtotal)` (case-insensitive, active-only).

### `lib/tokens.ts` + `lib/fibre/coverage.ts`

Tokens: Vodacom red `#E60000`, Syne 800 + Manrope, radius 1rem,
`redGlow` shadows, mesh/glass, `hexToRgba`, `staggerDelay`,
`tailwindThemeTokens` / `shadcnCssVariables` (consumed by
`app/globals.css`, Tailwind v4 `@theme`).
Coverage: `COVERED_AREA_KEYWORDS`/`LABELS`, `checkCoverage(ward)`,
`getTierGroups()` (essential/family/premium), `coverageMessage(eligible,
lang, area)`.

## 7. TZS formatting

```ts
import { formatTZS } from "@/lib/data/products"; // or "@/lib/i18n" re-export
formatTZS(105000);  // "TSh 105,000"
formatTZS(0);       // "TSh 0"
```

Integers only (`Math.round`, `en-US` grouping). Throws on non-finite.
Always `TSh` prefix (never `TZS`/`/=`) in UI, API (`subtotalTZS`,
`totalTZS`), WhatsApp messages. Per-month suffix is UI-level:
`/mo` (en) / `/mwezi` (sw).

## 8. EN/SW usage

- Global toggle dispatches `mema:lang`; subscribe with `useLang()`.
- Catalogue names are `{ en, sw }` — render via `pick(name, lang)`.
- Static copy via `tx("coverage.title", lang)` (dictionaries).
- API `lang: "sw"` localises `tiers[].name` + `message`; HeroV2 takes
  `locale` prop; cart + checkout + coverage-checker each own an EN/SW
  toggle and stay in sync via the same event.

## 9. Promos — WELCOME10

- `WELCOME10`: 10% off subtotal, case-insensitive, computed identically
  client (`applyPromo`/`calcTotals`) and server (orders route).
  Invalid code → `promoError: "Code X is not valid"`, discount 0.
- `FREEDELIVERY`: 0% off goods, waives Dar fee (`/cart` badge).
- Try: add ZTE K12 (135,000) → apply `WELCOME10` → total `TSh 121,500`.

## 10. M-Pesa — mock (now) vs live Daraja (later)

**Now (mock):** no keys. `POST /api/orders` with `method:"mpesa"`
returns `status:"stk_sent"` + `stkId:"STK-MOCK-XXXXXX"`; UI shows
“STK push sent! Enter PIN” and always offers the WhatsApp fallback link.
`visa|cod` → `pending` + WhatsApp link. Phone validated but no network
call. Safe for preview/demos.

**Go-live (Daraja) checklist:**

1. Get Daraja creds (consumer key/secret, BusinessShortCode, passkey,
   callback URL `https://mema.co.tz/api/mpesa/callback`).
2. `npm install axios` (or fetch); add env `MPESA_CONSUMER_KEY`,
   `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`,
   `MPESA_CALLBACK_URL`, `MPESA_ENV=sandbox|production`.
3. Replace `mockStkId()` in `app/api/orders/route.ts` with OAuth +
   `mpesa/stkpush/v1/processrequest` call; persist `CheckoutRequestID`
   in `Order.notes`; map callback (`ResultCode 0` → `paid/CONFIRMED`).
4. Add `app/api/mpesa/callback/route.ts` (validate, idempotent update).
5. Keep WhatsApp link as fallback — do not remove.
6. Switch `mpesa-checkout.tsx` `paid` branch already handles
   `status:"paid"` — no UI change needed.

## 11. Preview steps (click-through)

```powershell
npm run dev
```

1. `/` — HeroV2 cycles 5 slides (6s), dots/arrows work, EN/SW flips copy.
2. `/#products` — add ZTE K12 → toast “added to cart”.
3. `/#fibre` — type `Goba` → eligible + 3 tier groups; type `Arusha` →
   callback message. Toggle SW.
4. `/cart` — qty steppers, apply `WELCOME10` (10% off), phone
   `0754000000`, `Pay now`.
5. Expect `STK push sent` + order `MEMA-…`; paste it in Track box →
   “Order found in this browser”.
6. `Finish on WhatsApp` opens `wa.me/255763444442?text=…` with order lines.
7. `POST /api/coverage` + `/api/orders` curls above return 200/201.
8. `POST /api/leads` without cookie → 401; login → 200 list (take 50).

## 12. Security notes (act before prod)

- [ ] **Rotate `Admin@mema.co.tz` / `Mema@2025` — compromised.** Change in
  DB + any seeded scripts, force logout (`POST /api/auth/logout` +
  rotate `AUTH_SECRET` to invalidate all JWTs).
- [ ] **Move uploads outside webroot.** Lead `contract` blobs are base64
  in DB today; if ever written to disk use a non-served dir + signed
  URLs, keep magic-byte + 5MB checks, scan uploads.
- [ ] **Add admin role gate.** `GET /api/leads` checks any valid JWT;
  require `user.role.name === "admin"` (or allowlist) + audit log.
- [ ] Set `AUTH_SECRET` ≥32 random chars; `Secure` cookie is prod-only —
  serve HTTPS always (HSTS already on in `next.config.mjs`).
- [ ] Rate limits are per-process memory — put a WAF/reverse-proxy limit
  in front for multi-instance prod.
- [ ] Never log PII — use `maskPhone()` + `logErrorInfo()` (already wired
  in routes).

## 13. File map (where to edit)

```
app/api/orders/route.ts        POST checkout (re-price, mock STK, 10/h)
app/api/coverage/route.ts      POST eligibility (30/h, EN/SW)
app/api/leads/route.ts         GET (auth, take 50) / POST (multipart, 20/h, 5MB)
app/api/auth/login|me|logout/  5/min login, 12h jose JWT cookie
app/cart/page.tsx              cart + promo + track MEMA-xxxx
components/hero-slider-v2.tsx  homepage HeroV2 (SLIDES, HERO_V2_SLIDES)
components/commerce/           product-card, package-card, fibre-tier
components/fibre/coverage-checker.tsx  canonical checker (+ components/coverage-checker.tsx legacy)
components/checkout/mpesa-checkout.tsx checkout widget
components/animations/         stagger, reveal, counter, marquee
hooks/use-cart.ts              CartProvider + useCart (mema_cart_v2)
lib/data/products.ts           PRODUCTS, FIBRE_TIERS, PACKAGES, PROMOS, formatTZS
lib/store/cart.ts              totals, promo, phone, WhatsApp, order ids
lib/i18n.ts + dictionaries/    en/sw 110 keys, mema_lang, mema:lang
lib/constants.ts               SHOP_WHATSAPP 255763444442
lib/rate-limit.ts              limits, maskPhone, logErrorInfo
lib/promo.ts                   WELCOME10, FREEDELIVERY
lib/fibre/coverage.ts          mock rule, tier groups
lib/auth.ts + lib/db.ts        jose/bcryptjs, prisma
prisma/schema.prisma           User, Lead, Order, Package, CartItem…
```

---
*Generated for the MEMA premium rework. API shapes verified against
`app/api/*/route.ts`; catalogue numbers against `lib/data/products.ts`;
WhatsApp `255763444442` against `lib/constants.ts`. Mock STK + coverage
rules are intentional placeholders until Daraja/GIS go live.*
