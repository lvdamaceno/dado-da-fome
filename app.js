(() => {
  'use strict';

  const MIN_SIDES = 2, MAX_SIDES = 100;

  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), dieEl = $('die'), shadowEl = $('shadow'), hint = $('hint');
  const result = $('result'), rEmoji = $('rEmoji'), rName = $('rName'), again = $('again');
  const canvas = $('fx'), ctx = canvas.getContext('2d');

  // ---------- vetores ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ---------- quaternions [x,y,z,w] ----------
  const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qconj = (q) => [-q[0], -q[1], -q[2], q[3]];
  const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qaxis = (axis, ang) => { const s = Math.sin(ang / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(ang / 2)]; };

  function qmat(q) {
    const [x, y, z, w] = q;
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w),     2 * (x * z + y * w),
      2 * (x * y + z * w),     1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w),     2 * (y * z + x * w),     1 - 2 * (x * x + y * y),
    ];
  }
  function matq(m) {
    const [r00, r01, r02, r10, r11, r12, r20, r21, r22] = m;
    const t = r00 + r11 + r22; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(r21 - r12) / s, (r02 - r20) / s, (r10 - r01) / s, s / 4]; }
    if (r00 > r11 && r00 > r22) { s = Math.sqrt(1 + r00 - r11 - r22) * 2; return [s / 4, (r01 + r10) / s, (r02 + r20) / s, (r21 - r12) / s]; }
    if (r11 > r22) { s = Math.sqrt(1 + r11 - r00 - r22) * 2; return [(r01 + r10) / s, s / 4, (r12 + r21) / s, (r02 - r20) / s]; }
    s = Math.sqrt(1 + r22 - r00 - r11) * 2; return [(r02 + r20) / s, (r12 + r21) / s, s / 4, (r10 - r01) / s];
  }
  const qrot = (q, v) => { const m = qmat(q); return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; };

  // =====================================================================
  //  GEOMETRIA: gera um sólido com N faces (2 a 100)
  //   2      -> moeda
  //   3      -> prisma triangular (3 lados "rolam", as tampas são lisas)
  //   4,6,8,12,20 -> sólidos platônicos (dados clássicos)
  //   outros -> poliedro com N faces distribuídas de forma uniforme
  // =====================================================================
  const D = 150; // distância do centro até cada face (px)
  const PHI = (1 + Math.sqrt(5)) / 2;

  function platonicNormals(n) {
    const out = [];
    if (n === 4) return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(norm);
    if (n === 6) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (n === 8) { for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) out.push(norm([a, b, c])); return out; }
    if (n === 12) { for (const a of [1, -1]) for (const b of [1, -1]) out.push(norm([0, a, b * PHI]), norm([a, b * PHI, 0]), norm([b * PHI, 0, a])); return out; }
    if (n === 20) {
      for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) out.push(norm([a, b, c]));
      for (const a of [1, -1]) for (const b of [1, -1]) out.push(norm([0, a / PHI, b * PHI]), norm([a / PHI, b * PHI, 0]), norm([b * PHI, 0, a / PHI]));
      return out;
    }
    return null;
  }

  function spreadNormals(n) { // espiral de Fibonacci + repulsão para uniformizar
    let P = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = i * 2.399963229728653;
      P.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const iters = 90, d0 = Math.sqrt(4 * Math.PI / n);
    for (let it = 0; it < iters; it++) {
      const step = 0.12 * d0 * (1 - it / iters) + 0.002;
      P = P.map((p, i) => {
        let f = [0, 0, 0];
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const d = sub(p, P[j]), l2 = dot(d, d) + 1e-9;
          f = add(f, mul(d, 1 / (l2 * Math.sqrt(l2))));
        }
        f = sub(f, mul(p, dot(f, p)));
        return norm(add(p, mul(norm(f), step)));
      });
    }
    return P;
  }

  function solve3(r0, r1, r2, d) { // resolve  r·x = d  para os 3 planos
    const c12 = cross(r1, r2), det = dot(r0, c12);
    if (Math.abs(det) < 1e-6) return null;
    const s = add(add(c12, cross(r2, r0)), cross(r0, r1));
    return mul(s, d / det);
  }

  function polyhedronVerts(P) { // vértices 3D de cada face (interseção dos planos x·p = D)
    const n = P.length, eps = D * 1e-4;
    return P.map((pi, i) => {
      let cand = [];
      for (let j = 0; j < n; j++) if (j !== i) cand.push(j);
      if (n > 40) cand = cand.sort((a, b) => dot(pi, P[b]) - dot(pi, P[a])).slice(0, 40);
      const verts = [];
      for (let a = 0; a < cand.length; a++) {
        for (let b = a + 1; b < cand.length; b++) {
          const x = solve3(pi, P[cand[a]], P[cand[b]], D);
          if (!x) continue;
          let ok = true;
          for (let m = 0; m < n; m++) if (dot(x, P[m]) > D + eps) { ok = false; break; }
          if (!ok) continue;
          if (verts.some((v) => len(sub(v, x)) < D * 1e-3)) continue;
          verts.push(x);
        }
      }
      return verts;
    });
  }

  // transforma uma face (vértices 3D) em dados 2D prontos para o DOM
  function makeFace(n, foot, verts3, upHint, label) {
    if (verts3.length < 3) return null;
    const c3 = mul(verts3.reduce(add), 1 / verts3.length);
    let up;
    if (verts3.length === 3) up = norm(sub(verts3[0], c3));            // triângulo: ponta para cima
    else {
      let ref = upHint || [0, 1, 0];
      if (Math.abs(dot(n, ref)) > 0.95) ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      up = norm(sub(ref, mul(n, dot(ref, n))));
    }
    const yA = mul(up, -1), xA = cross(yA, n);
    let pts = verts3.map((v) => { const d = sub(v, foot); return [dot(d, xA), dot(d, yA)]; });
    let cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    pts = pts.map((p) => [cx + (p[0] - cx) * 0.985, cy + (p[1] - cy) * 0.985]); // folga entre faces
    let rin = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
      rin = Math.min(rin, Math.abs(ex * (cy - a[1]) - ey * (cx - a[0])) / l);
    }
    return { n, xA, yA, foot, pts, cx, cy, rin, label, tri: verts3.length === 3, verts3 };
  }

  function buildGeometry(N) {
    const faces = [];
    const push = (f) => { if (f) faces.push(f); };

    if (N === 2) { // moeda
      const R = 120, H = 18, seg = 48;
      for (const [s, label] of [[1, 0], [-1, 1]]) {
        const verts = [];
        for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; verts.push([Math.cos(a) * R, Math.sin(a) * R, s * H]); }
        push(makeFace([0, 0, s], [0, 0, s * H], verts, [0, 1, 0], label));
      }
      const w = R * Math.sin(Math.PI / seg);
      for (let i = 0; i < seg; i++) {
        const a = (i + 0.5) / seg * Math.PI * 2, n = [Math.cos(a), Math.sin(a), 0], t = [-Math.sin(a), Math.cos(a), 0];
        const foot = mul(n, R * Math.cos(Math.PI / seg));
        const v = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, z]) => add(add(foot, mul(t, u * w)), [0, 0, z * H]));
        push(makeFace(n, foot, v, [0, 0, 1], null));
      }
    } else if (N === 3) { // prisma triangular
      const d3 = 70, r = 2 * d3, L = 230, h = L / 2;
      const ang = (k) => (30 + 120 * k) * Math.PI / 180;
      for (let k = 0; k < 3; k++) {
        const a = ang(k), n = [Math.cos(a), Math.sin(a), 0];
        const va = [Math.cos(a - Math.PI / 3) * r, Math.sin(a - Math.PI / 3) * r], vb = [Math.cos(a + Math.PI / 3) * r, Math.sin(a + Math.PI / 3) * r];
        push(makeFace(n, mul(n, d3), [[va[0], va[1], -h], [vb[0], vb[1], -h], [vb[0], vb[1], h], [va[0], va[1], h]], [0, 0, 1], k));
      }
      for (const s of [1, -1]) {
        const tri = [0, 1, 2].map((k) => { const a = ang(k) + Math.PI / 3; return [Math.cos(a) * r, Math.sin(a) * r, s * h]; });
        push(makeFace([0, 0, s], [0, 0, s * h], tri, [0, 1, 0], null));
      }
    } else {
      const P = platonicNormals(N) || spreadNormals(N);
      const V = polyhedronVerts(P);
      P.forEach((p, i) => push(makeFace(p, mul(p, D), V[i], [0, 1, 0], i)));
    }
    return faces;
  }

  // =====================================================================
  //  APP
  // =====================================================================
  async function init() {
    let cfg;
    try {
      const r = await fetch('config.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      cfg = await r.json();
    } catch (err) {
      return fatal('Não consegui ler o config.json. Se abriu o index.html direto do arquivo, rode um servidor local (python3 -m http.server) ou use o link publicado.');
    }
    const foods = (Array.isArray(cfg.opcoes) ? cfg.opcoes : [])
      .filter((o) => o && typeof o.nome === 'string' && o.nome.trim())
      .map((o) => ({ name: o.nome.trim(), emoji: (o.emoji || '🍽️').toString() }));
    if (foods.length < MIN_SIDES) return fatal('Coloque pelo menos 2 opções no config.json.');
    if (foods.length > MAX_SIDES) { console.warn(`config.json: só as primeiras ${MAX_SIDES} opções são usadas.`); foods.length = MAX_SIDES; }
    start(cfg, foods);
  }

  function fatal(msg) {
    hint.textContent = msg;
    hint.classList.remove('off'); hint.classList.add('err');
  }

  function start(cfg, foods) {
    const N = foods.length;
    const DURATION = Number(cfg.duracaoGiro) > 500 ? Number(cfg.duracaoGiro) : 4200;

    // ---------- monta o dado ----------
    let faces;
    try { faces = buildGeometry(N); } catch (err) { console.error(err); faces = []; }
    const labeled = faces.filter((f) => f.label !== null);
    if (labeled.length !== N) return fatal(`Não consegui montar um dado com ${N} lados. Tente outra quantidade de opções.`);
    let BASE_R = 0;
    faces.forEach((f) => f.verts3.forEach((v) => { BASE_R = Math.max(BASE_R, len(v)); }));

    faces.forEach((f, idx) => {
      const el = document.createElement('div');
      el.className = 'face' + (f.label === null ? ' plain' : '');
      const hue = f.label === null ? 30 : Math.round((f.label * 360) / N);
      f.hue = hue;
      el.style.setProperty('--h', String(hue));
      el.style.setProperty('--ga', ((idx * 47) % 180) + 'deg');
      el.style.setProperty('--tone', String(20 + (idx * 13) % 25));
      el.style.setProperty('--ox', ((idx * 53) % 220) + 'px');
      el.style.setProperty('--oy', ((idx * 97) % 260) + 'px');
      el.style.setProperty('--wl', (((idx * 7) % 9) - 4) + '%');

      const xs = f.pts.map((p) => p[0]), ys = f.pts.map((p) => p[1]);
      const minX = Math.min(...xs), minY = Math.min(...ys);
      el.style.width = (Math.max(...xs) - minX) + 'px';
      el.style.height = (Math.max(...ys) - minY) + 'px';
      el.style.left = minX + 'px';
      el.style.top = minY + 'px';
      el.style.transformOrigin = `${-minX}px ${-minY}px`;
      el.style.clipPath = 'polygon(' + f.pts.map((p) => `${(p[0] - minX).toFixed(2)}px ${(p[1] - minY).toFixed(2)}px`).join(',') + ')';
      const t = f.foot;
      el.style.transform = `matrix3d(${f.xA[0]},${f.xA[1]},${f.xA[2]},0,${f.yA[0]},${f.yA[1]},${f.yA[2]},0,` +
        `${f.n[0]},${f.n[1]},${f.n[2]},0,${t[0]},${t[1]},${t[2]},1)`;

      let html = '';
      if (f.label !== null) html += '<div class="content"><span class="e"></span><span class="n"></span></div>';
      html += '<div class="shade"></div><div class="glow"></div>';
      el.innerHTML = html;
      if (f.label !== null) {
        const food = foods[f.label], c = el.querySelector('.content');
        const es = Math.max(14, Math.min(64, f.rin * 0.7)), ns = Math.max(6, Math.min(22, f.rin * 0.26));
        c.style.left = (f.cx - minX) + 'px';
        c.style.top = (f.cy - minY) + 'px';
        c.style.width = (f.rin * (f.tri ? 2.0 : 1.6)) + 'px';
        c.style.setProperty('--es', es + 'px');
        c.style.setProperty('--ns', ns + 'px');
        el.querySelector('.e').textContent = food.emoji;
        const nm = el.querySelector('.n');
        nm.textContent = food.name;
        if (ns < 9 || N > 60) nm.style.display = 'none'; // faces pequenas: só o desenho
      }
      f.el = el; f.shade = el.querySelector('.shade');
      dieEl.appendChild(el);
    });

    // ---------- estado ----------
    let q = qnorm(qmul(qaxis([1, 0, 0], 0.5), qaxis([0, 1, 0], 0.6)));
    let state = 'idle'; // idle | rolling | landed
    let k = 1, scale = 1, scaleTarget = 1;
    let autoSpin = true; // giro automático só até o primeiro toque
    let vx = 0, vy = 0;  // velocidade angular (rad/s)
    let winner = null, roll = null, last = performance.now(), modalOpen = false;
    const LIGHT = norm([-0.35, -0.55, 0.75]);

    function resize() {
      const w = innerWidth, h = innerHeight;
      k = Math.min(Math.min(w, h * 1.05) * 0.78 / (BASE_R * 2), 1.4, 218 / BASE_R);
      k = Math.max(0.2, k);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    addEventListener('resize', resize);
    resize();

    const ease = (p) => 1 - Math.pow(1 - p, 4);

    function render(y, z, lift) {
      const m = qmat(q);
      dieEl.style.transform =
        `translate3d(0,${y}px,${z}px) scale(${k * scale}) ` +
        `matrix3d(${m[0]},${m[3]},${m[6]},0,${m[1]},${m[4]},${m[7]},0,${m[2]},${m[5]},${m[8]},0,0,0,0,1)`;
      const sy = BASE_R * 1.12 * k;
      const sc = Math.max(0.35, 1 - lift * 0.55) * k * scale;
      shadowEl.style.transform = `translate(-50%,-50%) translateY(${sy}px) scale(${sc / 1})`;
      shadowEl.style.opacity = String(Math.max(0.15, 1 - lift * 0.8));
      for (const f of faces) {
        const lit = Math.max(0, dot(qrot(q, f.n), LIGHT));
        f.shade.style.opacity = (0.5 * (1 - lit)).toFixed(3);
      }
    }

    // ---------- sorteio ----------
    function startRoll() {
      if (state === 'rolling') return;
      closeResult(true);
      state = 'rolling'; autoSpin = false;
      hint.classList.add('off');
      faces.forEach((f) => f.el.classList.remove('win'));

      // não repete a última face (exceto moeda, onde só há 2 opções)
      const noRepeat = cfg.naoRepetirUltima !== false && labeled.length > 2 && winner;
      const pool = noRepeat ? labeled.filter((f) => f !== winner) : labeled;
      winner = pool[Math.floor(Math.random() * pool.length)];
      const qFinal = qnorm(matq([...winner.xA, ...winner.yA, ...winner.n]));
      let qd = qmul(qFinal, qconj(q));
      if (qd[3] < 0) qd = qd.map((v) => -v);
      qd = qnorm(qd);
      const theta = 2 * Math.acos(Math.min(1, qd[3]));
      const sn = Math.sin(theta / 2);
      const axis = sn > 1e-4 ? [qd[0] / sn, qd[1] / sn, qd[2] / sn] : norm([Math.random() - .5, 1, Math.random() - .5]);
      const spins = 3 + Math.floor(Math.random() * 2);
      roll = {
        t0: performance.now(), qStart: q.slice(), qFinal, axis,
        total: theta + Math.PI * 2 * spins,
        axis2: norm([Math.random() - .5, Math.random() - .5, Math.random() - .5]),
        wob: 1.1 + Math.random() * 0.6,
      };
      scaleTarget = 1;
    }

    function land() {
      state = 'landed';
      q = roll.qFinal;
      scaleTarget = 1.12;
      winner.el.classList.add('win');
      document.documentElement.style.setProperty('--accent', String(winner.hue));
      shockwave();
      const food = foods[winner.label];
      burst(winner.hue, food.emoji);
      setTimeout(() => showResult(food), 900);
    }

    function showResult(food) {
      if (state !== 'landed') return;
      rEmoji.textContent = food.emoji;
      rName.textContent = food.name;
      result.classList.remove('show');
      void result.offsetWidth;
      result.classList.add('show');
      result.setAttribute('aria-hidden', 'false');
      modalOpen = true;
      again.focus({ preventScroll: true });
    }

    function closeResult(silent) {
      if (!modalOpen && !result.classList.contains('show')) return;
      modalOpen = false;
      result.classList.remove('show');
      result.setAttribute('aria-hidden', 'true');
      if (!silent) { hint.classList.remove('off'); scaleTarget = 1; state = 'idle'; stage.focus({ preventScroll: true }); }
    }

    function shockwave() {
      const r = document.createElement('div');
      r.className = 'ring';
      r.addEventListener('animationend', () => r.remove());
      document.body.appendChild(r);
    }

    // ---------- confete ----------
    const parts = [];
    function burst(hue, emoji) {
      const cx = innerWidth / 2, cy = innerHeight / 2;
      for (let i = 0; i < 170; i++) {
        const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 16;
        parts.push({
          x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6,
          rot: Math.random() * 6.28, vr: (Math.random() - .5) * 0.4,
          size: 7 + Math.random() * 9,
          color: `hsl(${(hue + Math.random() * 140 - 40 + 360) % 360} 90% ${55 + Math.random() * 20}%)`,
          emoji: i % 9 === 0 ? emoji : null,
        });
      }
    }
    let dirty = false;
    function drawParts(dt) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const f = dt * 60;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += 0.38 * f; p.vx *= Math.pow(0.985, f); p.vy *= Math.pow(0.992, f);
        p.x += p.vx * f; p.y += p.vy * f; p.rot += p.vr * f;
        if (p.y > innerHeight + 60) { parts.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (p.emoji) { ctx.font = `${p.size * 2.6}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.emoji, 0, 0); }
        else { ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); }
        ctx.restore();
      }
    }

    // ---------- loop principal ----------
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      scale += (scaleTarget - scale) * Math.min(1, dt * 6);
      let y = 0, z = 0, lift = 0;

      if (state === 'idle') {
        const decay = Math.exp(-dt * 2.2); vx *= decay; vy *= decay;
        q = qnorm(qmul(qmul(qaxis([0, 1, 0], dt * ((autoSpin ? 0.38 : 0) + vy)), qaxis([1, 0, 0], dt * ((autoSpin ? 0.13 : 0) + vx))), q));
        y = Math.sin(now / 900) * 10 * k;
      } else if (state === 'rolling') {
        const p = Math.min(1, (now - roll.t0) / DURATION);
        const e = ease(p);
        const rot = qaxis(roll.axis, e * roll.total);
        const wob = qaxis(roll.axis2, roll.wob * (1 - e) * Math.sin(e * Math.PI * 4));
        q = qnorm(qmul(wob, qmul(rot, roll.qStart)));
        let h = 0;
        if (p < 0.4) h = Math.sin(Math.PI * p / 0.4);
        else if (p < 0.58) h = 0.16 * Math.sin(Math.PI * (p - 0.4) / 0.18);
        else if (p < 0.68) h = 0.05 * Math.sin(Math.PI * (p - 0.58) / 0.10);
        lift = h; y = -h * 120 * k; z = h * 160;
        scaleTarget = 1 + 0.06 * h;
        if (p >= 1) land();
      } else {
        y = Math.sin(now / 1100) * 4 * k;
      }

      render(y, z, lift);
      if (parts.length) { drawParts(dt); dirty = true; }
      else if (dirty) { ctx.clearRect(0, 0, innerWidth, innerHeight); dirty = false; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame((t) => { last = t; frame(t); });

    // ---------- entradas ----------
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (state === 'rolling' || modalOpen) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
      vx = vy = 0; autoSpin = false;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      if (!drag.moved) { drag.moved = true; stage.classList.add('dragging'); hint.classList.add('off'); scaleTarget = 1; }
      const now = performance.now(), dt = Math.max(0.001, (now - drag.t) / 1000);
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const sens = 0.0075 / Math.max(0.6, k);
      q = qnorm(qmul(qmul(qaxis([0, 1, 0], dx * sens), qaxis([1, 0, 0], -dy * sens)), q));
      vy += (dx * sens / dt - vy) * 0.4; vx += (-dy * sens / dt - vx) * 0.4;
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      stage.classList.remove('dragging');
      if (!d.moved) { if (e.type === 'pointerup') startRoll(); return; }
      if (performance.now() - d.t > 90) vx = vy = 0;
      const cap = 14; vx = Math.max(-cap, Math.min(cap, vx)); vy = Math.max(-cap, Math.min(cap, vy));
      faces.forEach((f) => f.el.classList.remove('win'));
      state = 'idle'; hint.classList.remove('off');
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && state !== 'rolling' && !modalOpen) { e.preventDefault(); startRoll(); }
    });
    again.addEventListener('click', (e) => { e.stopPropagation(); startRoll(); });
    result.addEventListener('click', (e) => { if (e.target === result || (e.target.closest('.card') && e.target !== again)) closeResult(false); });

    // ---------- lista de opções ----------
    const menuBtn = $('menuBtn'), optList = $('optList'), optItems = $('optItems');
    $('optCount').textContent = `${N} ${N === 2 ? 'lados (moeda)' : 'lados'}`;
    foods.forEach((f) => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><span></span>';
      li.children[0].textContent = f.emoji; li.children[1].textContent = f.name;
      optItems.appendChild(li);
    });
    function toggleList(open) {
      const on = open === undefined ? !optList.classList.contains('show') : open;
      optList.classList.toggle('show', on);
      optList.setAttribute('aria-hidden', String(!on));
      menuBtn.setAttribute('aria-expanded', String(on));
    }
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleList(); });
    document.addEventListener('pointerdown', (e) => {
      if (!optList.contains(e.target) && !menuBtn.contains(e.target)) toggleList(false);
    });

    // ---------- GitHub ----------
    const ghBtn = $('ghBtn');
    if (cfg.repositorio) ghBtn.href = cfg.repositorio; else ghBtn.hidden = true;

    // ---------- apoio (marmita) ----------
    const ap = cfg.apoio || {};
    const supBtn = $('supBtn'), sup = $('support');
    if (!ap.pix && !ap.link) { supBtn.hidden = true; }
    else {
      $('supBtnText').textContent = ap.botao || 'Me paga uma marmita';
      $('sTitle').textContent = ap.titulo || 'Me paga uma marmita! 🍛';
      $('sText').textContent = ap.texto || '';
      if (ap.pix) { $('sPix').hidden = false; $('sPixKey').textContent = ap.pix; }
      if (ap.link) { const a = $('sLink'); a.hidden = false; a.href = ap.link; }
      const openSup = (on) => { sup.classList.toggle('show', on); sup.setAttribute('aria-hidden', String(!on)); };
      supBtn.addEventListener('click', () => openSup(true));
      sup.addEventListener('click', (e) => { if (e.target === sup || e.target.id === 'sClose') openSup(false); });
      $('sCopy').addEventListener('click', async () => {
        const b = $('sCopy');
        try { await navigator.clipboard.writeText(ap.pix); }
        catch { const t = document.createElement('textarea'); t.value = ap.pix; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
        b.textContent = 'Copiado! ✅'; setTimeout(() => { b.textContent = 'Copiar chave Pix'; }, 2000);
      });
      addEventListener('keydown', (e) => { if (e.key === 'Escape') openSup(false); });
    }

    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      toggleList(false);
      if (modalOpen) closeResult(false);
    });
  }

  init();
})();
