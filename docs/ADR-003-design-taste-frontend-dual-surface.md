# ADR-003: Dual-Surface Architecture for `design-taste-frontend` Compliance + Full Interactive Studio

## Status
Proposed (Pending User Spec Approval)

## Context
`design-taste-frontend` (`tasteskill 2.5.1`) enforces strict company/product landing page invariants (1-section-per-screen `100svh` layout, equal `.wrap` edges, dealt color palette & typography pairing via `start.mjs`, dealt hero via `layout/deal.mjs`, dealt moments via `moments.mjs`, zero generic templates, and automated browser checks via `consistency.mjs`, `layout/check.mjs`, `copy-lint.mjs`, `perf.mjs`, and `gate.mjs`).
Conversely, an interactive multi-theme photobooth workspace needs full-screen camera viewfinders, theme drawers, sticker toolbars, countdown HUDs, and print animations that do not conform to fixed `100svh` marketing section tiles.

## Decision
Separate the application into two purpose-built, cleanly bridged surfaces on one origin:
1. **Editorial Showcase Surface (`/` -> `index.html`)**:
   - Strictly adheres to `design-taste-frontend` (`software` type) from top to bottom.
   - Uses dealt tokens (`start.mjs deal/css`), dealt hero (`layout/deal.mjs`), dealt moments (`moments.mjs`), dealt effect (`effects.mjs`), real tool marks (`icons.mjs`), and a live HTML `app-frame` demonstrating the `4 POSES · 1 SONG · 2 CITIES` booth interface.
   - Must pass `copy-lint.mjs`, `consistency.mjs`, `layout/check.mjs`, `perf.mjs`, and `gate.mjs` with `GATE: PASS`.
   - Includes lightweight inline query router: if `?b=<code>` is present on `/`, immediately redirects/navigates to `/booth?b=<code>` so viral short links work seamlessly.
2. **Interactive Photobooth Studio (`/booth` -> `booth.html`)**:
   - Full-featured React 19 + TypeScript studio built per `frontend-ui-engineering` and `accessibility-engineering` (WCAG 2.2 AA contrast, keyboard navigation, reduced-motion fallbacks, responsive mobile/tablet/desktop viewports).
   - Houses the 7 2026 theme engines, WebGL2 shader pipeline, Floyd-Steinberg thermal printer simulator, Web Audio LRC lyric stage, Purikura sticker/doodle editor, and cross-city Socket.IO / REST sync.

## Consequences
- **Positive**: Zero tension between landing page editorial craft (`tasteskill 2.5.1`) and rich interactive canvas/webcam studio ergonomics. Both surfaces feel cohesive and intentional.
- **Negative**: Requires maintaining shared brand tokens across both entries -> mitigated by sharing brand palette & typography definitions via a central generated/documented design-token layer.
