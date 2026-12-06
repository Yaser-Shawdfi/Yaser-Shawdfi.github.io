/* Fraud Hunt: flag fraudulent accounts in a transaction graph before fraud spreads.
   Click/tap amber (suspicious) or red (fraud) nodes. Clicking a clean node is a false positive. */
(() => {
  const W = 800, H = 500;
  const cv = document.getElementById('game');
  if (!cv) return;
  const g = cv.getContext('2d');

  const C = {
    bg1: '#141a2b', bg2: '#22193a', edge: 'rgba(255,216,121,.18)', edgeHot: 'rgba(255,107,87,.55)',
    clean: '#ffe6aa', sus: '#f7b733', fraud: '#ff5a46', flag: '#4fb3ff', ink: '#eef1f8', muted: '#a8b0c4'
  };

  let S = null;          // game state
  let mode = 'menu';     // menu | play | over | between
  let raf = 0, last = 0, running = false;
  let best = 0;
  try { best = +(localStorage.getItem('fraudHuntBest') || 0); } catch (e) {}
  const pops = [];       // floating score text

  const rnd = (a, b) => a + Math.random() * (b - a);

  function makeGraph(level) {
    const n = Math.min(24 + level * 4, 48);
    const nodes = [];
    let tries = 0;
    while (nodes.length < n && tries < 4000) {
      tries++;
      const p = { x: rnd(40, W - 40), y: rnd(70, H - 30) };
      if (nodes.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 62)) {
        nodes.push({ ...p, st: 'clean', t: 0, nb: [], r: rnd(9, 12), wob: rnd(0, 6.28) });
      }
    }
    // connect each node to its 2-3 nearest neighbours
    nodes.forEach((a, i) => {
      const near = nodes.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)])
        .filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2 + (Math.random() < .5 ? 1 : 0));
      near.forEach(([j]) => { if (!a.nb.includes(j)) { a.nb.push(j); nodes[j].nb.push(i); } });
    });
    return nodes;
  }

  function newLevel(level, keep) {
    S = Object.assign(keep || { score: 0, fp: 0, lives: 3, tp: 0, appeared: 0, flags: 0 }, {
      level, nodes: makeGraph(level), time: 0, levelLen: 30,
      spawnEvery: Math.max(0.55, 1.9 - level * 0.22), spawnT: 0.6,
      susTime: Math.max(0.7, 1.6 - level * 0.12),
      spreadEvery: Math.max(0.9, 2.6 - level * 0.25)
    });
  }

  function start() { newLevel(1); mode = 'play'; window.SFX && SFX.start(); }

  function fraudShare() {
    const bad = S.nodes.filter(n => n.st === 'fraud').length;
    return bad / S.nodes.length;
  }

  function update(dt) {
    if (mode !== 'play') return;
    S.time += dt;
    // new suspicious account appears
    S.spawnT -= dt;
    if (S.spawnT <= 0) {
      S.spawnT = S.spawnEvery * rnd(.7, 1.3);
      const clean = S.nodes.filter(n => n.st === 'clean');
      if (clean.length) { const n = clean[(Math.random() * clean.length) | 0]; n.st = 'sus'; n.t = 0; S.appeared++; }
    }
    for (const n of S.nodes) {
      n.t += dt;
      if (n.st === 'sus' && n.t > S.susTime) { n.st = 'fraud'; n.t = 0; }
      else if (n.st === 'fraud' && n.t > S.spreadEvery) {
        n.t = 0;
        const targets = n.nb.map(j => S.nodes[j]).filter(m => m.st === 'clean');
        if (targets.length) { const m = targets[(Math.random() * targets.length) | 0]; m.st = 'sus'; m.t = 0; m.spread = true; S.appeared++; window.SFX && SFX.spread(); }
      } else if (n.st === 'flag' && n.t > 1.2) { n.st = 'clean'; n.t = 0; }
      else if (n.st === 'miss' && n.t > .5) { n.st = 'clean'; n.t = 0; }
    }
    if (fraudShare() >= 0.35) return gameOver('Fraud took over 35% of the network.');
    if (S.time >= S.levelLen) {
      S.score += 50 * S.level;
      pops.push({ x: W / 2, y: H / 2, txt: `Level ${S.level} cleared  +${50 * S.level}`, t: 0, big: true });
      mode = 'between'; S.betweenT = 1.6; window.SFX && SFX.level();
    }
  }

  function gameOver(reason) {
    mode = 'over'; S.reason = reason; window.SFX && SFX.over();
    if (S.score > best) { best = S.score; try { localStorage.setItem('fraudHuntBest', best); } catch (e) {} }
  }

  function click(px, py) {
    if (mode === 'menu') return start();
    if (mode === 'over') return start();
    if (mode !== 'play') return;
    let hit = null, hd = 1e9;
    for (const n of S.nodes) { const d = Math.hypot(n.x - px, n.y - py); if (d < n.r + 14 && d < hd) { hit = n; hd = d; } }
    if (!hit) return;
    S.flags++;
    if (hit.st === 'sus' || hit.st === 'fraud') {
      const pts = (hit.st === 'sus' ? 15 : 10) * S.level;
      S.score += pts; S.tp++;
      pops.push({ x: hit.x, y: hit.y - 16, txt: '+' + pts, t: 0, col: C.flag });
      hit.st = 'flag'; hit.t = 0; window.SFX && SFX.flag();
    } else if (hit.st === 'clean') {
      S.fp++; S.lives--; S.score = Math.max(0, S.score - 20);
      pops.push({ x: hit.x, y: hit.y - 16, txt: 'false positive', t: 0, col: C.fraud });
      hit.st = 'miss'; hit.t = 0; window.SFX && SFX.wrong();
      if (S.lives <= 0) gameOver('Three false positives. Real customers got blocked.');
    }
  }

  /* ---------- drawing ---------- */
  function bg() {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, C.bg1); gr.addColorStop(1, C.bg2);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function text(t, x, y, size, col, align = 'center', weight = 700) {
    g.font = `${weight} ${size}px Inter, system-ui, sans-serif`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y);
  }
  function mono(t, x, y, size, col, align = 'left') {
    g.font = `700 ${size}px "JetBrains Mono", monospace`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y);
  }

  function drawGraph(time) {
    const N = S.nodes;
    N.forEach((a, i) => a.nb.forEach(j => {
      if (j < i) return; const b = N[j];
      const hot = (a.st === 'fraud' && b.st !== 'flag') || (b.st === 'fraud' && a.st !== 'flag');
      g.strokeStyle = hot ? C.edgeHot : C.edge; g.lineWidth = hot ? 2 : 1.2;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }));
    for (const n of N) {
      const wob = Math.sin(time * 2 + n.wob) * 1.2;
      let col = C.clean, r = n.r + wob * .3;
      if (n.st === 'sus') { col = C.sus; r += 2 + Math.sin(time * 14) * 2; }
      if (n.st === 'fraud') { col = C.fraud; r += 3; }
      if (n.st === 'flag') col = C.flag;
      if (n.st === 'miss') col = '#8a8f9c';
      if (n.st === 'sus' || n.st === 'fraud') {
        g.fillStyle = n.st === 'fraud' ? 'rgba(255,90,70,.22)' : 'rgba(247,183,51,.22)';
        g.beginPath(); g.arc(n.x, n.y, r + 9, 0, 7); g.fill();
      }
      g.fillStyle = col; g.beginPath(); g.arc(n.x, n.y, r, 0, 7); g.fill();
      if (n.st === 'flag') { g.strokeStyle = '#0d2238'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(n.x - 5, n.y); g.lineTo(n.x - 1, n.y + 4); g.lineTo(n.x + 6, n.y - 5); g.stroke(); }
      if (n.st === 'fraud') { g.fillStyle = '#2a0b07'; g.font = '700 12px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', n.x, n.y + 1); }
    }
  }

  function hud() {
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W, 46);
    mono(`SCORE ${S.score}`, 16, 23, 16, C.ink);
    mono(`LEVEL ${S.level}`, 190, 23, 16, C.ink);
    const share = fraudShare();
    mono('FRAUD', 320, 23, 14, C.muted);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(380, 15, 150, 16);
    g.fillStyle = share > .25 ? C.fraud : C.sus; g.fillRect(380, 15, Math.min(1, share / .35) * 150, 16);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(380, 15, 150, 16);
    const left = Math.max(0, Math.ceil(S.levelLen - S.time));
    mono(`${left}s`, 560, 23, 16, C.ink);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i < S.lives ? C.flag : 'rgba(255,255,255,.18)';
      g.beginPath(); g.arc(W - 70 + i * 22, 23, 7, 0, 7); g.fill();
    }
  }

  function drawPops(dt) {
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt;
      const a = Math.max(0, 1 - p.t / (p.big ? 1.6 : .9));
      g.globalAlpha = a;
      text(p.txt, p.x, p.y - p.t * 30, p.big ? 28 : 15, p.col || C.sus);
      g.globalAlpha = 1;
      if (a <= 0) pops.splice(i, 1);
    }
  }

  function legend(y) {
    const items = [[C.sus, 'suspicious (flag it)'], [C.fraud, 'fraud (it spreads)'], [C.clean, 'clean (leave it)']];
    items.forEach(([c, t], i) => {
      const x = 135 + i * 205;
      g.fillStyle = c; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      text(t, x + 14, y, 14, C.ink, 'left', 500);
    });
  }

  function menu(time) {
    if (!S) newLevel(1);
    drawGraph(time);
    g.fillStyle = 'rgba(10,12,20,.72)'; g.fillRect(0, 0, W, H);
    text('Fraud Hunt', W / 2, 130, 52, C.sus, 'center', 800);
    text('Fraud moves through a transaction graph. Flag the bad accounts before it spreads.', W / 2, 190, 17, C.ink, 'center', 500);
    text("Don't flag clean accounts: three false positives and you're out.", W / 2, 218, 17, C.ink, 'center', 500);
    legend(275);
    text('Click or tap to start', W / 2, 350, 22, '#fff');
    if (best) mono(`BEST ${best}`, W / 2, 395, 16, C.muted, 'center');
  }

  function over() {
    g.fillStyle = 'rgba(10,12,20,.8)'; g.fillRect(0, 0, W, H);
    text('Game over', W / 2, 110, 46, C.fraud, 'center', 800);
    text(S.reason, W / 2, 160, 18, C.ink, 'center', 500);
    const prec = S.flags ? S.tp / S.flags : 0, rec = S.appeared ? S.tp / S.appeared : 0;
    const f1 = prec + rec ? 2 * prec * rec / (prec + rec) : 0;
    const rows = [['Score', S.score], ['Level reached', S.level], ['Precision', (prec * 100).toFixed(0) + '%'], ['Recall', (rec * 100).toFixed(0) + '%'], ['F1', f1.toFixed(2)], ['Best', best]];
    rows.forEach(([k, v], i) => { mono(k, W / 2 - 120, 215 + i * 32, 17, C.muted); mono(String(v), W / 2 + 120, 215 + i * 32, 17, C.ink, 'right'); });
    text('Click or tap to play again', W / 2, 440, 20, '#fff');
  }

  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    const time = ts / 1000;
    if (mode === 'between') {
      S.betweenT -= dt;
      if (S.betweenT <= 0) { newLevel(S.level + 1, S); mode = 'play'; }
    }
    update(dt);
    bg();
    if (mode === 'menu') menu(time);
    else {
      drawGraph(time); hud();
      if (mode === 'over') over();
    }
    drawPops(dt);
    raf = requestAnimationFrame(frame);
  }

  function toCanvas(e) {
    const r = cv.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return [(p.clientX - r.left) * W / r.width, (p.clientY - r.top) * H / r.height];
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = toCanvas(e); click(x, y); });
  addEventListener('keydown', e => { if (running && (e.key === ' ' || e.key === 'Enter') && mode !== 'play') { e.preventDefault(); start(); } });

  function fit() {
    const d = devicePixelRatio || 1;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }

  window.FraudHunt = {
    open() { fit(); running = true; last = 0; if (mode === 'play') mode = 'play'; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    close() { running = false; cancelAnimationFrame(raf); if (mode === 'play') { mode = 'menu'; S = null; } }
  };
})();
