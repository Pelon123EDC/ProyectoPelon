/* api.js – Cliente para la API de puntuaciones con fallback a localStorage */

const API = (() => {
  // Si hay override manual en localStorage úsalo; si no, mismo origen.
  const BASE_URL =
    localStorage.getItem('NEORUNNER_API') ||
    window.location.origin || '';

  const TOP_N = 10;
  const LS_KEY = 'neorunner.localScores';

  async function getScores() {
    try {
      const res = await fetch(`${BASE_URL}/scores?limit=${TOP_N}`);
      if (!res.ok) throw new Error('Estado ' + res.status);
      const data = await res.json();
      return data.scores || [];
    } catch (err) {
      console.warn('[API] getScores fallback localStorage:', err.message);
      const local = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      return local.sort((a,b)=>b.score - a.score).slice(0, TOP_N);
    }
  }

  async function submitScore(payload) {
    const { name, score, level } = payload;
    const body = { name: String(name||'Anon'), score: Number(score||0), level: Number(level||1), date: new Date().toISOString() };
    try {
      const res = await fetch(`${BASE_URL}/scores`, {
        method: 'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Estado ' + res.status);
      const data = await res.json();
      return { ok:true, data };
    } catch (err) {
      console.warn('[API] submitScore fallback localStorage:', err.message);
      const list = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      list.push(body);
      localStorage.setItem(LS_KEY, JSON.stringify(list));
      return { ok:false, data:{ stored:'local' } };
    }
  }

  return { getScores, submitScore };
})();
