(() => {
  'use strict';

  // ---------- dados / config ----------
  const SIDES = 20; // icosaedro
  const list = (typeof FOODS !== 'undefined' && FOODS.length)
    ? FOODS : [{ name: 'Configure o config.js', emoji: '🍽️' }];
  const foods = Array.from({ length: SIDES }, (_, i) => list[i % list.length]);
  const DURATION = (typeof ROLL_DURATION === 'number') ? ROLL_DURATION : 4200;

  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), dieEl = $('die'), shadowEl = $('shadow'), hint = $('hint');
  const result = $('result'), rEmoji = $('rEmoji'), rName = $('rName'), again = $('again');
  const canvas = $('fx'), ctx = canvas.getContext('2d');

  // ---------- vetores ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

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

  function qmat(q) { // matriz 3x3 (linha a linha)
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

  // ---------- geometria do icosaedro ----------
  const P = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, P, 0], [1, P, 0], [-1, -P, 0], [1, -P, 0], [0, -1, P], [0, 1, P],
             [0, -1, -P], [0, 1, -P], [P, 0, -1], [P, 0, 1], [-P, 0, -1], [-P, 0, 1]];
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
             [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
             [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
             [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

  const S0 = 100;                       // px por unidade (aresta = 2 * S0)
  const EDGE = 2 * S0 * 0.985;          // pequena folga entre as faces
  const TRI_H = EDGE * Math.sqrt(3) / 2;
  const BASE_R = 1.9 * S0;              // raio aproximado do dado (px)

  const faces = F.map((idx, i) => {
    const vs = idx.map((k) => V[k]);
    const c = [(vs[0][0] + vs[1][0] + vs[2][0]) / 3, (vs[0][1] + vs[1][1] + vs[2][1]) / 3, (vs[0][2] + vs[1][2] + vs[2][2]) / 3];
    const n = norm(c);
    const up = norm(sub(vs[0], c));
    const yA = [-up[0], -up[1], -up[2]];  // "baixo" no CSS
    const xA = cross(yA, n);
    return { i, n, xA, yA, c };
  });

  // ---------- monta o DOM do dado ----------
  faces.forEach((f) => {
    const el = document.createElement('div');
    el.className = 'face';
    el.style.setProperty('--h', String(Math.round((f.i * 360) / SIDES)));
    el.style.setProperty('--ga', ((f.i * 47) % 180) + 'deg');
    el.style.setProperty('--tone', String(20 + (f.i * 13) % 25));
    el.style.setProperty('--ox', ((f.i * 53) % 220) + 'px');
    el.style.setProperty('--oy', ((f.i * 97) % 260) + 'px');
    el.style.setProperty('--wl', (((f.i * 7) % 9) - 4) + '%');
    el.style.width = EDGE + 'px';
    el.style.height = TRI_H + 'px';
    el.style.left = -EDGE / 2 + 'px';
    el.style.top = -TRI_H * 2 / 3 + 'px';
    el.style.transformOrigin = '50% 66.667%';
    const t = f.c.map((v) => v * S0);
    el.style.transform = `matrix3d(${f.xA[0]},${f.xA[1]},${f.xA[2]},0,${f.yA[0]},${f.yA[1]},${f.yA[2]},0,` +
      `${f.n[0]},${f.n[1]},${f.n[2]},0,${t[0]},${t[1]},${t[2]},1)`;
    const food = foods[f.i];
    el.innerHTML = `<div class="content"><span class="e"></span><span class="n"></span></div>` +
      `<div class="shade"></div><div class="glow"></div>`;
    el.querySelector('.e').textContent = food.emoji;
    el.querySelector('.n').textContent = food.name;
    f.el = el; f.shade = el.querySelector('.shade');
    dieEl.appendChild(el);
  });

  // ---------- estado ----------
  let q = qnorm(qmul(qaxis([1, 0, 0], 0.5), qaxis([0, 1, 0], 0.6)));
  let state = 'idle'; // idle | rolling | landed
  let k = 1;          // escala responsiva
  let scale = 1, scaleTarget = 1;
  let autoSpin = true; // giro automático só até o primeiro toque
  let vx = 0, vy = 0; // velocidade angular (rad/s)
  let winner = null, roll = null, last = performance.now(), modalOpen = false;

  const LIGHT = norm([-0.35, -0.55, 0.75]);

  function resize() {
    const w = innerWidth, h = innerHeight;
    k = Math.max(0.35, Math.min(w, h * 1.05) * 0.78 / (BASE_R * 2));
    k = Math.min(k, 1.15);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  const ease = (p) => 1 - Math.pow(1 - p, 4); // easeOutQuart

  function render(y, z, lift) {
    const m = qmat(q);
    dieEl.style.transform =
      `translate3d(0,${y}px,${z}px) scale(${k * scale}) ` +
      `matrix3d(${m[0]},${m[3]},${m[6]},0,${m[1]},${m[4]},${m[7]},0,${m[2]},${m[5]},${m[8]},0,0,0,0,1)`;

    // sombra no chão
    const sy = BASE_R * 1.12 * k;
    const sc = Math.max(0.35, 1 - lift * 0.55) * k * scale;
    shadowEl.style.transform = `translate(-50%,-50%) translateY(${sy}px) scale(${sc})`;
    shadowEl.style.opacity = String(Math.max(0.15, 1 - lift * 0.8));

    // iluminação por face
    for (const f of faces) {
      const wn = qrot(q, f.n);
      const lit = Math.max(0, dot(wn, LIGHT));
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

    const pick = Math.floor(Math.random() * SIDES);
    winner = faces[pick];
    const R = [...winner.xA, ...winner.yA, ...winner.n]; // linhas: eixos da face
    const qFinal = qnorm(matq(R));

    let qd = qmul(qFinal, qconj(q));
    if (qd[3] < 0) qd = qd.map((v) => -v);
    qd = qnorm(qd);
    const theta = 2 * Math.acos(Math.min(1, qd[3]));
    const sn = Math.sin(theta / 2);
    const axis = sn > 1e-4 ? [qd[0] / sn, qd[1] / sn, qd[2] / sn] : norm([Math.random() - .5, 1, Math.random() - .5]);
    const spins = 3 + Math.floor(Math.random() * 2); // voltas extras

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
    document.documentElement.style.setProperty('--accent', winner.el.style.getPropertyValue('--h'));
    shockwave();
    const food = foods[winner.i];
    burst(Number(winner.el.style.getPropertyValue('--h')), food.emoji);
    setTimeout(() => showResult(food), 900);
  }

  function showResult(food) {
    if (state !== 'landed') return;
    rEmoji.textContent = food.emoji;
    rName.textContent = food.name;
    result.classList.remove('show');
    void result.offsetWidth; // reinicia as animações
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

      // arremesso + quiques
      let h = 0;
      if (p < 0.4) h = Math.sin(Math.PI * p / 0.4);
      else if (p < 0.58) h = 0.16 * Math.sin(Math.PI * (p - 0.4) / 0.18);
      else if (p < 0.68) h = 0.05 * Math.sin(Math.PI * (p - 0.58) / 0.10);
      lift = h;
      y = -h * 120 * k;
      z = h * 160;
      scaleTarget = 1 + 0.06 * h;
      if (p >= 1) land();
    } else {
      y = Math.sin(now / 1100) * 4 * k;
    }

    render(y, z, lift);
    if (parts.length) drawParts(dt); else if (!parts.length && canvas.dataset.dirty) { ctx.clearRect(0, 0, innerWidth, innerHeight); delete canvas.dataset.dirty; }
    if (parts.length) canvas.dataset.dirty = '1';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { last = t; frame(t); });

  // ---------- entradas ----------
  // clique = sorteia; clicar e arrastar = gira o dado com o dedo/mouse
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
    // suaviza a velocidade para dar inércia ao soltar
    vy += (dx * sens / dt - vy) * 0.4; vx += (-dy * sens / dt - vx) * 0.4;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    stage.classList.remove('dragging');
    if (!d.moved) { if (e.type === 'pointerup') startRoll(); return; }
    if (performance.now() - d.t > 90) vx = vy = 0; // parou antes de soltar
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
  result.addEventListener('click', (e) => { if (e.target === result || e.target.closest('.card') && e.target !== again) closeResult(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalOpen) closeResult(false); });

  // ---------- lista de opções ----------
  const menuBtn = $('menuBtn'), optList = $('optList'), optItems = $('optItems');
  const seen = new Set();
  foods.forEach((f) => {
    if (seen.has(f.name)) return; seen.add(f.name);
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
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleList(false); });
})();
