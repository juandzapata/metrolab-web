# metrolab-web

MetroLab Web: MVP for metrology and industrial instrumentation lab classes.

- **Instruments**: technical records, calibration schedule (upcoming / due today / overdue / no date) with a calibration ruler, search, filters and archiving.
- **Tests**: ordered readings with a live preview while typing; an interactive chart where readings can be dragged (or nudged with arrow keys) in a sandbox that never touches the saved test, with "Save as copy"; mean, sample standard deviation, type A uncertainty of the mean, comparison against a reference (error, correction, % error); a guided procedure with typeset equations and an n simulator; copy-on-edit to preserve originals.
- **Availability**: planned time and stops drawn on a shift tape at exact length, operating time and % availability with explained calculation.
- **Calibrations**: multipoint calibration against a standard (rising/falling runs): error, correction, % of interval, hysteresis, indication-vs-reference and error charts, copy-on-edit.
- **Industrial signals**: 4–20 mA / 0–10 V scaling in both directions (signal → PLC indication, value → expected signal), extrapolation warning, prediction mode, and a standard-vs-measured investigation.

Data is stored only in the browser (IndexedDB). No backend, no accounts.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # calculation tests (node --test src/lib/*.test.ts)
npm run build    # static export to out/
```

Stack: Next.js 15 (static export), Tailwind CSS v4, Dexie. Charts are hand-built SVG (`src/components/SeriesPlot.tsx`, `src/components/XYPlot.tsx`); equations use the small kit in `src/components/Math.tsx`. Deploys to Vercel with no extra configuration (every push to `main` deploys).

## Design

- `PRODUCT.md`: users, purpose and product principles.
- `DESIGN.md`: the visual system ("explorable explanation"): tokens, per-magnitude hues (`--tone`), typography and component rules. Tokens live in `src/app/globals.css`.
