# TransitLens AI backend
Extract the backend directory into the TransitLens project root. Keep data/processed unchanged. From project root with existing venv activated:

    python -m uvicorn backend.main:app --reload

Swagger: http://127.0.0.1:8000/docs
In a second terminal: python backend/smoke_test.py

All analytics endpoints accept optional start_date, end_date (YYYY-MM-DD, inclusive GTFS service dates), mode (Bus/Tram/Train/Metro/Ferry), route_id (GTFS ID). Responses are JSON arrays except overview, filters and health. Missing correlations are null. Distances are treated as km based on the notebook shape check. Headways are same service date/route/direction/shape departure gaps, including long gaps; box plot can use min, q1, median, q3, max as five-number summary (not Tukey whiskers). Stops dynamically weight stop_times by selected trip occurrences. Hourly averages use service-day labels and departure clock hours; missing hour/mode combinations should be filled with zero by frontend. Overview daily mean uses dates with selected activity. Hourly denominators use network dates between first and last selected activity. No actual passenger or live data. CORS allows local Vite and Next development ports. No external API keys needed. Local-only development server; no authentication. Requirements are minimum versions, existing environment can be reused.
