import httpx
from fastapi import APIRouter, HTTPException, Query
from typing import Optional

router = APIRouter(prefix="/api/v1/climate-trace", tags=["Climate TRACE"])

BASE_URL = "https://api.climatetrace.org/v7"

@router.get("/admins")
async def search_admin_areas(
    name: str = Query(..., min_length=2, description="Administrative area name"),
    level: Optional[int] = Query(None, ge=0, le=5),
    limit: int = Query(20, ge=1, le=100),
):
    """Search Climate TRACE/GADM administrative areas. IDs must be reviewed before use."""
    params = {"name": name, "limit": limit}
    if level is not None:
        params["level"] = level
    async with httpx.AsyncClient(timeout=25.0) as client:
        try:
            response = await client.get(f"{BASE_URL}/admins", params=params)
            response.raise_for_status()
            return {"source": "Climate TRACE", "query": params, "results": response.json()}
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail="Climate TRACE rejected the administrative-area query.") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="Climate TRACE API is temporarily unavailable.") from exc

@router.get("/emissions")
async def aggregate_emissions(
    gadm_id: str = Query(..., min_length=2, description="Verified Climate TRACE/GADM administrative area ID"),
    year: int = Query(2025, ge=2015, le=2035),
    gas: str = Query("co2e_100yr"),
    sectors: Optional[str] = Query(None, description="Comma-separated Climate TRACE sector IDs"),
):
    """Fetch aggregate emissions for one verified GADM administrative area."""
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
                "data": payload,
            }
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=exc.response.status_code, detail="Climate TRACE rejected the emissions query. Check the GADM ID, year and gas.") from exc
        except httpx.RequestError as exc:
            raise HTTPException(status_code=502, detail="Climate TRACE API is temporarily unavailable.") from exc
