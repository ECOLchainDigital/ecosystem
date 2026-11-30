from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic_settings import BaseSettings

from .climate_trace import router as climate_trace_router
from .ibge import router as ibge_router
from .seeg import router as seeg_router


class Settings(BaseSettings):
    cors_origins: str = "http://localhost:5173"

    class Config:
        env_file = ".env"


settings = Settings()
app = FastAPI(
    title="ECOLchain Climate Intelligence API",
    version="0.2.1",
    description="API territorial para dados climáticos e economia circular.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[item.strip() for item in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(climate_trace_router)
app.include_router(ibge_router)
app.include_router(seeg_router)

SOURCE_CATALOG = [
    {
        "id": "climate-trace",
        "name": "Climate TRACE",
        "description": "Estimativas modeladas de emissões por fonte, setor e território.",
        "status": "Consulta API v7 implementada; falta validação operacional",
    },
    {
        "id": "ibge",
        "name": "IBGE",
        "description": "Códigos oficiais de municípios e malhas territoriais.",
        "status": "Consulta de localidades e geometria GeoJSON implementada",
    },
    {
        "id": "seeg",
        "name": "SEEG",
        "description": "Estimativas brasileiras de emissões e remoções de GEE.",
        "status": "Validador de CSV implementado; persistência pendente",
    },
    {
        "id": "sinir",
        "name": "SINIR+",
        "description": "Painéis e informações públicas sobre resíduos sólidos.",
        "status": "Conector pendente; avaliar disponibilidade de dados e formatos",
    },
    {
        "id": "ibama",
        "name": "IBAMA Dados Abertos",
        "description": "Conjuntos públicos relacionados a resíduos e atividades cadastradas.",
        "status": "Conector pendente; identificar datasets e dicionários",
    },
]


@app.get("/api/v1/health")
async def health():
    return {
        "status": "ok",
        "service": "ecolchain-climate-intelligence",
        "version": "0.2.1",
    }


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
    territory: str = Query("São Paulo (município)"),
    material: str = Query("Todos os materiais"),
):
    metrics = {
        "emissions_value": None,
        "emissions_unit": "tCO2e",
        "emissions_note": "Aguardando consulta territorial e validação da série",
        "waste_value": None,
        "waste_unit": "toneladas",
        "waste_note": "Aguardando base pública de resíduos",
        "organizations_value": None,
        "organizations_note": "Sem registros importados",
        "impact_value": None,
        "impact_unit": "tCO2e",
        "impact_note": "Exige evidência operacional e metodologia definida",
    }
    return {
        "territory": territory,
        "material": material,
        "metrics": metrics,
        "sources": SOURCE_CATALOG,
        "data_status": "connectors_available_ingestion_pending",
        "disclaimer": (
            "Indicadores só serão exibidos após ingestão, validação "
            "e registro de proveniência."
        ),
    }
