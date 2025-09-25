import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import scoresRouter from './scores.routes.js';

const app = express();
app.use(express.json());

// Rutas API PRIMERO
app.use('/scores', scoresRouter);

// ====== Servir el FRONTEND en la misma URL ======
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carpeta /frontend (sube un nivel desde /backend)
const FRONT_DIR = path.join(__dirname, '..', 'frontend');

// CORS opcional (ya no haría falta al ser mismo origen, pero no estorba)
app.use(cors({ origin: true, credentials: false }));

// Archivos estáticos (index.html, /proyecto, /practicas, etc.)
app.use(express.static(FRONT_DIR));

// Ruta raíz: entrega el index.html del frontend
app.get('/', (_, res) => {
  res.sendFile(path.join(FRONT_DIR, 'index.html'));
});

// Fallback: cualquier ruta que no sea /scores devuelve index (útil si navegas directo a /proyecto/game.html)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/scores')) return next();
  res.sendFile(path.join(FRONT_DIR, 'index.html'));
});

// Puerto
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[NeoRunner] listo en http://localhost:${PORT}`);
  console.log('• Frontend en /');
  console.log('• API en /scores');
});
