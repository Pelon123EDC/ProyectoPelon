// Carga el listado desde practicas.json, pinta las tarjetas y abre en iframe.

const state = {
  items: [],
  filtered: [],
  current: null
};

const els = {
  list: document.getElementById('list'),
  empty: document.getElementById('empty'),
  q: document.getElementById('q'),
  clear: document.getElementById('clear'),
  viewer: document.getElementById('viewer'),
  currentTitle: document.getElementById('currentTitle'),
  openNew: document.getElementById('openNew')
};

async function load() {
  try {
    const res = await fetch('./practicas.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('No se pudo cargar practicas.json');
    const data = await res.json();
    state.items = Array.isArray(data) ? data : (data.items || []);
    state.filtered = state.items.slice();
    renderList();
    // Si llega hash ?p= o #p= abre directo
    const url = new URL(location.href);
    const id = url.searchParams.get('p') || (location.hash.startsWith('#p=') ? location.hash.slice(3) : null);
    if (id) openById(id);
  } catch (err) {
    els.list.innerHTML = `<div class="empty">Error: ${err.message}</div>`;
  }
}

function renderList() {
  const q = els.q.value.trim().toLowerCase();
  state.filtered = state.items.filter(it => {
    if (!q) return true;
    const hay = [it.id, it.title, it.desc, ...(it.tags||[])].join(' ').toLowerCase();
    return hay.includes(q);
  });

  els.list.innerHTML = '';
  if (!state.filtered.length) {
    els.empty.style.display = 'block';
    return;
  }
  els.empty.style.display = 'none';

  state.filtered.forEach(it => {
    const div = document.createElement('div');
    div.className = 'item';
    div.tabIndex = 0;
    div.innerHTML = `
      <h3>${it.title}</h3>
      <p>${it.desc || ''}</p>
    `;
    div.addEventListener('click', () => open(it));
    div.addEventListener('keydown', (e)=>{ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); open(it); } });
    els.list.appendChild(div);
  });
}

function open(item) {
  state.current = item;
  els.currentTitle.textContent = item.title;
  els.viewer.src = item.path;            // ruta relativa a /frontend/practicas/
  els.openNew.style.display = 'inline-block';
  els.openNew.href = item.path;
  // sincroniza URL para poder compartir
  const url = new URL(location.href);
  url.searchParams.set('p', item.id);
  history.replaceState(null, '', url);
}

function openById(id) {
  const item = state.items.find(x => x.id === id);
  if (item) open(item);
}

els.q.addEventListener('input', renderList);
els.clear.addEventListener('click', () => { els.q.value=''; renderList(); });

// Init
load();
