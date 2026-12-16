'use strict';
/**
 * Etapa 5 — portal do jogador (QR Code) + resumo da arena.
 * Sem dependências: consome a API pública da Etapa 2.
 *   GET  /public/arenas/:slug/replays?courtId=&date=&from=&to=
 *   POST /public/replays/:id/track  { kind: "view" | "download" }
 * Entrada pelo QR Code: /arena/:slug/quadra/:courtId
 * ou por query: ?slug=arena-praia&courtId=...&api=http://localhost:3001
 * Demonstração sem API: ?demo=1
 */

const DEMO_REPLAYS = [
  { id: 'demo-1', courtId: 'Quadra 1', durationSeconds: 20, fileSizeBytes: '8400000',
    triggeredAt: '2026-12-12T22:14:00.000Z', viewCount: 12, downloadCount: 3,
    playUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
  { id: 'demo-2', courtId: 'Quadra 2', durationSeconds: 15, fileSizeBytes: '6100000',
    triggeredAt: '2026-12-12T22:31:00.000Z', viewCount: 4, downloadCount: 1,
    playUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
  { id: 'demo-3', courtId: 'Quadra 1', durationSeconds: 30, fileSizeBytes: '12900000',
    triggeredAt: '2026-12-12T23:02:00.000Z', viewCount: 27, downloadCount: 9,
    playUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
];

/** Extrai slug/quadra do caminho do QR Code ou da query string. */
function parseEntry(pathname, search) {
  const q = new URLSearchParams(search || '');
  const m = String(pathname || '').match(/\/arena\/([^/]+)(?:\/quadra\/([^/]+))?/);
  return {
    slug: q.get('slug') || (m ? decodeURIComponent(m[1]) : ''),
    courtId: q.get('courtId') || (m && m[2] ? decodeURIComponent(m[2]) : ''),
    api: (q.get('api') || 'http://localhost:3001').replace(/\/$/, ''),
    demo: q.get('demo') === '1',
  };
}

/** Monta a URL da listagem pública a partir dos filtros preenchidos. */
function buildReplaysUrl(api, slug, filters) {
  const params = new URLSearchParams();
  for (const key of ['courtId', 'date', 'from', 'to']) {
    if (filters && filters[key]) params.set(key, filters[key]);
  }
  const qs = params.toString();
  return `${api}/public/arenas/${encodeURIComponent(slug)}/replays${qs ? `?${qs}` : ''}`;
}

function formatBytes(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** Totais do resumo da arena a partir dos replays carregados. */
function summarize(replays) {
  const byCourt = {};
  let views = 0, downloads = 0;
  for (const r of replays || []) {
    views += r.viewCount || 0;
    downloads += r.downloadCount || 0;
    byCourt[r.courtId] = (byCourt[r.courtId] || 0) + 1;
  }
  return { total: (replays || []).length, views, downloads, byCourt };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseEntry, buildReplaysUrl, formatBytes, formatTime, summarize, DEMO_REPLAYS };
}

if (typeof document !== 'undefined') {
  const entry = parseEntry(window.location.pathname, window.location.search);
  const $ = (id) => document.getElementById(id);
  let replays = [];
  let current = null;
  const favorites = new Set(JSON.parse(localStorage.getItem('replay-favorites') || '[]'));

  $('slug').value = entry.slug;
  $('courtId').value = entry.courtId;
  $('date').value = new Date().toISOString().slice(0, 10);
  if (entry.slug) $('titulo').textContent = `Replays · ${entry.slug}`;

  function track(replay, kind) {
    if (entry.demo || !replay) return;
    fetch(`${entry.api}/public/replays/${encodeURIComponent(replay.id)}/track`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind }),
    }).catch(() => {}); // métrica é best-effort, nunca trava o jogador
  }

  function render() {
    const lista = $('lista');
    lista.innerHTML = '';
    $('vazio').hidden = replays.length > 0;
    for (const r of replays) {
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <h3>${formatTime(r.triggeredAt)} ${favorites.has(r.id) ? '★' : ''}</h3>
        <div class="meta">
          <span>Quadra: ${r.courtId}</span>
          <span>Duração: ${r.durationSeconds ?? '—'}s · ${formatBytes(r.fileSizeBytes)}</span>
          <span>${r.viewCount || 0} visualizações · ${r.downloadCount || 0} downloads</span>
        </div>
        <div class="acoes"><button type="button" class="primario">▶ Assistir</button></div>`;
      card.querySelector('button').addEventListener('click', () => openPlayer(r));
      lista.appendChild(card);
    }
    const s = summarize(replays);
    $('metricas').innerHTML = [
      ['Replays na busca', s.total], ['Visualizações', s.views], ['Downloads', s.downloads],
    ].map(([label, value]) => `<div class="metrica"><strong>${value}</strong>${label}</div>`).join('');
    $('por-quadra').innerHTML = Object.entries(s.byCourt)
      .map(([court, count]) => `<li>${court}: ${count} replay(s)</li>`).join('') || '<li>—</li>';
  }

  function openPlayer(r) {
    current = r;
    $('video').src = r.playUrl || '';
    $('player-info').textContent = `${formatTime(r.triggeredAt)} · ${r.courtId} · ${r.durationSeconds ?? '—'}s`;
    $('baixar').href = r.playUrl || '#';
    $('favoritar').textContent = favorites.has(r.id) ? '★ Favoritado' : '☆ Favoritar';
    $('player').showModal();
    track(r, 'view');
  }

  async function search(useDemo) {
    entry.demo = useDemo;
    if (useDemo) {
      replays = DEMO_REPLAYS;
      $('status').textContent = 'Demonstração com dados de exemplo (sem API).';
      render();
      return;
    }
    const slug = $('slug').value.trim();
    if (!slug) { $('status').textContent = 'Informe o slug da arena (vem no QR Code) ou use a demonstração.'; return; }
    const url = buildReplaysUrl(entry.api, slug, {
      courtId: $('courtId').value.trim(), date: $('date').value,
      from: $('from').value, to: $('to').value,
    });
    $('status').textContent = 'Buscando replays…';
    try {
      const res = await fetch(url);
      if (res.status === 404) throw new Error('Arena não encontrada ou inativa.');
      if (!res.ok) throw new Error(`API respondeu ${res.status}.`);
      const data = await res.json();
      replays = data.replays || [];
      $('status').textContent = `${replays.length} replay(s) encontrado(s).`;
    } catch (err) {
      replays = [];
      $('status').textContent = `Não consegui buscar: ${err.message} A API está rodando em ${entry.api}?`;
    }
    render();
  }

  $('filtros').addEventListener('submit', (e) => { e.preventDefault(); search(false); });
  $('demo').addEventListener('click', () => search(true));
  $('fechar').addEventListener('click', () => { $('video').pause(); $('player').close(); });
  $('baixar').addEventListener('click', () => track(current, 'download'));
  $('favoritar').addEventListener('click', () => {
    if (!current) return;
    favorites.has(current.id) ? favorites.delete(current.id) : favorites.add(current.id);
    localStorage.setItem('replay-favorites', JSON.stringify([...favorites]));
    $('favoritar').textContent = favorites.has(current.id) ? '★ Favoritado' : '☆ Favoritar';
    render();
  });
  $('compartilhar').addEventListener('click', async () => {
    const shareData = { title: 'Meu replay', text: 'Olha esse lance!', url: window.location.href };
    if (navigator.share) { try { await navigator.share(shareData); } catch {} }
    else { await navigator.clipboard.writeText(window.location.href); $('status').textContent = 'Link copiado.'; }
  });

  function showTab(arena) {
    $('visao-jogador').hidden = arena;
    $('visao-arena').hidden = !arena;
    $('aba-jogador').classList.toggle('ativa', !arena);
    $('aba-arena').classList.toggle('ativa', arena);
  }
  $('aba-jogador').addEventListener('click', () => showTab(false));
  $('aba-arena').addEventListener('click', () => showTab(true));

  if (entry.demo) search(true);
  else if (entry.slug) search(false);
  else render();
}
