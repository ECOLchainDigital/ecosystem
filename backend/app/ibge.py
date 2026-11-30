import httpx
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/api/v1/ibge", tags=["IBGE"])
BASE = "https://servicodados.ibge.gov.br/api/v1/localidades"

@router.get("/municipalities")
async def municipalities(state: str = Query("SP", min_length=2, max_length=2)):
    """Return official IBGE municipality codes and names for a Brazilian state."""
    state_ids = {"SP": 35, "MG": 31, "RJ": 33, "ES": 32}
    uf_id = state_ids.get(state.upper())
    if not uf_id:
        raise HTTPException(status_code=400, detail="UF not enabled in this MVP. Supported: SP, MG, RJ, ES.")
    url = f"{BASE}/estados/{uf_id}/municipios"
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.get(url, params={"orderBy": "nome"})
            response.raise_for_status()
            rows = response.json()
            return {
                "source": "IBGE API de Localidades",
                "source_url": str(response.url),
                "state": state.upper(),
                "count": len(rows),
                "municipalities": [{"ibge_code": str(x["id"]), "name": x["nome"], "state": state.upper()} for x in rows],
            }
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail="IBGE locality API returned an error.") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="IBGE locality API is temporarily unavailable.") from exc

@router.get("/municipalities/{ibge_code}/geometry")
async def municipality_geometry(ibge_code: str):
    """Fetch official IBGE municipal boundary as GeoJSON for map rendering."""
    if not ibge_code.isdigit() or len(ibge_code) != 7:
        raise HTTPException(status_code=400, detail="Provide a seven-digit IBGE municipality code.")
    url = f"https://servicodados.ibge.gov.br/api/v3/malhas/municipios/{ibge_code}"
    params = {"formato": "application/vnd.geo+json", "qualidade": "intermediaria", " nivel": "1"}
    params = {"formato": "application/vnd.geo+json", "qualidade": "intermediaria"}
    async with httpx.AsyncClient(timeout=40.0) as client:
        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return {"source": "IBGE Malhas Territoriais", "source_url": str(response.url), "ibge_code": ibge_code, "geojson": response.json()}
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail="IBGE malhas API returned an error.") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="IBGE malhas API is temporarily unavailable.") from exc
