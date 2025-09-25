import { Router } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = Router();

// Ruta absoluta a /backend/data/scores.json
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'scores.json');

// Asegura archivo inicial
async function ensureFile(){
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
  }
}

// Lee/Escribe JSON
async function readScores(){
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  try { return JSON.parse(raw) || []; } catch { return []; }
}
async function writeScores(list){
  await ensureFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(list, null, 2));
}

// GET /scores?limit=10
router.get('/', async (req,res)=>{
  try {
    const limit = Number(req.query.limit || 10);
    const list = (await readScores())
      .sort((a,b)=> (b.score||0) - (a.score||0))
      .slice(0, limit);
    res.json({ ok:true, scores:list });
  } catch (err) {
    res.status(500).json({ ok:false, error: String(err.message||err) });
  }
});

// POST /scores { name, score, level, date? }
router.post('/', async (req,res)=>{
  try {
    const { name, score, level, date } = req.body || {};
    const item = {
      name: String(name || 'Anon').slice(0,16),
      score: Number(score||0),
      level: Number(level||1),
      date: date ? new Date(date).toISOString() : new Date().toISOString()
    };
    if (!Number.isFinite(item.score) || item.score < 0) {
      return res.status(400).json({ ok:false, error:'Score inválido' });
    }
    const list = await readScores();
    list.push(item);
    await writeScores(list);
    res.status(201).json({ ok:true, item });
  } catch (err) {
    res.status(500).json({ ok:false, error: String(err.message||err) });
  }
});

export default router;
