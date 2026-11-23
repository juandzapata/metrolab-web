# metrolab-web

MetroLab Web: MVP for metrology and industrial instrumentation lab classes.

- **Instruments**: technical records, calibration schedule (upcoming / due today / overdue / no date), search, filters and archiving.
- **Tests**: ordered readings, chart with mean line, sample standard deviation, type A uncertainty of the mean, comparison against a reference (error, correction, % error), and copy-on-edit to preserve originals.
- **Availability**: planned time and stops, operating time and % availability with explained calculation.

Data is stored only in the browser (IndexedDB). No backend, no accounts.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # calculation tests (node --test)
npm run build    # static export to out/
```

Stack: Next.js 15 (static export), Tailwind CSS, Dexie, Recharts. Deploys to Vercel with no extra configuration.
