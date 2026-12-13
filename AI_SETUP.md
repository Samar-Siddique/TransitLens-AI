# TransitLens AI Assistant — additive patch
Extract at project root. No existing files are replaced. Back up before manual edits.

## Backend
Copy `.env.assistant.example` to `.env.assistant` at project root. Fill keys locally; never commit this file (add `.env.assistant` to `.gitignore`). Model name is configurable; confirm availability in Google AI Studio. Digitransit requires a subscription key. No extra Python dependencies beyond existing FastAPI/Pydantic.

In `backend/main.py`, after `app` is created, add:
```python
from .ai.router import router as assistant_router
app.include_router(assistant_router)
```
Change existing CORS `allow_methods=['GET']` to `allow_methods=['GET', 'POST']` if using cross-origin frontend. Restart from root: `python -m uvicorn backend.main:app --reload`.

## Frontend
In `frontend/src/App.jsx`, add import:
```jsx
import AssistantPanel from "./features/assistant/AssistantPanel";
```
Inside App, before return, add:
```jsx
const handleAssistantAction = (action) => {
  if (action.filters) {
    filterState.setDraft(action.filters);
    filterState.setFilters(action.filters);
  }
  document.getElementById(action.section)?.scrollIntoView({ behavior: "smooth" });
};
```
Immediately before closing `</DashboardLayout>` add:
```jsx
<AssistantPanel dark={theme.dark} onAction={handleAssistantAction} />
```
Optional live snapshot integration: inside App add `const [liveSnapshot, setLiveSnapshot] = useState(undefined);` and import useState from React. Pass `live={liveSnapshot}` to AssistantPanel and `onSnapshot={setLiveSnapshot}` to LiveTrackingSection. In LiveTrackingSection.tsx pass that callback to LiveMonitor, declare its optional prop type `(vehicles: Vehicle[] | undefined) => void` (import type Vehicle from ./vehicle), and inside LiveMonitor add:
```tsx
useEffect(() => {
  onSnapshot?.(lastUpdated == null ? undefined : vehicles);
}, [vehicles, lastUpdated, onSnapshot]);
useEffect(() => () => onSnapshot?.(undefined), [onSnapshot]);
```
Declare the same optional callback prop on the outer LiveTrackingSection and forward it to LiveMonitor. No new MQTT connection. If not wired, assistant will ask user to start tracking but cannot read the snapshot.

Run `npm run typecheck`, `npm run build`, `npm run dev` from frontend. Test in browser.

## Scope and limits
Gemini classifies requests into fixed tools; Python calculates numbers from existing APIs. No arbitrary SQL or code execution. Passenger charts appear in chat; passenger dashboard navigation works, but its internal year/mode filters are not synchronized. Scheduled dashboard filters are synchronized. Monthly passenger counts are unavailable. Journey planning uses geocoding and a configurable Digitransit GraphQL plan query; API schema, model availability, and live credentials require local verification. It uses current departure defaults, not user-specified departure times. Live counts require optional wiring above; no vehicle-follow or live mode filter control from chat. Chat history is session-only. Questions are sent to Gemini; do not enter sensitive personal data. This is a local demo, not a public authenticated/rate-limited service.
