# Campus App — design direction (Mobbin system)

Installed via `npx getdesign@latest add mobbin`; source tokens live in `DESIGN.md` at the project root. This app maps that system onto React Native with system fonts (Saans is commercial; closest substitute Inter/system at weights 652→700, 456→500, 300→300).

## Tokens in use

- **Canvas:** gallery white `#ffffff` (light) / `#141414` ink (dark). Cards white on white, separated by hairline `#f0f0f0` (light) / `#2b2b2b` (dark) — no shadows, fills do the elevation.
- **Ink:** `#141414` primary text and primary CTA fill; `on-primary` white. Dark mode inverts (white primary, ink labels).
- **Soft surfaces:** `#f3f3f3` (nav pill, secondary buttons), `#f0f0f0` form fields with no border at rest (border appears only as 2px ink focus ring in web).
- **One accent:** electric blue `#0066ff` (light) / `#6aa9ff` (dark) reserved for decisions — links, info badges, overlay badges, active timeline accents. Never for primary CTAs.
- **Status colors kept minimal:** green/amber/red pastel tints exist only for payment/approval state badges (confirmed/pending/rejected) so money state stays unambiguous; they are not decorative.
- **Geometry:** inputs and media tiles 16px, content cards 24px, every interactive control a stadium pill (`radius.pill` = 9999). Login logo tile at 30% squircle (56px box, 17px radius).
- **Type scale (native weights):** display headings 56/44/32 at weight 700 with 1.0–1.13 line-height, body 16 at 500, captions 12 at 500; zero tracking.
- **Hero:** inverse ink block (`theme.primary`) with on-primary text and blue eyebrow — Mobbin's featured/inverse surface. In dark mode it flips to a white block on ink canvas.
- **Sidebar (≥768px):** white/ink surface with pill nav rows; active row is primary fill + on-primary label. Bottom tabs on phones keep the same primary tint.

## Layout rules

- Mobile (<768px): bottom tabs; forms in a 24px auth card.
- Desktop (≥768px): fixed 232px sidebar, max content width 1120px, cards at 16px padding with 24px radius.
- Empty states explain what happens next; destructive actions stay separated.

## Rejected reference cues

No gradients, colored section bands, or extra accent hues beyond blue + muted status pastels. No Awwwards/GLM palettes (navy, yellow, green) — the earlier brief is superseded by this Mobbin file for UI tokens; security and data architecture decisions from those docs are unchanged.
