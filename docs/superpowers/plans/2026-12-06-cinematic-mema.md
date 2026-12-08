# Cinematic MEMA Implementation Plan

**Goal:** Replace the restrained first rework with the approved cinematic hybrid, preserving business content, brand colors, MySQL APIs and accessible interactions.

**Architecture:** Rebuild the shared product hero and add a scoped cinematic stylesheet. One lifecycle-managed motion component owns GSAP section reveals and Lenis on fine-pointer desktop; native scrolling remains on phones and under reduced motion. Preserve existing semantic content, forms, catalogue and CRM contracts.

**Visual thesis:** A charcoal stage, oversized geometric headlines, a red-lit actual router and glass product-navigation dock; photographic merchant and cooperative chapters give the other two products their own identities. White editorial sections provide breathing room. The CRM gains a dark navigational rail, clearer operational hierarchy and restrained depth, not decorative moving data.

**References:** Slider Revolution Spatial Scenes (layered depth), Liquid Glass Cursor (bold composition and selective glass), Drop Line (product focus); Moderato's Cinematic Landing Hero on 21st.dev (GSAP context cleanup, depth staging). No reference assets, brand copy or WordPress plugin source are copied.

**Asset provenance:** Existing supplied MEMA/Vodacom images only. Original CSS atmospheres and existing Three.js signal rings support the hardware photograph. No invented customers, live transactions or endorsements.

## Tasks

- [x] Preserve before screenshots for comparison.
- [x] Add browser regressions for full-width composition, motion pause, reduced motion and keyboard-safe showcase selection; run against existing build to establish failure.
- [x] Rebuild `components/site/hero.tsx`: semantic single heading, product scenes, supporting feature labels, manual product dock, scene-wide motion pause, fine-pointer depth and GSAP entrance.
- [x] Add `components/site/site-motion.tsx`: scoped once-only section entrances, one Lenis instance on eligible desktop, cleanup on route changes.
- [x] Add `styles/cinematic.css`: floating glass navigation, immersive dark hero, editorial solutions, tactile product cards, photographic story, refined forms and footer; native responsive layouts at 320–1440px.
- [x] Refine `styles/crm.css` and login presentation, retaining real-data and preview disclosure behavior.
- [x] Rebuild production, run unit/HTTP/browser and automated accessibility checks; fix defects before the review.
- [x] Capture desktop/phone evidence, compare with before, report a criterion-based score and unresolved database verification.

## Acceptance

`npm test`, `npm run typecheck`, `npm run build`, `npm run test:http`, `npm run test:e2e`, and `npm audit` must pass. No public layout overflow at 320, 390, 768, 1024 or 1440px. Motion pauses on demand and avoids offscreen/background work; reduced motion renders complete static scenes. Showcase changes retain keyboard focus. No backend changes or deployment implied. A score of 9+ is a target, not a substitute for inspection.
