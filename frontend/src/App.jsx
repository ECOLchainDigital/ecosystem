import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const materials = ['Todos os materiais', 'Vidro', 'PET', 'Plásticos', 'Alumínio', 'Papel e papelão', 'Eletroeletrônicos'];
const territories = ['Estado de São Paulo', 'São Paulo (município)', 'Osasco', 'Campinas', 'Santos'];
const ibgeCodes = {'São Paulo (município)':'3550308','Osasco':'3534401','Campinas':'3509502','Santos':'3548500'};
const territoryCenters = {'São Paulo (município)':[-23.55,-46.63],'Osasco':[-23.53,-46.79],'Campinas':[-22.91,-47.06],'Santos':[-23.96,-46.33]};

function Status({ok}) { return <span className={`status ${ok ? 'online' : 'offline'}`}>{ok ? 'API conectada' : 'API indisponível'}</span>; }
function Metric({label, value, unit, note}) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{unit}</small><p>{note}</p></article>;
}

export default function App() {
  const [territory, setTerritory] = useState('São Paulo (município)');
  const [material, setMaterial] = useState(materials[0]);
  const [data, setData] = useState(null);
  const [apiOk, setApiOk] = useState(false);
  const [error, setError] = useState('');
  const [adminName, setAdminName] = useState('São Paulo');
  const [adminResults, setAdminResults] = useState(null);
  const [gadmId, setGadmId] = useState('');
  const [year, setYear] = useState('2025');
  const [climateResult, setClimateResult] = useState(null);
  const [climateError, setClimateError] = useState('');
  const [loadingClimate, setLoadingClimate] = useState(false);
  const [geometry, setGeometry] = useState(null);
  const [mapError, setMapError] = useState('');
  const [seegFile, setSeegFile] = useState(null);
  const [seegResult, setSeegResult] = useState(null);
  const [seegError, setSeegError] = useState('');
  const [seegLoading, setSeegLoading] = useState(false);

  async function validateSeegFile() {
    if (!seegFile) return;
    setSeegLoading(true); setSeegError(''); setSeegResult(null);
    const form = new FormData();
    form.append('file', seegFile);
    try {
      const response = await fetch(API + '/api/v1/seeg/validate-csv', {method:'POST', body:form});
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail?.message || JSON.stringify(json.detail) || 'Falha na validação');
      setSeegResult(json);
    } catch (e) { setSeegError(e.message); }
    finally { setSeegLoading(false); }
  }

  async function searchAdmin() {
    setClimateError(''); setAdminResults(null); setLoadingClimate(true);
    try {
      const response = await fetch(API + '/api/v1/climate-trace/admins?name=' + encodeURIComponent(adminName) + '&level=2');
      if (!response.ok) throw new Error((await response.json()).detail || 'Falha na busca territorial');
      setAdminResults(await response.json());
    } catch (e) { setClimateError(e.message); }
    finally { setLoadingClimate(false); }
  }

  async function loadEmissions() {
    setClimateError(''); setClimateResult(null); setLoadingClimate(true);
    try {
      const response = await fetch(API + '/api/v1/climate-trace/emissions?gadm_id=' + encodeURIComponent(gadmId) + '&year=' + year);
      if (!response.ok) throw new Error((await response.json()).detail || 'Falha ao consultar emissões');
      setClimateResult(await response.json());
    } catch (e) { setClimateError(e.message); }
    finally { setLoadingClimate(false); }
  }

  useEffect(() => {
    const code = ibgeCodes[territory];
    if (!code) {
      setGeometry(null);
      setMapError('Selecione um município para carregar a malha oficial do IBGE.');
      return;
    }
    let active = true;
    setGeometry(null);
    setMapError('');
    fetch(API + '/api/v1/ibge/municipalities/' + code + '/geometry')
      .then(r => { if (!r.ok) throw new Error('Não foi possível obter a geometria municipal do IBGE.'); return r.json(); })
      .then(json => { if (active) setGeometry(json.geojson); })
      .catch(e => { if (active) setMapError(e.message); });
    return () => { active = false; };
  }, [territory]);

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/v1/dashboard?territory=${encodeURIComponent(territory)}&material=${encodeURIComponent(material)}`)
      .then(r => { if (!r.ok) throw new Error('Falha ao consultar API'); return r.json(); })
      .then(json => { if (active) { setData(json); setApiOk(true); setError(''); } })
      .catch(() => { if (active) { setApiOk(false); setData(null); setError('Inicie a API para consultar os conectores e a disponibilidade das fontes.'); } });
    return () => { active = false; };
  }, [territory, material]);

  const sources = useMemo(() => data?.sources || [], [data]);
  const metrics = data?.metrics || {};
  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="https://ecolchain.com" target="_blank" rel="noreferrer"><span className="mark">E</span><span>ECOL<span className="accent">chain</span><small>CLIMATE INTELLIGENCE</small></span></a>
      <Status ok={apiOk} />
    </header>
    <section className="intro">
      <div><p className="eyebrow">INTELIGÊNCIA TERRITORIAL · MULTIMATERIAL</p><h1>Dados ambientais que<br/><em>movimentam a circularidade.</em></h1><p className="lead">Explore fontes públicas, emissões e oportunidades para conectar resíduos à indústria.</p></div>
      <div className="intro-tag">MVP · FASE 1<br/><b>São Paulo, Brasil</b></div>
    </section>
    <section className="filters">
      <label>Território<select value={territory} onChange={e=>setTerritory(e.target.value)}>{territories.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Material<select value={material} onChange={e=>setMaterial(e.target.value)}>{materials.map(m=><option key={m}>{m}</option>)}</select></label>
      <span className="updated">Consulta dinâmica · dados dependem da configuração das fontes</span>
    </section>
    {error && <div className="notice"><b>Conectividade:</b> {error} <code>{API}</code></div>}
    <section className="metrics">
      <Metric label="Emissões territoriais" value={metrics.emissions_value ?? '—'} unit={metrics.emissions_unit || 'tCO₂e'} note={metrics.emissions_note || 'Aguardando importação da fonte'} />
      <Metric label="Resíduos registrados" value={metrics.waste_value ?? '—'} unit={metrics.waste_unit || 'toneladas'} note={metrics.waste_note || 'Aguardando integração de dados'} />
      <Metric label="Organizações mapeadas" value={metrics.organizations_value ?? '—'} unit="organizações" note={metrics.organizations_note || 'Sem registros carregados'} />
      <Metric label="Impacto rastreado" value={metrics.impact_value ?? '—'} unit={metrics.impact_unit || 'tCO₂e'} note={metrics.impact_note || 'Exige evidência operacional'} />
    </section>
    <section className="content-grid">
      <article className="panel territory-panel">
        <div className="panel-heading"><div><p className="eyebrow">RECORTE GEOGRÁFICO</p><h2>Painel territorial</h2></div><span className="pill">Brasil · SP</span></div>
        <div className="real-map">
          <MapContainer key={territory} center={territoryCenters[territory] || [-23.55,-46.63]} zoom={territory === 'São Paulo (município)' ? 9 : 10} scrollWheelZoom={false} style={{height:'300px',width:'100%'}}>
            <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {geometry && <GeoJSON data={geometry} style={{color:'#16895b',weight:2,fillColor:'#39ae7b',fillOpacity:0.16}} />}
          </MapContainer>
        </div>
        <p className="footnote">{mapError || (geometry ? 'Limite municipal consultado na API de Malhas Territoriais do IBGE.' : 'Carregando geometria municipal do IBGE…')}</p>
        <p className="footnote">Visualização territorial inicial. Limites municipais e indicadores só serão exibidos após validação da malha geográfica e dos códigos IBGE.</p>
      </article>
      <article className="panel">
        <p className="eyebrow">ORIGEM E CONFIABILIDADE</p><h2>Fontes de dados</h2>
        <div className="source-list">{sources.length ? sources.map(s=><div className="source" key={s.id}><span className="source-dot"></span><div><b>{s.name}</b><small>{s.description}</small><small className="source-state">{s.status}</small></div></div>) : ['Climate TRACE','SEEG','SINIR+','IBAMA Dados Abertos'].map(s=><div className="source" key={s}><span className="source-dot muted"></span><div><b>{s}</b><small>Fonte prevista para integração</small></div></div>)}</div>
      </article>
    </section>
    <section className="panel climate-query">
      <p className="eyebrow">INTEGRAÇÃO AO VIVO · CLIMATE TRACE API V7</p>
      <h2>Consultar emissões territoriais</h2>
      <p className="footnote">Pesquise uma área administrativa na base GADM do Climate TRACE. Confira o identificador retornado antes de consultar emissões. O resultado é uma estimativa modelada da fonte, não um inventário municipal oficial.</p>
      <div className="query-controls">
        <label>Nome da área<input value={adminName} onChange={e=>setAdminName(e.target.value)} placeholder="Ex.: São Paulo" /></label>
        <button onClick={searchAdmin} disabled={loadingClimate}>Buscar área GADM</button>
      </div>
      {adminResults && <pre className="json-result">{JSON.stringify(adminResults.results, null, 2)}</pre>}
      <div className="query-controls second">
        <label>Identificador GADM<input value={gadmId} onChange={e=>setGadmId(e.target.value)} placeholder="Cole o ID retornado na busca" /></label>
        <label>Ano<select value={year} onChange={e=>setYear(e.target.value)}>{Array.from({length: new Date().getFullYear()-2020},(_,i)=>String(2021+i)).reverse().map(y=><option key={y}>{y}</option>)}</select></label>
        <button onClick={loadEmissions} disabled={loadingClimate || !gadmId.trim()}>Consultar emissões</button>
      </div>
      {loadingClimate && <p className="query-message">Consultando Climate TRACE…</p>}
      {climateError && <p className="query-error">{climateError}</p>}
      {climateResult && <><div className="result-meta">Fonte: {climateResult.source} · Ano: {climateResult.year} · Gás: {climateResult.gas} · Tipo: estimativa modelada</div><pre className="json-result">{JSON.stringify(climateResult.data, null, 2)}</pre><a className="source-link" href={climateResult.source_url} target="_blank" rel="noreferrer">Abrir consulta original no Climate TRACE ↗</a></>}
    </section>
    <section className="panel seeg-import">
      <p className="eyebrow">DADOS BRASILEIROS · IMPORTAÇÃO ASSISTIDA</p>
      <h2>Validar arquivo de emissões SEEG</h2>
      <p className="footnote">Envie um CSV baixado da fonte SEEG. A primeira versão valida um formato normalizado com as colunas: ibge_code, year, sector, gas, value e unit. A validação não grava os dados no banco.</p>
      <div className="query-controls">
        <label>Arquivo CSV<input type="file" accept=".csv,text/csv" onChange={e=>{setSeegFile(e.target.files?.[0] || null);setSeegResult(null);setSeegError('');}} /></label>
        <button onClick={validateSeegFile} disabled={!seegFile || seegLoading}>{seegLoading ? 'Validando…' : 'Validar arquivo'}</button>
      </div>
      {seegError && <p className="query-error">{seegError}</p>}
      {seegResult && <div className="seeg-summary"><b>Validação concluída — {seegResult.status}</b><p>{seegResult.rows_valid} linhas válidas · {seegResult.rows_invalid} linhas com erro</p><pre className="json-result">{JSON.stringify({preview:seegResult.preview,errors:seegResult.errors_preview},null,2)}</pre></div>}
    </section>
    <section className="panel opportunities">
      <div><p className="eyebrow">PRÓXIMA CAMADA</p><h2>Inteligência de oportunidades circulares</h2><p>O cruzamento entre geração, capacidade de processamento, demanda industrial e distância logística será habilitado à medida que as bases forem integradas e validadas.</p></div>
      <div className="opportunity-state"><span>01</span><b>Ingestão de dados</b><small>Em implementação</small></div><div className="opportunity-state"><span>02</span><b>Correspondência de materiais</b><small>Próxima etapa</small></div><div className="opportunity-state"><span>03</span><b>Impacto e rastreabilidade</b><small>Roadmap</small></div>
    </section>
    <footer>ECOLchain · Climate Intelligence <span>Estimativas, registros operacionais e impactos verificados serão identificados separadamente.</span></footer>
  </main>;
}