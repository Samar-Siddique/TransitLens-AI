# TransitLens AI — Frontend V3

HSL scheduled public transport analytics dashboard. This refactor preserves the V2 chart behavior and backend contract.

## Run locally

Start the existing FastAPI backend on port 8000. In this folder:

```sh
npm ci
npm run dev
npm run typecheck
npm run build
```

Open http://localhost:5173. Vite proxies `/api` to the backend. Set `VITE_API_URL` for deployment and configure backend CORS.

## Architecture

- `App.jsx`: composition only; connects theme, filters and query results to sections.
- `hooks/`: theme persistence, draft/applied filters and TanStack Query server state.
- `services/api.ts`: typed Axios request boundary and endpoint registry.
- `features/`: network, temporal, distribution, advanced and methodology sections.
- `components/dashboard/`: hero, filter form and KPI grid.
- `components/layout/`: navigation and header.
- `components/charts/`: shared chart panel, map, headway and treemap views.
- `lib/chart-options.js`: shared ECharts configuration and series builders.
- `components/ui/`: existing shadcn-style primitives; Tailwind and Radix Slot.

Query keys include endpoint and applied filters. Requests support cancellation, five-minute freshness, one retry, and manual invalidation. Endpoints now fetch concurrently rather than in batches of three. If local backend load is excessive, limit concurrency in the service layer.

## Interpretation and limitations

Scheduled journeys are not observed passenger trips. Map groups stop-mode records into spatial cells at low zoom, not actual route geometries. OpenStreetMap tiles require internet and no API key; dark appearance uses a CSS filter. Follow the OSM tile usage policy for deployment. Headway focused view displays quartiles and median; full range includes extreme gaps. CSV exports endpoint records; PNG exports standard ECharts panels. No live tracking or chatbot. Backend unchanged.

## Verification status

Source syntax checked with the TypeScript parser. Full dependency installation, type checking, production build and browser/API integration must be verified locally. This is a staged architecture refactor: existing JSX charts remain JavaScript; full TypeScript migration and ESLint are not included. Run `npm run format` to normalize formatting with Prettier.
