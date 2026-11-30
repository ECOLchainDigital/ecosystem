# ECOLchain Climate Intelligence — MVP 0.1

## What is included
- React + Vite territorial dashboard with territory and material filters.
- FastAPI endpoints for health, territory catalogue and dashboard response.
- PostgreSQL/PostGIS schema for territories, public-source provenance, emissions, waste records, organizations and impact metrics.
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
The dashboard shell, filters, API and database schema are scaffolded. The Climate TRACE, SEEG, SINIR+ and IBAMA source catalogue is present, but source ingestion, municipal boundary geometries, verified waste quantities and operational impact calculations are not yet implemented. Metrics intentionally return null until actual records are imported and validated.

## Next engineering tasks
1. Implement a Climate TRACE API client against the current official API documentation; store request metadata and raw payloads.
2. Add source-specific import jobs and data dictionaries for SEEG, SINIR+ and IBAMA.
3. Load official IBGE municipal geometries and link by IBGE code.
4. Add aggregation endpoints that query validated records from PostGIS.
5. Add tests for units, territorial joins, missing values, provenance and duplicate prevention.
6. Add authentication, secrets management, rate limiting, observability and production deployment before public launch.

## Data integrity rules
- Preserve source URL, dataset version and access timestamp.
- Do not attribute a facility's emissions to a CNPJ without reliable identity evidence.
- Keep source-reported, modeled, calculated and user-submitted values distinct.
- Never label estimated avoided emissions as certified carbon credits.
