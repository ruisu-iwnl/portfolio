# Portfolio theme archive

Three full redesign prototypes of the portfolio, built 2026-11-21 with the Web Ops designer, using the
[elayadesign/ai-design-skills](https://github.com/elayadesign/ai-design-skills) `landing-page-design` rules as reference
(one allowed typeface, fixed spacing scale, one motion curve, reveal-once scroll, reduced-motion support, no gradient backgrounds).
Each theme is plain HTML, CSS and JS with no framework, built from the real `resources/js/projects-data.js`, media and copy.

Preview: from the repo root run `python -m http.server 4173`, then open http://127.0.0.1:4173/themes/

| Folder | Theme | Look | Signature detail |
|---|---|---|---|
| `paper/` | Paper Desk (light) | Paper `#F4F1EA`, ink, one tomato accent, Manrope + Geist Mono | Numbered project ledger, tilting cursor-follow preview, taped photos |
| `sticker/` | Sticker Sheet (light, colour) | Cream, 2px ink outlines, 4 flat colours, Poppins | Tilted tiles, press-down buttons, `<dialog>` details, FLIP filter |
| `garden/` | Night Garden (dark) | `#131209`, one amber accent, Geist + Geist Mono | Vine that grows with scroll, hover-to-play video rows |

Known gaps (all three): contact is copy-email, mailto and WhatsApp only (no web3forms form), no og:image, no 404 or legal pages.
Cards with no media show a placeholder in Sticker Sheet (3) and Night Garden (4).
Every theme loads `../../resources/` for data and media, so keep this folder next to `resources/`.

To use one for real: copy its look onto the live sections (hero, projects, expertise, about, contact), restore the contact form,
add the og:image and 404, then run a QA pass at 1440 and 390 px before shipping.
