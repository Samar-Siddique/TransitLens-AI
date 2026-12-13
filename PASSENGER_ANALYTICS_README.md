# Passenger analytics patch
Extract this ZIP into the existing TransitLens root, allowing replacement of App.jsx, DashboardLayout.jsx and backend/main.py. Keep existing data, dependencies and configuration. No new runtime dependencies. Restart FastAPI and Vite. Open Passenger analytics in sidebar. The historical filters are independent of GTFS filters.

## Reproduction
From project root run `python scripts/prepare_passengers.py` with Poppler `pdftotext` installed and on PATH. The prebuilt CSV is included, so Poppler is not required for dashboard operation. Source PDFs are the four original files already in data/raw/passengers. CSV is used directly to avoid requiring additional storage dependencies.

## Validation
48 unique records: five annual years (2019, 2022–2025) and three January–September periods (2019, 2025, 2026), each with five modes and a reported total. Repeated source figures agree. Mode sums validated within 3,000 boardings (published rounding). Python compilation and direct endpoint function tested. Full application and browser tests not run here: DuckDB and frontend dependencies unavailable. Run `npm run typecheck` and `npm run build` in frontend locally. Check `/api/passengers/boardings` returns 48 records.

## Interpretation
2025 annual total 381,073,000; 2026 Jan–Sep total 289,614,000. Annual and partial-year comparisons are separate. Tram includes light rail. Missing years not estimated. No unique passenger or occupancy claims. CSV export includes selected period and mode across available years. PNG export per chart. Source: https://www.hsl.fi/hsl/tutkimukset/matkustajamaarien-seuranta
