/* game.js – NeoRunner: loop, niveles, colisiones, HUD, overlay y Leaderboard */

(() => {
  // ---- Canvas & contexto ----
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // ---- HUD ----
  const elScore = document.getElementById('score');
  const elLevel = document.getElementById('level');
  const elMax   = document.getElementById('maxScore');

  // ---- Overlay y UI ----
  const overlay = document.getElementById('overlay');
  const restartBtn = document.getElementById('restart');
  const shareBtn = document.getElementById('share');
  const form = document.getElementById('save-form');
  const nameInput = document.getElementById('player-name');
  const boardEl = document.getElementById('board');
  const refreshBtn = document.getElementById('refresh');

  // ---- Estado del juego ----
  const state = {
    running: false,
    gameOver: false,
    score: 0,
    maxScore: Number(localStorage.getItem('neorunner.max') || 0),
    level: 1,
    speed: 6,
    gravity: 0.8,
    tick: 0,
  };

  // ---- Jugador (robot) ----
  const player = {
    x: 80, y: canvas.height - 80, w: 36, h: 48,
    vy: 0, jumping: false, onGround: true,
    colorBody: '#7a5cff', colorVisor: '#00f7ff'
  };

  // ---- Obstáculos ----
  const obstacles = [];
  let lastSpawn = 0;

  // ---- Utilidades ----
  const rand = (min, max) => Math.random() * (max - min) + min;

  function aabb(a,b){
    return a.x < b.x + b.w &&
           a.x + a.w > b.x &&
           a.y < b.y + b.h &&
           a.y + a.h > b.y;
  }

  function reset(){
    state.running = true;
    state.gameOver = false;
    state.score = 0;
    state.level = 1;
    state.speed = 6;
    state.tick = 0;
    player.y = canvas.height - 80;
    player.vy = 0;
    player.jumping = false;
    player.onGround = true;
    obstacles.length = 0;
    overlay.classList.add('hidden');
    loop(0);
  }

  function spawnObstacle(time){
    const groundY = canvas.height - 32;
    const type = Math.random() < .7 ? 'block' : 'drone';
    if (type === 'block'){
      const h = rand(24, 42);
      obstacles.push({
        type, x: canvas.width + 10, y: groundY - h, w: rand(18, 32), h,
        color: '#ff4d6d'
      });
    } else {
      // Dron flotante
      const h = 18, w = 28;
      obstacles.push({
        type, x: canvas.width + 10, y: rand(groundY - 120, groundY - 60), w, h,
        vy: Math.random()<.5 ? .6 : -.6, color: '#23e4a0'
      });
    }
    lastSpawn = time;
  }

  function update(dt, time){
    state.tick += dt;
    // Incremento de dificultad por tiempo
    if (state.tick > 2000){
      state.tick = 0;
      state.level++;
      state.speed += 0.8;
    }

    // Progresión de score
    state.score += Math.floor(0.02 * (state.speed * 10));

    // Gravedad y salto
    player.vy += state.gravity;
    player.y += player.vy;
    const floor = canvas.height - 32 - player.h;
    if (player.y >= floor){
      player.y = floor;
      player.vy = 0;
      player.onGround = true;
      player.jumping = false;
    }

    // Spawns basados en nivel/velocidad
    const spawnEvery = Math.max(400 - state.level * 30, 120); // ms
    if (time - lastSpawn > spawnEvery){
      spawnObstacle(time);
    }

    // Mover obstáculos y colisiones
    for (let i=obstacles.length-1;i>=0;i--){
      const o = obstacles[i];
      o.x -= state.speed;
      if (o.type === 'drone'){
        o.y += o.vy;
        if (o.y < 60 || o.y > canvas.height - 100) o.vy *= -1;
      }
      // collision
      if (aabb(player, o)){
        gameOver();
        break;
      }
      if (o.x + o.w < -10) obstacles.splice(i,1);
    }

    // HUD
    elScore.textContent = state.score;
    elLevel.textContent = state.level;
    elMax.textContent = state.maxScore;
  }

  function drawBackground(){
    // Piso
    ctx.fillStyle = '#10162a';
    ctx.fillRect(0, canvas.height - 32, canvas.width, 32);

    // Parallax simple (líneas neon)
    ctx.strokeStyle = 'rgba(0,247,255,.25)';
    ctx.lineWidth = 2;
    for (let i=0;i<6;i++){
      const y = 40 + i*46 + ((performance.now()/20 + i*80) % 46);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  function drawPlayer(){
    const { x,y,w,h } = player;
    // Cuerpo robot
    ctx.fillStyle = player.colorBody;
    ctx.fillRect(x,y,w,h);
    // Cabeza
    ctx.fillRect(x+6, y-12, w-12, 12);
    // Visor
    ctx.fillStyle = player.colorVisor;
    ctx.fillRect(x+10, y-9, w-20, 6);
    // Piernas (animación simple)
    ctx.fillStyle = '#6e59e6';
    const t = Math.sin(performance.now()/120);
    ctx.fillRect(x+4, y+h-10, 8, 10 + t*2);
    ctx.fillRect(x+w-12, y+h-10, 8, 10 - t*2);
  }

  function drawObstacles(){
    obstacles.forEach(o=>{
      ctx.fillStyle = o.color;
      if (o.type === 'block'){
        ctx.fillRect(o.x, o.y, o.w, o.h);
      } else {
        // dron (cuerpo + “hélices”)
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillRect(o.x-4, o.y-4, 4, 2);
        ctx.fillRect(o.x+o.w, o.y+o.h+2, 4, 2);
      }
    });
  }

  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawBackground();
    drawObstacles();
    drawPlayer();
  }

  let last = 0;
  function loop(time){
    if (!state.running) return;
    const dt = time - last; last = time;
    update(dt, time);
    draw();
    requestAnimationFrame(loop);
  }

  function jump(){
    if (!state.running || state.gameOver) return;
    if (player.onGround){
      player.vy = -14; // impulso
      player.onGround = false;
      player.jumping = true;
    }
  }

  function gameOver(){
    state.gameOver = true;
    state.running = false;
    if (state.score > state.maxScore){
      state.maxScore = state.score;
      localStorage.setItem('neorunner.max', String(state.maxScore));
    }
    document.getElementById('ov-msg').textContent =
      `Score: ${state.score} • Nivel: ${state.level}`;
    overlay.classList.remove('hidden');
    nameInput.focus();
  }

  // ---- Controles ----
  window.addEventListener('keydown', (e)=>{
    if (['ArrowUp',' ','Space','KeyW'].includes(e.code) || [' ','w','W'].includes(e.key)) jump();
    if (e.key === 'r' || e.key === 'R') reset();
  });
  // toque/click
  canvas.addEventListener('pointerdown', jump);

  restartBtn.addEventListener('click', reset);
  shareBtn.addEventListener('click', ()=>{
    const text = `Mi score en NeoRunner: ${state.score} (Nivel ${state.level})`;
    const url = location.href;
    if (navigator.share){
      navigator.share({ title:'NeoRunner', text, url }).catch(()=>{});
    } else {
      navigator.clipboard.writeText(`${text} - ${url}`).then(()=>{
        shareBtn.textContent = 'Copiado ✅'; setTimeout(()=>shareBtn.textContent='Compartir',1200);
      });
    }
  });

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const name = nameInput.value.trim() || 'Anon';
    const res = await API.submitScore({ name, score: state.score, level: state.level });
    if (res.ok) {
      nameInput.value = '';
      overlay.classList.add('hidden');
      await renderBoard();
    } else {
      // Guardado local
      overlay.classList.add('hidden');
      await renderBoard();
      alert('Servidor no disponible. Guardado temporal en tu navegador.');
    }
  });

  refreshBtn.addEventListener('click', renderBoard);

  async function renderBoard(){
    const scores = await API.getScores();
    boardEl.innerHTML = '';
    if (!scores.length){
      boardEl.innerHTML = '<li>No hay puntuaciones aún.</li>';
      return;
    }
    scores
      .sort((a,b)=>b.score - a.score)
      .slice(0,10)
      .forEach((s, i)=>{
        const li = document.createElement('li');
        const when = s.date ? new Date(s.date).toLocaleDateString() : '';
        li.textContent = `#${i+1} ${s.name} — ${s.score} pts — Nivel ${s.level} ${when?('— '+when):''}`;
        boardEl.appendChild(li);
      });
  }

  // Inicio
  (async function boot(){
    elMax.textContent = state.maxScore;
    await renderBoard();
    reset();
  })();

})();
