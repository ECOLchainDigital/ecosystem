# ECOLchain Climate Intelligence — MVP 0.2

## What is included
- React + Vite territorial dashboard with territory and material filters.
- Leaflet map rendering official municipal GeoJSON returned by the IBGE Malhas API.
- FastAPI health, dashboard and territory endpoints.
- Climate TRACE v7 administrative-area search and aggregate-emissions request proxy.
- IBGE API endpoints for municipality catalogue and municipal geometry.
- SEEG CSV validation/preview endpoint for a normalized six-column template.
- PostgreSQL/PostGIS schema for territories, source provenance, emissions, waste records, organizations and impact metrics.
- Docker Compose development environment.
- Explicit empty states: no emissions, waste or impact numbers are fabricated.

## Run locally
Requirements: Docker Desktop with Docker Compose.

```bash
docker compose up --build
```

Open:
- Frontend: http://localhost:5173
- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/v1/health

## Useful API routes
- `GET /api/v1/climate-trace/admins?name=Sao%20Paulo&level=2` — search Climate TRACE/GADM administrative areas. Confirm the returned ID before use.
- `GET /api/v1/climate-trace/emissions?gadm_id=<verified-id>&year=2025` — request modeled emissions for a verified area.
- `GET /api/v1/ibge/municipalities?state=SP` — list municipalities and official IBGE codes.
- `GET /api/v1/ibge/municipalities/3550308/geometry` — fetch GeoJSON municipal boundary.
- `POST /api/v1/seeg/validate-csv` — validate and preview a user-provided CSV file.

## SEEG CSV validation template
The initial validator expects these normalized column names (case-insensitive):
`ibge_code,year,sector,gas,value,unit`

It validates seven-digit IBGE codes, year, numeric values and required descriptors. This is **not yet a native importer for every SEEG download format**. A dataset-specific mapping must be created from the selected SEEG release and its data dictionary. The current endpoint validates and previews rows; it does not persist them.

## Run without Docker
Backend:
```bash
cd backend
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend in another terminal:
```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL=http://localhost:8000` in `frontend/.env.local` if the API is hosted elsewhere.

## Current implementation boundary
The React dashboard, FastAPI routes, IBGE municipal GeoJSON display, Climate TRACE request proxy and SEEG CSV validator are implemented in code. **They have not yet been executed end-to-end in a deployed environment.** Climate TRACE query compatibility and returned data shape must be tested against the live API. SEEG upload is validation/preview only, not persistence. SINIR+ and IBAMA ingestion connectors are not implemented. PostGIS tables exist, but the API does not yet persist or aggregate imported records. No verified waste quantities or calculated impact KPIs are available yet.

## Next engineering tasks
1. Run Docker Compose and verify frontend build, API health and PostGIS initialization.
2. Test Climate TRACE GADM search and emissions query; capture API response fixtures and add tests.
3. Verify IBGE municipality geometry response and render geometry for selected municipalities.
4. Map the current SEEG release's real CSV schema to the normalized template, then implement persistent ingestion.
5. Identify specific downloadable datasets and data dictionaries for SINIR+ and IBAMA before building connectors.
6. Add PostGIS persistence and aggregate endpoints; calculate indicators only from validated records.
7. Add automated tests, authentication, secrets management, rate limiting, observability and production deployment before public launch.

## Data integrity rules
- Preserve source URL, dataset version and access timestamp.
- Do not attribute a facility's emissions to a CNPJ without reliable identity evidence.
- Keep source-reported, modeled, calculated and user-submitted values distinct.
- Never label estimated avoided emissions as certified carbon credits.
