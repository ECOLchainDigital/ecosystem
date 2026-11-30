import { useEffect, useMemo, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const materials = ['Todos os materiais', 'Vidro', 'PET', 'Plásticos', 'Alumínio', 'Papel e papelão', 'Eletroeletrônicos'];
const territories = ['Estado de São Paulo', 'São Paulo (município)', 'Osasco', 'Campinas', 'Santos'];

function Status({ok}) { return <span className={`status ${ok ? 'online' : 'offline'}`}>{ok ? 'API conectada' : 'API indisponível'}</span>; }
function Metric({label, value, unit, note}) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{unit}</small><p>{note}</p></article>;
}

export default function App() {
  const [territory, setTerritory] = useState(territories[0]);
  const [material, setMaterial] = useState(materials[0]);
  const [data, setData] = useState(null);
  const [apiOk, setApiOk] = useState(false);
  const [error, setError] = useState('');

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
        <div className="map-placeholder"><div className="map-lines"></div><div className="map-label"><span className="pin"></span><b>{territory}</b><small>Camada geográfica será carregada com dados IBGE</small></div></div>
        <p className="footnote">Visualização territorial inicial. Limites municipais e indicadores só serão exibidos após validação da malha geográfica e dos códigos IBGE.</p>
      </article>
      <article className="panel">
        <p className="eyebrow">ORIGEM E CONFIABILIDADE</p><h2>Fontes de dados</h2>
        <div className="source-list">{sources.length ? sources.map(s=><div className="source" key={s.id}><span className="source-dot"></span><div><b>{s.name}</b><small>{s.description}</small><small className="source-state">{s.status}</small></div></div>) : ['Climate TRACE','SEEG','SINIR+','IBAMA Dados Abertos'].map(s=><div className="source" key={s}><span className="source-dot muted"></span><div><b>{s}</b><small>Fonte prevista para integração</small></div></div>)}</div>
      </article>
    </section>
    <section className="panel opportunities">
      <div><p className="eyebrow">PRÓXIMA CAMADA</p><h2>Inteligência de oportunidades circulares</h2><p>O cruzamento entre geração, capacidade de processamento, demanda industrial e distância logística será habilitado à medida que as bases forem integradas e validadas.</p></div>
      <div className="opportunity-state"><span>01</span><b>Ingestão de dados</b><small>Em implementação</small></div><div className="opportunity-state"><span>02</span><b>Correspondência de materiais</b><small>Próxima etapa</small></div><div className="opportunity-state"><span>03</span><b>Impacto e rastreabilidade</b><small>Roadmap</small></div>
    </section>
    <footer>ECOLchain · Climate Intelligence <span>Estimativas, registros operacionais e impactos verificados serão identificados separadamente.</span></footer>
  </main>;
}