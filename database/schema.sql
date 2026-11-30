CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS territories (
  id BIGSERIAL PRIMARY KEY,
  ibge_code VARCHAR(7) UNIQUE NOT NULL,
  name TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('country','state','municipality')),
  geom geometry(MultiPolygon, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS data_sources (
  id BIGSERIAL PRIMARY KEY,
  source_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  license TEXT,
  dataset_version TEXT,
  accessed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'planned'
);

CREATE TABLE IF NOT EXISTS emissions (
  id BIGSERIAL PRIMARY KEY,
  source_id BIGINT REFERENCES data_sources(id),
  territory_id BIGINT REFERENCES territories(id),
  source_record_id TEXT,
  sector TEXT,
  gas TEXT,
  year INTEGER NOT NULL,
  value NUMERIC,
  unit TEXT NOT NULL,
  value_type TEXT NOT NULL CHECK (value_type IN ('reported','estimated','calculated')),
  methodology TEXT,
  confidence TEXT,
  raw_payload JSONB,
  UNIQUE(source_id, source_record_id, year, gas)
);

CREATE TABLE IF NOT EXISTS waste_records (
  id BIGSERIAL PRIMARY KEY,
  source_id BIGINT REFERENCES data_sources(id),
  territory_id BIGINT REFERENCES territories(id),
  material TEXT NOT NULL,
  quantity NUMERIC,
  unit TEXT,
  record_date DATE,
  origin_name TEXT,
  destination_name TEXT,
  evidence_url TEXT,
  data_quality TEXT,
  raw_payload JSONB
);

CREATE TABLE IF NOT EXISTS organizations (
  id BIGSERIAL PRIMARY KEY,
  legal_name TEXT NOT NULL,
  cnpj VARCHAR(14),
  organization_type TEXT,
  territory_id BIGINT REFERENCES territories(id),
  source_id BIGINT REFERENCES data_sources(id),
  identity_confidence NUMERIC CHECK (identity_confidence BETWEEN 0 AND 1),
  evidence_url TEXT
);

CREATE TABLE IF NOT EXISTS impact_metrics (
  id BIGSERIAL PRIMARY KEY,
  territory_id BIGINT REFERENCES territories(id),
  material TEXT,
  metric_key TEXT NOT NULL,
  value NUMERIC,
  unit TEXT NOT NULL,
  calculation_method TEXT,
  methodology_version TEXT,
  evidence_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS territories_geom_idx ON territories USING GIST (geom);
CREATE INDEX IF NOT EXISTS emissions_territory_year_idx ON emissions (territory_id, year);
CREATE INDEX IF NOT EXISTS waste_territory_material_idx ON waste_records (territory_id, material);
