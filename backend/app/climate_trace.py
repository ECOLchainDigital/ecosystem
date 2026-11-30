import httpx
from fastapi import APIRouter, HTTPException, Query
from typing import Optional

router = APIRouter(prefix="/api/v1/climate-trace", tags=["Climate TRACE"])
BASE_URL = "https://api.climatetrace.org/v7"

@router.get("/admins")
async def search_admin_areas(
    name: str = Query(..., min_length=2, description="Administrative area name"),
    level: int = Query(2, ge=0, le=2, description="0=country, 1=state, 2=municipality/district"),
    limit: int = Query(20, ge=1, le=100),
):
    """Search GADM administrative areas. Confirm the returned ID and level before querying."""
    params = {"name": name, "level": level, "limit": limit}
    async with httpx.AsyncClient(timeout=25.0) as client:
        try:
            response = await client.get(f"{BASE_URL}/admins", params=params)
            response.raise_for_status()
            return {"source": "Climate TRACE", "query": params, "results": response.json()}
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail=f"Climate TRACE admin search failed: {exc.response.text[:500]}") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="Climate TRACE API is temporarily unavailable.") from exc

@router.get("/emissions")
async def aggregate_emissions(
    gadm_id: str = Query(..., min_length=2, description="Verified Climate TRACE/GADM administrative area ID"),
    year: int = Query(2025, ge=2015, le=2035),
    gas: str = Query("co2e_100yr"),
    sectors: Optional[str] = Query(None, description="Comma-separated Climate TRACE sector IDs"),
):
    """Fetch aggregated modeled emissions for a verified GADM administrative area."""
    params = {"gadmId": gadm_id, "year": year, "gas": gas}
    if sectors:
        params["sectors"] = sectors
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.get(f"{BASE_URL}/sources/emissions", params=params)
            response.raise_for_status()
            payload = response.json()
            return {
                "source": "Climate TRACE",
                "source_url": str(response.url),
                "gadm_id": gadm_id,
                "year": year,
                "gas": gas,
                "data_type": "modeled_emissions_estimate",
                "attribution": "Climate TRACE",
                "license": "CC BY 4.0; check exceptions for underlying external datasets",
                "data": payload,
            }
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail=f"Climate TRACE emissions query failed: {exc.response.text[:500]}") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="Climate TRACE API is temporarily unavailable.") from exc
