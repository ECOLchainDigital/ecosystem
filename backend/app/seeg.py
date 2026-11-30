import csv
import io
from fastapi import APIRouter, File, HTTPException, UploadFile

router = APIRouter(prefix="/api/v1/seeg", tags=["SEEG"])

REQUIRED_COLUMNS = {"ibge_code", "year", "sector", "gas", "value", "unit"}

@router.post("/validate-csv")
async def validate_seeg_csv(file: UploadFile = File(...)):
    """Validate a user-downloaded SEEG CSV before ingestion. No source data is fabricated."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a CSV file downloaded from the SEEG dataset.")
    raw = await file.read()
    if len(raw) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="CSV exceeds the 20 MB MVP limit.")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded.")
    sample = text[:4096]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    reader = csv.DictReader(io.StringIO(text), dialect=dialect)
    headers = {h.strip().lower() for h in (reader.fieldnames or [])}
    missing = sorted(REQUIRED_COLUMNS - headers)
    if missing:
        raise HTTPException(status_code=422, detail={"message": "CSV header does not match ECOLchain's normalized import template.", "missing_columns": missing, "required_columns": sorted(REQUIRED_COLUMNS)})
    rows = []
    errors = []
    for line, row in enumerate(reader, start=2):
        normalized = {str(k).strip().lower(): (v or "").strip() for k, v in row.items() if k}
        try:
            code = normalized["ibge_code"]
            year = int(normalized["year"])
            value = float(normalized["value"].replace(",", "."))
            if len(code) != 7 or not code.isdigit():
                raise ValueError("ibge_code must contain 7 digits")
            if year < 1970 or year > 2035:
                raise ValueError("year outside accepted range")
            if not normalized["unit"] or not normalized["gas"] or not normalized["sector"]:
                raise ValueError("sector, gas and unit are required")
            rows.append({"ibge_code": code, "year": year, "sector": normalized["sector"], "gas": normalized["gas"], "value": value, "unit": normalized["unit"]})
        except (ValueError, KeyError) as exc:
            errors.append({"line": line, "error": str(exc)})
        if len(rows) + len(errors) >= 100000:
            errors.append({"line": line, "error": "MVP import limit of 100,000 rows reached"})
            break
    return {
        "source": "SEEG CSV supplied by user",
        "filename": file.filename,
        "rows_valid": len(rows),
        "rows_invalid": len(errors),
        "errors_preview": errors[:50],
        "preview": rows[:10],
        "status": "validated_not_persisted",
        "note": "This endpoint validates and previews the uploaded file. Persisting records requires matching the selected SEEG release and confirming its data dictionary."
    }
