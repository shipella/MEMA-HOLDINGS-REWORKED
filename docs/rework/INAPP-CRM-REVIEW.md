# CRM rework — InApp reference study and mapping

Reference studied page by page (preview.themewagon.com/inapp):
`index.html`, `inventory.html`, `create-product.html`, `reports.html`,
`signin.html`, `signup.html`, `404-error.html`, `docs.html`.

## Reference design language

- Poppins throughout; ink `#171717`, body `#262626`, muted `#525252`, borders `#e5e5e5`
- Primary coral `#e66239`, radius 8px buttons / 6–12px cards, flat white surfaces
- 240px white sidebar: logo, sentence-case group labels, icon+label links;
  active link = coral tint background + coral text
- 60px white topbar: sidebar toggle (panel icon in a light square), breadcrumb,
  right side = notification bell with red count badge + round avatar (dropdowns)
- Page titles ~24px regular weight with a muted subtitle; primary action top-right
- Dashboard: four pastel stat cards (coral/green/cyan/amber tints, solid icon chips),
  white mini-stat rows with delta + View link, grouped bar chart card, donut
  "Overall Information" card with counters, product/activity lists with thumbnails
  and pastel status pills
- Inventory: boxed search + Filter/Excel/PDF ghost buttons, table with light-gray
  header row, thumbnail+name cells, quiet edit/delete icon actions, pagination footer
- Create product: white form card, two-column fields, full-width select/file/textarea,
  primary + clear buttons
- Reports: white stat cards with up/down delta lines, chart card with segmented
  toggle buttons, top-products list
- Sign-in/up: centered bordered card, logo, labeled inputs, full-width coral button
- 404: oversized number + single CTA; Docs: simple content typography

## Mapping onto MEMA CRM (all routes/data unchanged)

- Shell (`components/crm-nav.tsx`, `styles/crm.css`): white 240px sidebar with
  tinted active links and a desktop icon rail (76px) via the topbar toggle;
  60px topbar with animated notifications dropdown (live counts: pending orders,
  new Lipa applications, low-stock catalogue items) and profile dropdown
  (identity, role chip, settings, website, sign-out); Escape/outside-click close
  with focus restoration; mobile off-canvas drawer with overlay
- Dashboard metrics: InApp pastel tint cards with solid icon chips (coral, green,
  cyan, amber); pipeline bars use the same palette; panels become bordered
  white cards with 16px headings
- Records/commerce tables: inventory pattern (light header row, row hover,
  pill status selects); toolbar search is a boxed input; forms use the
  create-product card pattern (white card, 8px inputs, coral focus ring)
- Animations: sidebar slide/collapse, dropdown pop, page fade-up, button hover
  lift + press scale, pipeline bar transitions, overlay fade; all disabled under
  `prefers-reduced-motion`
- **Sign-in page kept exactly as before** (green story panel, red button,
  Space Grotesk/Manrope) — its rules are preserved verbatim at the end of
  `styles/crm.css`; verified computed colors unchanged

Accessibility adjustments vs the template: the template's exact coral
(`#e66239`) fails text contrast (white text 3.4:1), so buttons use the deeper
accessible coral `#c2410c` (5.18:1) and text-on-tint uses `#a83c17` (5.6:1);
stat icon chips use darker solids. Axe (WCAG 2/2.1 AA) is clean on catalogue,
dashboard, leads, orders and settings pages.

Screenshots: `docs/rework/vodacom/crm-dashboard-inapp.png`,
`crm-catalogue-inapp.png`, `crm-catalogue-fixture.png`,
`crm-shell-collapsed-fixture.png`, `invoice-preview-fixture.png`.

## Verification (final build)

- `npm run build` + typecheck — pass
- `npm run test` — 22/22 · `npm run test:http` — 47/47
- `npm run test:e2e` — 37 passed (6 synthetic-fixture tests skipped in this mode)
- `npm run test:commerce-ui` — 6/6, including the new shell test
  (notifications dropdown with live pending-order count, profile menu,
  Escape/focus restore, sidebar collapse expand/collapse)
- Axe WCAG 2/2.1 AA — clean on catalogue, dashboard, leads, orders, settings;
  includes `/crm/login` and `/crm/preview` at desktop + mobile in the e2e suite
- Real-database browser check: logged in as the seeded administrator; sidebar
  shows the real name/role; bell badge reflects the pending test order

⭐ Final Review Score (local UI self-assessment):
- Score: 9.0/10
- Verdict: PASS
- jakub-krehel findings: template coral failed contrast (deepened to accessible
  shades), avatar accessible-name mismatch (CSS-rendered initials), table column
  squeeze (min-width + scroll), sign-in overline color drift (restored) — all fixed
- designer-skills findings: single coral emphasis per view, grouped forms/lists,
  tinted active navigation (figure-ground), continuous sidebar/topbar chrome
- Remaining polish (non-blocking): long sidebar labels wrap to two lines;
  dashboard charts remain the existing pipeline bars (no chart library change)
