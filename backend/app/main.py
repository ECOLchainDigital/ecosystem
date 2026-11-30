from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    climate_trace_base_url: str = "https://api.climatetrace.org"
    climate_trace_api_key: Optional[str] = None
    cors_origins: str = "http://localhost:5173"

    class Config:
        env_file = ".env"

settings = Settings()
app = FastAPI(title="ECOLchain Climate Intelligence API", version="0.1.0", description="API territorial para dados climáticos e economia circular.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SOURCE_CATALOG = [
    {"id": "climate-trace", "name": "Climate TRACE", "description": "Estimativas de emissões por fonte, setor e território.", "status": "Configurável; integração de dados em andamento"},
    {"id": "seeg", "name": "SEEG", "description": "Estimativas brasileiras de emissões e remoções de GEE.", "status": "Conector planejado"},
    {"id": "sinir", "name": "SINIR+", "description": "Painéis e informações públicas sobre resíduos sólidos.", "status": "Conector planejado"},
    {"id": "ibama", "name": "IBAMA Dados Abertos", "description": "Conjuntos públicos relacionados a resíduos e atividades cadastradas.", "status": "Conector planejado"},
]

@app.get("/api/v1/health")
async def health():
    return {"status": "ok", "service": "ecolchain-climate-intelligence", "version": "0.1.0"}

@app.get("/api/v1/territories")
async def territories():
    return [
        {"name": "Estado de São Paulo", "ibge_code": "35", "level": "state"},
        {"name": "São Paulo (município)", "ibge_code": "3550308", "level": "municipality"},
        {"name": "Osasco", "ibge_code": "3534401", "level": "municipality"},
        {"name": "Campinas", "ibge_code": "3509502", "level": "municipality"},
        {"name": "Santos", "ibge_code": "3548500", "level": "municipality"},
    ]

@app.get("/api/v1/dashboard")
async def dashboard(
    territory: str = Query("Estado de São Paulo"),
    material: str = Query("Todos os materiais"),
):
    # No fabricated metrics: values remain null until source datasets are ingested and validated.
    return {
        "territory": territory,
        "material": material,
        "metrics": {
            "emissions_value": None,
            "emissions_unit": "tCO2e",
            "emissions_note": "Aguardando importação e validação da fonte",
            "waste_value": None,
            "waste_unit": "toneladas",
            "waste_note": "Aguardando integração de dados",
            "organizations_value": None,
            "organizations_note": "Sem registros carregados",
            "impact_value": None,
            "impact_unit": "tCO2e",
            "impact_note": "Exige evidência operacional e metodologia definida",
        },
        "sources": SOURCE_CATALOG,
        "data_status": "no_data_loaded",
        "disclaimer": "Indicadores só serão exibidos após ingestão, validação e registro de proveniência.",
    }
