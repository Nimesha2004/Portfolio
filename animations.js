/* =====================================================
    animations.js — Projects page background scenes (loaded after script.js)
 - AI & ML tab: neural network + binary rain (robot is an inline SVG in index.html)
 - Game tab: pixel game scene (hero runs, jumps, and collects coins)
 - University tab: scrolling / falling code symbols
   ===================================================== */
(function () {
  const bg = document.getElementById('proj-bg');
  const canvas = document.getElementById('proj-canvas');
  if (!bg || !canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, scene = null, drawnStatic = null, last = 0;
  let S = {};   // scene state

  const rand = function (a, b) { return a + Math.random() * (b - a); };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (scene) { initScene(scene); drawnStatic = null; }
  }

  /* ================= AI & ML : neural network ================= */
  function initAI() {
    const counts = [3, 5, 6, 5, 3];
    const layers = counts.map(function (n, li) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: W * (0.05 + li * 0.225),
          y: H * (0.14 + (i + 0.5) / n * 0.72),
          layer: li, ph: Math.random() * 6.28, glow: 0
        });
      }
      return arr;
    });
    const cols = Math.ceil(W / 34);
    const drops = [];
    for (let i = 0; i < cols; i++) drops.push({ x: i * 34 + 8, y: rand(-H, H), v: rand(30, 80), txt: '' });
    S = { layers: layers, pulses: [], spawn: 0, drops: drops, t: 0 };
  }

  function drawAI(dt) {
    S.t += dt;
    ctx.clearRect(0, 0, W, H);

    // binary rain
    ctx.font = '14px monospace';
    ctx.fillStyle = 'rgba(56,189,248,0.13)';
    S.drops.forEach(function (d) {
      d.y += d.v * dt;
      if (d.y > H + 20) { d.y = -20; d.v = rand(30, 80); }
      if (Math.random() < 0.05 || !d.txt) d.txt = Math.random() < 0.5 ? '0' : '1';
      ctx.fillText(d.txt, d.x, d.y);
      ctx.fillText(Math.random() < 0.5 ? '0' : '1', d.x, d.y - 16);
    });

    // nodes bob
    S.layers.forEach(function (L) {
      L.forEach(function (n) {
        n.px = n.x + Math.sin(S.t * 0.8 + n.ph) * 6;
        n.py = n.y + Math.cos(S.t * 0.6 + n.ph) * 8;
        n.glow = Math.max(0, n.glow - dt * 1.4);
      });
    });

    // connections
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(56,189,248,0.075)';
    ctx.beginPath();
    for (let l = 0; l < S.layers.length - 1; l++) {
      S.layers[l].forEach(function (a) {
        S.layers[l + 1].forEach(function (b) { ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); });
      });
    }
    ctx.stroke();

    // new pulses
    S.spawn -= dt;
    if (S.spawn <= 0) {
      S.spawn = rand(0.25, 0.6);
      const a = S.layers[0][Math.floor(Math.random() * S.layers[0].length)];
      const b = S.layers[1][Math.floor(Math.random() * S.layers[1].length)];
      a.glow = 1;
      S.pulses.push({ a: a, b: b, t: 0, v: rand(0.7, 1.1) });
    }

    // pulses
    for (let i = S.pulses.length - 1; i >= 0; i--) {
      const p = S.pulses[i];
      p.t += dt * p.v;
      if (p.t >= 1) {
        p.b.glow = 1;
        const next = S.layers[p.b.layer + 1];
        if (next) { p.a = p.b; p.b = next[Math.floor(Math.random() * next.length)]; p.t = 0; }
        else { S.pulses.splice(i, 1); }
        continue;
      }
      const x = p.a.px + (p.b.px - p.a.px) * p.t;
      const y = p.a.py + (p.b.py - p.a.py) * p.t;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 12);
      g.addColorStop(0, 'rgba(224,242,254,0.95)');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.283); ctx.fill();
    }

    // nodes
    S.layers.forEach(function (L) {
      L.forEach(function (n) {
        ctx.beginPath();
        ctx.arc(n.px, n.py, 4 + n.glow * 3, 0, 6.283);
        ctx.fillStyle = 'rgba(56,189,248,' + (0.35 + n.glow * 0.6) + ')';
        ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 6 + n.glow * 16;
        ctx.fill();
        ctx.shadowBlur = 0;
      });
    });
  }

  /* ================= GAME : pixel runner ================= */
  function initGame() {
    const stars = [];
    for (let i = 0; i < 70; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * 0.6, r: rand(0.6, 1.8), ph: Math.random() * 6.28 });
    const ground = H * 0.86;
    S = {
      t: 0, stars: stars, ground: ground, speed: 250, off: 0,
      hero: { x: Math.max(60, W * 0.12), y: ground, vy: 0, run: 0 },
      obs: [], coins: [], sparks: [], nextObs: 1.2, nextCoin: 0.6, score: 0, hi: 0, clouds: []
    };
    for (let i = 0; i < 5; i++) S.clouds.push({ x: Math.random() * W, y: rand(H * 0.1, H * 0.4), s: rand(0.6, 1.3), v: rand(8, 20) });
  }

  function mountainY(x, amp, freq, base) {
    return base - (Math.sin(x * freq) * 0.5 + 0.5) * amp - (Math.sin(x * freq * 2.3 + 1.3) * 0.5 + 0.5) * amp * 0.35;
  }

  function drawGame(dt) {
    const g = S.ground, hero = S.hero;
    S.t += dt; S.off += S.speed * dt;
    ctx.clearRect(0, 0, W, H);

    // sky glow
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, 'rgba(31,21,48,0.0)');
    sky.addColorStop(1, 'rgba(255,107,154,0.12)');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // stars
    S.stars.forEach(function (s) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.55 * Math.abs(Math.sin(S.t * 1.3 + s.ph))) + ')';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    });

    // moon
    ctx.fillStyle = 'rgba(255,209,224,0.5)';
    ctx.beginPath(); ctx.arc(W * 0.86, H * 0.16, 28, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(31,21,48,0.55)';
    ctx.beginPath(); ctx.arc(W * 0.86 + 10, H * 0.16 - 6, 24, 0, 6.283); ctx.fill();

    // pixel clouds
    S.clouds.forEach(function (c) {
      c.x -= c.v * dt; if (c.x < -120) { c.x = W + 40; c.y = rand(H * 0.1, H * 0.4); }
      ctx.fillStyle = 'rgba(255,140,176,0.12)';
      const u = 10 * c.s;
      ctx.fillRect(c.x, c.y, u * 6, u); ctx.fillRect(c.x + u, c.y - u, u * 3, u); ctx.fillRect(c.x + u * 3, c.y - u * 1.6, u * 2, u * 0.8);
    });

    // parallax mountains
    [[0.15, 0.003, 120, 'rgba(79,42,94,0.55)'], [0.35, 0.006, 70, 'rgba(105,45,90,0.55)']].forEach(function (m) {
      ctx.fillStyle = m[3]; ctx.beginPath(); ctx.moveTo(0, g);
      for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, mountainY(x + S.off * m[0], m[2], m[1], g - 6));
      ctx.lineTo(W, g); ctx.closePath(); ctx.fill();
    });

    // ground
    ctx.fillStyle = 'rgba(31,21,48,0.9)'; ctx.fillRect(0, g, W, H - g);
    ctx.fillStyle = '#FF6B9A'; ctx.fillRect(0, g, W, 3);
    ctx.fillStyle = 'rgba(255,107,154,0.35)';
    const tile = 40, sh = S.off % tile;
    for (let x = -sh; x < W; x += tile) { ctx.fillRect(x, g + 14, 20, 4); ctx.fillRect(x + 20, g + 30, 12, 4); }

    // spawn obstacles & coins
    S.nextObs -= dt; S.nextCoin -= dt;
    if (S.nextObs <= 0) {
      S.nextObs = rand(1.6, 3.2);
      S.obs.push({ x: W + 30, w: rand(26, 34), h: rand(26, 40), type: Math.random() < 0.5 ? 'spike' : 'block' });
    }
    if (S.nextCoin <= 0) {
      S.nextCoin = rand(1.2, 2.4);
      const high = Math.random() < 0.5, n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) S.coins.push({ x: W + 30 + i * 34, y: high ? g - rand(110, 150) : g - 30, ph: Math.random() * 6 });
    }

    // hero AI: nearest obstacle -> jump
    const onGround = hero.y >= g - 0.5;
    let nearest = null;
    S.obs.forEach(function (o) { if (o.x + o.w > hero.x - 6 && (!nearest || o.x < nearest.x)) nearest = o; });
    if (onGround && nearest && nearest.x - (hero.x + 22) < S.speed * 0.3 && nearest.x > hero.x - 6) hero.vy = -760;
    hero.vy += 2200 * dt; hero.y += hero.vy * dt;
    if (hero.y > g) { hero.y = g; hero.vy = 0; }
    hero.run += dt * 12;

    // obstacles
    for (let i = S.obs.length - 1; i >= 0; i--) {
      const o = S.obs[i]; o.x -= S.speed * dt;
      if (o.x < -60) { S.obs.splice(i, 1); continue; }
      if (o.type === 'spike') {
        ctx.fillStyle = '#FF8CB0';
        ctx.beginPath(); ctx.moveTo(o.x, g); ctx.lineTo(o.x + o.w / 2, g - o.h); ctx.lineTo(o.x + o.w, g); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#8A4A9E'; ctx.fillRect(o.x, g - o.h, o.w, o.h);
        ctx.fillStyle = '#FF6B9A'; ctx.fillRect(o.x, g - o.h, o.w, 4); ctx.fillRect(o.x + 4, g - o.h + 10, o.w - 8, 3);
      }
    }

    // coins
    for (let i = S.coins.length - 1; i >= 0; i--) {
      const c = S.coins[i]; c.x -= S.speed * dt;
      if (c.x < -30) { S.coins.splice(i, 1); continue; }
      const cy = c.y + Math.sin(S.t * 4 + c.ph) * 3;
      if (Math.abs(c.x - (hero.x + 10)) < 20 && Math.abs(cy - (hero.y - 26)) < 32) {
        S.score += 10;
        for (let k = 0; k < 8; k++) S.sparks.push({ x: c.x, y: cy, vx: rand(-90, 90), vy: rand(-120, 40), l: 0.5 });
        S.coins.splice(i, 1); continue;
      }
      const sx = Math.abs(Math.cos(S.t * 5 + c.ph));
      ctx.fillStyle = '#FBBF24'; ctx.fillRect(c.x - 7 * sx, cy - 7, 14 * sx + 1, 14);
      ctx.fillStyle = '#FDE68A'; ctx.fillRect(c.x - 3 * sx, cy - 4, 4 * sx + 1, 8);
    }

    // sparks
    for (let i = S.sparks.length - 1; i >= 0; i--) {
      const p = S.sparks[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
      if (p.l <= 0) { S.sparks.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(251,191,36,' + (p.l * 2) + ')'; ctx.fillRect(p.x, p.y, 4, 4);
    }

    // hero (pixel art)
    const u = 5, hx = hero.x, hy = hero.y;
    const frame = Math.floor(hero.run) % 2, air = hero.y < g - 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(hx, g - 2, 22, 3);           // shadow
    ctx.fillStyle = '#FF6B9A'; ctx.fillRect(hx + u, hy - 11 * u, 3 * u, u);      // cap
    ctx.fillRect(hx + u * 4, hy - 10 * u, u, u);
    ctx.fillStyle = '#FFD1B0'; ctx.fillRect(hx + u, hy - 10 * u, 3 * u, 2 * u); // face
    ctx.fillStyle = '#0A1224'; ctx.fillRect(hx + u * 3, hy - 9.5 * u, u * 0.8, u * 0.8); // eye
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(hx, hy - 8 * u, 5 * u, 4 * u);       // body
    ctx.fillStyle = '#FFD1B0'; ctx.fillRect(hx + (frame ? -u : 5 * u), hy - 7.5 * u, u, 2 * u); // arm
    ctx.fillStyle = '#23406B';
    if (air) { ctx.fillRect(hx, hy - 4 * u, 2 * u, 3 * u); ctx.fillRect(hx + 3 * u, hy - 4 * u, 2 * u, 2 * u); }
    else if (frame) { ctx.fillRect(hx, hy - 4 * u, 2 * u, 4 * u); ctx.fillRect(hx + 3 * u, hy - 4 * u, 2 * u, 3 * u); }
    else { ctx.fillRect(hx, hy - 4 * u, 2 * u, 3 * u); ctx.fillRect(hx + 3 * u, hy - 4 * u, 2 * u, 4 * u); }

    // HUD
    ctx.font = 'bold 15px "Space Grotesk", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,140,176,0.75)';
    ctx.fillText('SCORE ' + String(S.score).padStart(5, '0'), W - 24, 34);
    ctx.fillStyle = 'rgba(251,191,36,0.75)';
    ctx.fillText('LEVEL ' + (1 + Math.floor(S.score / 200)), W - 24, 56);
    ctx.textAlign = 'left';
    S.speed = 250 + Math.min(120, Math.floor(S.score / 200) * 15);
  }

  /* ================= UNIVERSITY : floating code symbols ================= */
  function initUni() {
    const glyphs = ['</>', '{ }', 'π', '∑', 'λ', '01', '#', '=>', '[ ]', 'x²', '∞', 'fn()'];
    const items = [];
    const n = Math.max(14, Math.round(W / 70));
    for (let i = 0; i < n; i++) {
      items.push({ x: Math.random() * W, y: Math.random() * H, v: rand(14, 38), s: rand(16, 34), g: glyphs[Math.floor(Math.random() * glyphs.length)], ph: Math.random() * 6.28, a: rand(0.1, 0.28) });
    }
    S = { items: items, t: 0 };
  }

  function drawUni(dt) {
    S.t += dt;
    ctx.clearRect(0, 0, W, H);
    S.items.forEach(function (it) {
      it.y -= it.v * dt;
      if (it.y < -40) { it.y = H + 40; it.x = Math.random() * W; }
      const x = it.x + Math.sin(S.t * 0.7 + it.ph) * 18;
      ctx.font = '600 ' + it.s + 'px "Space Grotesk", monospace';
      ctx.fillStyle = 'rgba(251,191,36,' + it.a + ')';
      ctx.fillText(it.g, x, it.y);
    });
    // soft rising glow
    const gr = ctx.createLinearGradient(0, H, 0, H * 0.4);
    gr.addColorStop(0, 'rgba(251,191,36,0.10)'); gr.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, H * 0.4, W, H * 0.6);
  }

  /* ================= Controller ================= */
  function initScene(name) {
    if (name === 'ai') initAI();
    else if (name === 'game') initGame();
    else if (name === 'uni') initUni();
  }

  function activeScene() {
    const p = document.getElementById('projects');
    if (!p || !p.classList.contains('active')) return null;
    const t = document.querySelector('.tab-panel.active');
    return t ? t.id.replace('tab-', '') : null;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (document.hidden) return;

    const wanted = activeScene();
    if (wanted !== scene) {
      scene = wanted;
      drawnStatic = null;
      if (scene) {
        resize();            //Recompute / re-read the size because the page was hidden
        initScene(scene);
        bg.dataset.scene = scene;
      } else {
        delete bg.dataset.scene;
        ctx.clearRect(0, 0, W, H);
      }
    }
    if (!scene) return;

    // prefers-reduced-motion: single frame only (or show only one frame)
    if (reduce) {
      if (drawnStatic === scene) return;
      drawnStatic = scene;
      for (let i = 0; i < 20; i++) draw(0.05);
      return;
    }
    draw(dt);
  }

  let warned = false;
  function draw(dt) {
    try {
      if (scene === 'ai') drawAI(dt);
      else if (scene === 'game') drawGame(dt);
      else if (scene === 'uni') drawUni(dt);
    } catch (err) {
      // One bad frame must not stop the whole animation; show the error once in the console (F12)
      if (!warned) { warned = true; console.error('[animations.js] draw error:', err); }
      try { initScene(scene); } catch (e2) { /* ignore */ }
    }
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
  console.info('[animations.js] started');
})();

/* =====================================================
   PAGE SCENES - animated backgrounds for Home, About, Skills, Certificates, Contact
   home         -> rotating 3D data-sphere (AI node network) + orbiting AI/Game satellites + neon perspective grid
   about        -> soft aurora glow + constellation
   skills       -> hex grid with travelling ripple waves
   certificates -> stage light rays + twinkling sparkles
   contact      -> signal ripples + message packets
   Everything pauses when its page is hidden, and mouse movement adds parallax.
   ===================================================== */
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const rand = function (a, b) { return a + Math.random() * (b - a); };
  const clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  // blue (AI) -> pink (game): k = 0..1
  function rgb(k, a) {
    k = clamp(k);
    return 'rgba(' + Math.round(56 + 199 * k) + ',' + Math.round(189 - 82 * k) + ',' + Math.round(248 - 94 * k) + ',' + a + ')';
  }
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', function (e) {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ---------------- HOME ---------------- */
  function homeScene() {
    let pts = [], edges = [], pulses = [], dust = [], rotY = 0, off = 0, spawn = 0;
    return {
      init: function (W, H) {
        const n = W < 700 ? 90 : 150, ga = 2.39996323;
        pts = [];
        for (let i = 0; i < n; i++) {
          const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), ph = i * ga;
          pts.push({ x: Math.cos(ph) * r, y: y, z: Math.sin(ph) * r, sx: 0, sy: 0, d: 0, s: 1 });
        }
        edges = [];
        const lim = W < 700 ? 0.5 : 0.42;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, dz = pts[i].z - pts[j].z;
          if (dx * dx + dy * dy + dz * dz < lim * lim) edges.push([i, j]);
        }
        pulses = []; dust = [];
        for (let i = 0; i < (W < 700 ? 40 : 80); i++) dust.push({ x: rand(0, W), y: rand(0, H), z: rand(0.2, 1), ph: rand(0, TAU) });
      },
      draw: function (g, dt, t, W, H) {
        g.clearRect(0, 0, W, H);
        const mobile = W < 700;
        const floorH = Math.min(H * 0.34, 330), hy = H - floorH;

        // dust particles (parallax layers)
        dust.forEach(function (d) {
          d.y -= d.z * 9 * dt; if (d.y < -5) { d.y = H + 5; d.x = rand(0, W); }
          const x = d.x + mouse.x * 26 * d.z, y = d.y + mouse.y * 14 * d.z;
          g.fillStyle = rgb(x / W, 0.12 + 0.4 * d.z * (0.5 + 0.5 * Math.sin(t * 1.4 + d.ph)));
          g.beginPath(); g.arc(x, y, 0.6 + d.z * 1.4, 0, TAU); g.fill();
        });

        // neon perspective floor
        off = (off + dt * 0.3) % 1;
        const vx = W / 2 + mouse.x * 30, rows = 12;
        const grad = g.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, rgb(0, 1)); grad.addColorStop(0.5, 'rgba(150,120,255,1)'); grad.addColorStop(1, rgb(1, 1));
        g.strokeStyle = grad; g.lineWidth = 1;
        for (let k = 0; k < rows; k++) {
          const z = (k + off) / rows, y = hy + floorH * z * z;
          g.globalAlpha = 0.04 + 0.3 * z * z; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        }
        g.globalAlpha = 1;
        const lines = mobile ? 8 : 16, spread = W * 1.6 / lines;
        for (let i = -lines; i <= lines; i++) {
          const bx = vx + i * spread;
          g.strokeStyle = rgb(bx / W, 0.2); g.beginPath(); g.moveTo(vx + i * spread * 0.04, hy); g.lineTo(bx, H); g.stroke();
        }
        g.save(); g.shadowColor = 'rgba(150,140,255,.9)'; g.shadowBlur = 14;
        g.strokeStyle = grad; g.globalAlpha = 0.55; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(0, hy); g.lineTo(W, hy); g.stroke(); g.restore();

        // 3D data sphere
        const cx = W * (mobile ? 0.5 : 0.6) + mouse.x * 14, cy = Math.min(H * 0.46, 420) + mouse.y * 8;
        const R = mobile ? W * 0.4 : Math.min(W * 0.3, H * 0.38, 360);
        rotY += dt * 0.22;
        const ry = rotY + mouse.x * 0.5, rx = 0.35 + mouse.y * 0.25;
        const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx), fov = 3;

        const core = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.35);
        core.addColorStop(0, 'rgba(56,189,248,' + (0.14 + 0.04 * Math.sin(t * 1.6)) + ')');
        core.addColorStop(0.55, 'rgba(255,107,154,0.06)'); core.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = core; g.fillRect(cx - R * 1.4, cy - R * 1.4, R * 2.8, R * 2.8);

        pts.forEach(function (p) {
          let x = p.x * cY + p.z * sY, z = -p.x * sY + p.z * cY;
          const y = p.y * cX - z * sX; z = p.y * sX + z * cX;
          const s = fov / (fov + z);
          p.sx = cx + x * R * s; p.sy = cy + y * R * s; p.s = s; p.d = (1 - z) / 2;   // d: 1 = front
        });
        g.lineWidth = 1;
        edges.forEach(function (e) {
          const a = pts[e[0]], b = pts[e[1]], d = (a.d + b.d) / 2;
          g.strokeStyle = rgb((a.sx + b.sx) / 2 / W, 0.04 + 0.34 * d * d);
          g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy); g.stroke();
        });

        spawn -= dt;
        if (spawn <= 0 && edges.length) { spawn = rand(0.08, 0.25); pulses.push({ e: edges[Math.floor(Math.random() * edges.length)], p: 0, v: rand(0.7, 1.5) }); }
        for (let i = pulses.length - 1; i >= 0; i--) {
          const q = pulses[i]; q.p += dt * q.v;
          if (q.p >= 1) { pulses.splice(i, 1); continue; }
          const a = pts[q.e[0]], b = pts[q.e[1]], x = a.sx + (b.sx - a.sx) * q.p, y = a.sy + (b.sy - a.sy) * q.p, d = (a.d + b.d) / 2;
          if (d < 0.3) continue;
          const gr = g.createRadialGradient(x, y, 0, x, y, 12);
          gr.addColorStop(0, rgb(x / W, 0.95)); gr.addColorStop(1, rgb(x / W, 0));
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
        }
        pts.forEach(function (p) {
          g.fillStyle = rgb(p.sx / W, 0.25 + 0.75 * p.d);
          if (p.d > 0.72) { g.shadowColor = rgb(p.sx / W, 1); g.shadowBlur = 10; }
          g.beginPath(); g.arc(p.sx, p.sy, 0.8 + 2.4 * p.s * p.d, 0, TAU); g.fill();
          g.shadowBlur = 0;
        });

        // two orbit rings: blue satellite = AI, pink satellite = Game
        [[1.28, 0.34, -0.35, 0.7, 0], [1.52, 0.42, 0.3, -0.5, 1]].forEach(function (o) {
          const rxx = R * o[0], ryy = R * o[1], rot = o[2];
          g.strokeStyle = rgb(o[4], 0.2); g.lineWidth = 1;
          g.beginPath(); g.ellipse(cx, cy, rxx, ryy, rot, 0, TAU); g.stroke();
          for (let k = 0; k < 14; k++) {
            const th = t * o[3] - k * 0.07 * Math.sign(o[3]);
            const ex = rxx * Math.cos(th), ey = ryy * Math.sin(th);
            const x = cx + ex * Math.cos(rot) - ey * Math.sin(rot), y = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
            g.fillStyle = rgb(o[4], (1 - k / 14) * (k === 0 ? 1 : 0.5));
            if (k === 0) { g.shadowColor = rgb(o[4], 1); g.shadowBlur = 16; }
            g.beginPath(); g.arc(x, y, k === 0 ? 5 : 3 - k * 0.15, 0, TAU); g.fill(); g.shadowBlur = 0;
          }
        });
      }
    };
  }

  /* ---------------- ABOUT : aurora + constellation ---------------- */
  function aboutScene() {
    let blobs = [], parts = [];
    return {
      init: function (W, H) {
        blobs = []; parts = [];
        for (let i = 0; i < 4; i++) blobs.push({ x: rand(0, W), y: rand(0, H), r: rand(220, 380), vx: rand(-14, 14), vy: rand(-10, 10), k: i / 3 });
        for (let i = 0; i < (W < 700 ? 30 : 55); i++) parts.push({ x: rand(0, W), y: rand(0, H), vx: rand(-10, 10), vy: rand(-10, 10) });
      },
      draw: function (g, dt, t, W, H) {
        g.clearRect(0, 0, W, H);
        blobs.forEach(function (b) {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < 0 || b.x > W) b.vx *= -1; if (b.y < 0 || b.y > H) b.vy *= -1;
          const x = b.x + mouse.x * 30, y = b.y + mouse.y * 20;
          const gr = g.createRadialGradient(x, y, 0, x, y, b.r);
          gr.addColorStop(0, rgb(b.k, 0.17)); gr.addColorStop(1, rgb(b.k, 0));
          g.fillStyle = gr; g.fillRect(x - b.r, y - b.r, b.r * 2, b.r * 2);
        });
        const R = 130;
        parts.forEach(function (p) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        });
        g.lineWidth = 1;
        for (let i = 0; i < parts.length; i++) {
          for (let j = i + 1; j < parts.length; j++) {
            const a = parts[i], b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 < R * R) { g.strokeStyle = rgb(a.x / W, (1 - Math.sqrt(d2) / R) * 0.26); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
          }
          g.fillStyle = rgb(parts[i].x / W, 0.7); g.beginPath(); g.arc(parts[i].x, parts[i].y, 1.8, 0, TAU); g.fill();
        }
      }
    };
  }

  /* ---------------- SKILLS : hex grid with ripples ---------------- */
  function skillsScene() {
    return {
      init: function () {},
      draw: function (g, dt, t, W, H) {
        g.clearRect(0, 0, W, H);
        const s = W < 700 ? 30 : 42, hw = Math.sqrt(3) * s, rowH = 1.5 * s;
        const rip = [];
        for (let i = 0; i < 3; i++) rip.push({ x: W * (0.5 + 0.42 * Math.sin(t * 0.13 + i * 2.1)), y: H * (0.5 + 0.4 * Math.cos(t * 0.11 + i * 1.7)), r: (t * 130 + i * 320) % 960 });
        const buckets = [[], [], [], [], [], [], [], []];
        for (let row = -1, y = 0; y < H + s; row++, y = row * rowH) {
          for (let col = -1; col * hw < W + hw; col++) {
            const x = col * hw + (row & 1 ? hw / 2 : 0);
            let v = 0;
            for (let k = 0; k < rip.length; k++) {
              const dx = x - rip[k].x, dy = y - rip[k].y, d = Math.sqrt(dx * dx + dy * dy);
              v = Math.max(v, Math.max(0, 1 - Math.abs(d - rip[k].r) / 70) * (1 - rip[k].r / 960));
            }
            const lvl = v > 0.5 ? 3 : v > 0.25 ? 2 : v > 0.08 ? 1 : 0;
            buckets[lvl * 2 + (x > W / 2 ? 1 : 0)].push(x, y);
          }
        }
        const lw = [0.8, 1, 1.4, 2], al = [0.07, 0.18, 0.4, 0.8];
        for (let b = 0; b < 8; b++) {
          const lvl = b >> 1, arr = buckets[b];
          if (!arr.length) continue;
          g.lineWidth = lw[lvl]; g.strokeStyle = rgb(b & 1 ? 1 : 0, al[lvl]);
          if (lvl === 3) { g.shadowColor = rgb(b & 1 ? 1 : 0, 1); g.shadowBlur = 12; }
          g.beginPath();
          for (let i = 0; i < arr.length; i += 2) {
            for (let a = 0; a < 6; a++) {
              const ang = Math.PI / 6 + a * Math.PI / 3, px = arr[i] + s * 0.94 * Math.cos(ang), py = arr[i + 1] + s * 0.94 * Math.sin(ang);
              if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.closePath();
          }
          g.stroke(); g.shadowBlur = 0;
        }
      }
    };
  }

  /* ---------------- CERTIFICATES : stage light rays + sparkles ---------------- */
  function certScene() {
    let sp = [];
    function star(g, x, y, r) {
      g.beginPath(); g.moveTo(x, y - r);
      g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
      g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
    }
    return {
      init: function (W, H) {
        sp = [];
        for (let i = 0; i < (W < 700 ? 34 : 70); i++) sp.push({ x: rand(0, W), y: rand(0, H), r: rand(3, 9), v: rand(6, 20), ph: rand(0, TAU), gold: Math.random() < 0.55 });
      },
      draw: function (g, dt, t, W, H) {
        g.clearRect(0, 0, W, H);
        const ox = W * 0.5 + mouse.x * 40, oy = -30;
        for (let i = 0; i < 7; i++) {
          const ang = Math.PI / 2 + (i - 3) * 0.17 + Math.sin(t * 0.25 + i) * 0.07, len = H * 1.4, w = 0.05;
          const gr = g.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
          gr.addColorStop(0, 'rgba(120,170,255,' + (0.1 + 0.04 * Math.sin(t * 0.8 + i)) + ')'); gr.addColorStop(1, 'rgba(120,170,255,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(ox, oy);
          g.lineTo(ox + Math.cos(ang - w) * len, oy + Math.sin(ang - w) * len);
          g.lineTo(ox + Math.cos(ang + w) * len, oy + Math.sin(ang + w) * len); g.closePath(); g.fill();
        }
        // slow light sweep
        g.save(); g.translate(((t * 90) % (W + 600)) - 300, 0); g.rotate(0.35);
        const sw = g.createLinearGradient(-90, 0, 90, 0);
        sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,230,160,0.06)'); sw.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sw; g.fillRect(-90, -200, 180, H + 400); g.restore();
        sp.forEach(function (p) {
          p.y -= p.v * dt; if (p.y < -12) { p.y = H + 12; p.x = rand(0, W); }
          const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.6 + p.ph));
          g.fillStyle = p.gold ? 'rgba(251,191,36,' + 0.7 * tw + ')' : 'rgba(125,211,252,' + 0.7 * tw + ')';
          g.shadowColor = p.gold ? '#FBBF24' : '#7DD3FC'; g.shadowBlur = 8;
          star(g, p.x + mouse.x * 8, p.y, p.r * (0.6 + 0.4 * tw)); g.shadowBlur = 0;
        });
      }
    };
  }

  /* ---------------- CONTACT : signal ripples + message packets ---------------- */
  function contactScene() {
    let rings = [], nodes = [], pk = [], sp1 = 0, sp2 = 0;
    return {
      init: function (W, H) {
        rings = []; pk = []; nodes = [];
        for (let i = 0; i < (W < 700 ? 16 : 30); i++) nodes.push({ x: rand(0, W), y: rand(0, H), vx: rand(-12, 12), vy: rand(-12, 12) });
      },
      draw: function (g, dt, t, W, H) {
        g.clearRect(0, 0, W, H);
        const mobile = W < 700;
        const o1 = { x: mobile ? W * 0.5 : W * 0.24, y: mobile ? Math.min(H * 0.22, 220) : H * 0.5, k: 0 };
        const o2 = { x: mobile ? W * 0.8 : W * 0.8, y: mobile ? H * 0.8 : H * 0.62, k: 1 };
        sp1 -= dt; sp2 -= dt;
        if (sp1 <= 0) { sp1 = 1.3; rings.push({ o: o1, r: 0, v: 130 }); }
        if (sp2 <= 0) { sp2 = 1.9; rings.push({ o: o2, r: 0, v: 90 }); }
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i]; r.r += r.v * dt;
          const life = r.r / 560; if (life >= 1) { rings.splice(i, 1); continue; }
          g.strokeStyle = rgb(r.o.k, 0.28 * (1 - life)); g.lineWidth = 1.5;
          g.beginPath(); g.arc(r.o.x + mouse.x * 10, r.o.y + mouse.y * 6, r.r, 0, TAU); g.stroke();
        }
        [o1, o2].forEach(function (o) {
          const pulse = 4 + 2 * Math.sin(t * 3 + o.k);
          g.fillStyle = rgb(o.k, 0.9); g.shadowColor = rgb(o.k, 1); g.shadowBlur = 18;
          g.beginPath(); g.arc(o.x + mouse.x * 10, o.y + mouse.y * 6, pulse, 0, TAU); g.fill(); g.shadowBlur = 0;
        });
        const R = 240;
        nodes.forEach(function (n) {
          n.x += n.vx * dt; n.y += n.vy * dt;
          if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1;
          [o1, o2].forEach(function (o) {
            const dx = n.x - o.x, dy = n.y - o.y, d = Math.sqrt(dx * dx + dy * dy);
            if (d < R) { g.strokeStyle = rgb(o.k, (1 - d / R) * 0.2); g.lineWidth = 1; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(n.x, n.y); g.stroke(); }
          });
          g.fillStyle = rgb(n.x / W, 0.55); g.beginPath(); g.arc(n.x, n.y, 2, 0, TAU); g.fill();
        });
        if (Math.random() < dt * 3 && nodes.length) {
          const o = Math.random() < 0.6 ? o1 : o2, n = nodes[Math.floor(Math.random() * nodes.length)];
          const dx = n.x - o.x, dy = n.y - o.y;
          if (dx * dx + dy * dy < R * R) pk.push({ o: o, n: n, p: 0 });
        }
        for (let i = pk.length - 1; i >= 0; i--) {
          const q = pk[i]; q.p += dt * 1.1;
          if (q.p >= 1) { pk.splice(i, 1); continue; }
          const x = q.o.x + (q.n.x - q.o.x) * q.p, y = q.o.y + (q.n.y - q.o.y) * q.p;
          g.fillStyle = rgb(q.o.k, 0.95); g.shadowColor = rgb(q.o.k, 1); g.shadowBlur = 10;
          g.fillRect(x - 3, y - 2, 6, 4); g.shadowBlur = 0;
        }
      }
    };
  }

  /* ---------------- controller ---------------- */
  const factories = { home: homeScene, about: aboutScene, skills: skillsScene, certificates: certScene, contact: contactScene };
  const S = {};
  Object.keys(factories).forEach(function (id) {
    const page = document.getElementById(id);
    if (!page) return;
    let cv = id === 'home' ? document.getElementById('home-canvas') : null;
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'bg-canvas'; cv.setAttribute('aria-hidden', 'true'); page.insertBefore(cv, page.firstChild); }
    S[id] = { page: page, cv: cv, g: cv.getContext('2d'), scene: factories[id](), W: 0, H: 0 };
  });

  let current = null, last = 0, t = 0, still = false;
  function setup(id) {
    const o = S[id], dpr = Math.min(window.devicePixelRatio || 1, 2);
    o.W = o.cv.clientWidth; o.H = o.cv.clientHeight;
    o.cv.width = Math.max(1, Math.round(o.W * dpr)); o.cv.height = Math.max(1, Math.round(o.H * dpr));
    o.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.scene.init(o.W, o.H);
  }
  function activeId() {
    for (const id in S) if (S[id].page.classList.contains('active')) return id;
    return null;
  }
  function step(o, dt) {
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);
    t += dt;
    try { o.scene.draw(o.g, dt, t, o.W, o.H); } catch (e) { console.error('[page scene]', e); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (document.hidden) return;
    const id = activeId();
    if (id !== current) { current = id; still = false; if (id) setup(id); }
    if (!id) return;
    if (reduce) { if (still) return; still = true; for (let i = 0; i < 60; i++) step(S[id], 0.05); return; }
    step(S[id], dt);
  }
  window.addEventListener('resize', function () { if (current) { setup(current); still = false; } });
  requestAnimationFrame(frame);
})();
