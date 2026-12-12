// Golfe Turbo — minigolfe com poderes
(function () {
  const X0 = 60, Y0 = 90, X1 = 1220, Y1 = 690, BR = 10, HR = 17;
  const HOLES = [
    { name: 'Aquecimento', par: 2, tee: [180, 390], hole: [1100, 390], walls: [[560, 290, 80, 200]], sand: [[880, 330, 90, 120]] },
    { name: 'Curva do L', par: 3, tee: [160, 600], hole: [1090, 190], walls: [[60, 90, 760, 360]], sand: [[860, 500, 160, 90]] },
    { name: 'Lago Traiçoeiro', par: 3, tee: [150, 390], hole: [1120, 390], walls: [], water: [[460, 190, 360, 400]], sand: [[960, 300, 110, 180]], bump: [[640, 140, 26], [640, 640, 26]] },
    { name: 'Fliperama', par: 3, tee: [640, 640], hole: [640, 160], walls: [[60, 90, 200, 600], [1020, 90, 200, 600]], bump: [[460, 300, 30], [640, 300, 30], [820, 300, 30], [550, 440, 30], [730, 440, 30], [640, 560, 22]] },
    { name: 'Moinho', par: 3, tee: [150, 390], hole: [1100, 390], walls: [[620, 90, 40, 240], [620, 450, 40, 240]], spin: { c: [640, 390], len: 150, speed: 1.6 }, sand: [[880, 200, 120, 90], [880, 490, 120, 90]] },
    { name: 'Zigue-Zague', par: 4, tee: [160, 620], hole: [1110, 620], walls: [[330, 90, 40, 450], [650, 240, 40, 450], [970, 90, 40, 450]], water: [[400, 600, 220, 90]] },
  ];
  const POWERS = [
    { id: 'turbo', e: '💥', n: 'Turbo', d: 'Tacada 70% mais forte' },
    { id: 'ghost', e: '👻', n: 'Fantasma', d: 'Atravessa paredes' },
    { id: 'magnet', e: '🧲', n: 'Ímã', d: 'O buraco puxa a bola' },
    { id: 'vision', e: '🔮', n: 'Previsão', d: 'Mostra o caminho na TV' },
  ];

  function inRect(x, y, r) { return x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]; }
  function makeSim(H) {
    // um passo de física da bola
    return function step(b, dt, fl, time) {
      const sand = (H.sand || []).some((r) => inRect(b.x, b.y, r));
      const k = sand ? 3.6 : 1.05;
      const f = Math.exp(-k * dt);
      b.vx *= f; b.vy *= f;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp < 40) { const d = Math.max(0, sp - 70 * dt) / (sp || 1); b.vx *= d; b.vy *= d; }
      if (fl.magnet) {
        const dx = H.hole[0] - b.x, dy = H.hole[1] - b.y, d = Math.hypot(dx, dy);
        if (d < 170 && d > 1) { b.vx += (dx / d) * 700 * dt; b.vy += (dy / d) * 700 * dt; }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      // bordas sempre
      if (b.x < X0 + BR) { b.x = X0 + BR; b.vx = Math.abs(b.vx) * 0.75; b.hit = 1; }
      if (b.x > X1 - BR) { b.x = X1 - BR; b.vx = -Math.abs(b.vx) * 0.75; b.hit = 1; }
      if (b.y < Y0 + BR) { b.y = Y0 + BR; b.vy = Math.abs(b.vy) * 0.75; b.hit = 1; }
      if (b.y > Y1 - BR) { b.y = Y1 - BR; b.vy = -Math.abs(b.vy) * 0.75; b.hit = 1; }
      if (!fl.ghost) {
        for (const r of H.walls) {
          const cx = Festa.clamp(b.x, r[0], r[0] + r[2]), cy = Festa.clamp(b.y, r[1], r[1] + r[3]);
          let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
          if (d < BR) {
            if (d === 0) { // dentro: empurra pro lado mais perto
              const opts = [[b.x - r[0], -1, 0], [r[0] + r[2] - b.x, 1, 0], [b.y - r[1], 0, -1], [r[1] + r[3] - b.y, 0, 1]].sort((a, c) => a[0] - c[0])[0];
              dx = opts[1]; dy = opts[2]; d = 1; b.x += dx * (opts[0] + BR); b.y += dy * (opts[0] + BR);
            } else { b.x += (dx / d) * (BR - d); b.y += (dy / d) * (BR - d); }
            const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
            if (vn < 0) { b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; b.hit = 1; }
          }
        }
        for (const c of H.bump || []) {
          const dx = b.x - c[0], dy = b.y - c[1], d = Math.hypot(dx, dy);
          if (d < c[2] + BR && d > 0) {
            const nx = dx / d, ny = dy / d; b.x = c[0] + nx * (c[2] + BR); b.y = c[1] + ny * (c[2] + BR);
            const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2.25 * vn * nx; b.vy -= 2.25 * vn * ny; b.bump = 1; }
          }
        }
        if (H.spin) {
          const a = time * H.spin.speed, s = H.spin;
          for (const ang of [a, a + Math.PI / 2]) {
            const ux = Math.cos(ang), uy = Math.sin(ang);
            const px = b.x - s.c[0], py = b.y - s.c[1];
            const t = Festa.clamp(px * ux + py * uy, -s.len, s.len);
            const qx = s.c[0] + ux * t, qy = s.c[1] + uy * t;
            const dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
            if (d < BR + 7 && d > 0) {
              const nx = dx / d, ny = dy / d; b.x = qx + nx * (BR + 7); b.y = qy + ny * (BR + 7);
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 30) { b.vx -= (1.6 * vn - 60) * nx; b.vy -= (1.6 * vn - 60) * ny; b.hit = 1; }
            }
          }
        }
      }
      for (const r of H.water || []) if (inRect(b.x, b.y, r)) b.water = 1;
      const dh = Math.hypot(b.x - H.hole[0], b.y - H.hole[1]), spd = Math.hypot(b.vx, b.vy);
      if (dh < HR) {
        if (spd < 620 || fl.magnet) b.sunk = 1;
        else { b.vx += (b.y - H.hole[1]) * 4; b.vy -= (b.x - H.hole[0]) * 4; }
      }
    };
  }

  Festa.register({
    id: 'golfe', name: 'Golfe Turbo', emoji: '⛳', cat: 'esporte', min: 2, max: 4, time: '~6 min',
    desc: 'Minigolfe com moinho, lago e fliperama. Use poderes como Turbo, Fantasma, Ímã e Previsão. Menos tacadas vence.',
    howTo: [
      'Na sua vez, <b>arraste o dedo</b> no quadrado do celular: a direção e o tamanho da seta são a mira e a força. A seta aparece na TV também.',
      'Gostou da mira? Aperte <b>⛳ TACAR</b>.',
      'Você tem <b>3 poderes</b> pra usar quando quiser: 💥 Turbo, 👻 Fantasma, 🧲 Ímã e 🔮 Previsão.',
      'Cuidado com a água 💦 (+1 tacada) e a areia (freia a bola). <b>Menos tacadas no total vence.</b>',
    ],
    controls: 'um quadrado pra mirar arrastando o dedo, botões de poder e o botão TACAR.',
    options: [{ key: 'holes', label: 'Buracos', choices: [{ v: 3, label: '3' }, { v: 6, label: '6' }], def: 6, battle: 3 }],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const holes = ctx.opts.holes >= 6 ? HOLES.slice() : [HOLES[0], Festa.pick([HOLES[2], HOLES[3]]), HOLES[4]];
      const total = Object.fromEntries(pids.map((p) => [p, 0]));
      const charges = Object.fromEntries(pids.map((p) => [p, 3]));
      const root = ctx.root;
      root.innerHTML = `<canvas id="gc" width="1280" height="720" style="position:absolute;inset:0"></canvas><div class="hud" style="padding-top:22px"><div class="title" id="gT"></div><div id="gChips" style="display:flex;gap:10px"></div></div>`;
      const g = root.querySelector('#gc').getContext('2d');
      let hi = -1, H = null, step = null, balls = {}, strokes = {}, done = {}, turn = null, aim = null, flying = false, fl = {}, time = 0, lastPos = null, waitT = null;

      function chips() {
        root.querySelector('#gChips').innerHTML = ctx.chips({ turn, value: (p) => `${total[p] + (strokes[p] || 0)} ${'⚡'.repeat(charges[p])}` });
      }
      function nextHole() {
        hi++;
        if (hi >= holes.length) return ctx.end(Object.fromEntries(pids.map((p) => [p, -total[p]])), { labels: Object.fromEntries(pids.map((p) => [p, `${total[p]} tacadas`])) });
        H = holes[hi]; step = makeSim(H);
        balls = {}; strokes = {}; done = {};
        pids.forEach((p, i) => (balls[p] = { x: H.tee[0] + (i - (pids.length - 1) / 2) * 4, y: H.tee[1], vx: 0, vy: 0 }));
        root.querySelector('#gT').textContent = `⛳ Buraco ${hi + 1}/${holes.length} · ${H.name} · par ${H.par}`;
        ctx.banner(`Buraco ${hi + 1}: ${H.name} <small>par ${H.par}</small>`, '#fff', 1800);
        ctx.after(1500, nextTurn);
      }
      function nextTurn() {
        const left = pids.filter((p) => !done[p]);
        if (!left.length) {
          for (const p of pids) total[p] += strokes[p] || 0;
          chips();
          ctx.after(1600, nextHole);
          return;
        }
        left.sort((a, b) => (strokes[a] || 0) - (strokes[b] || 0) || pids.indexOf(a) - pids.indexOf(b));
        turn = left[0]; aim = null; fl = {};
        chips();
        sendAim();
        pids.filter((p) => p !== turn).forEach((p) => ctx.wait(p, `Vez de ${ctx.p(turn).name}`, done[p] ? 'Você já terminou esse buraco ✅' : 'Fica de olho na tacada!', '⛳'));
        ctx.sfx('ready');
        if (!ctx.connected(turn)) waitT = ctx.after(4000, () => autoShot());
      }
      function sendAim() { ctx.send(turn, 'aim', { strokes: (strokes[turn] || 0), hole: hi + 1, charges: charges[turn], powers: POWERS, sel: Object.keys(fl).filter((k) => fl[k]) }); }
      function autoShot() { if (flying || !turn) return; const b = balls[turn]; const a = Math.atan2(H.hole[1] - b.y, H.hole[0] - b.x); shoot(Math.cos(a), Math.sin(a), 0.5); }
      function shoot(dx, dy, pw) {
        if (flying || !turn) return;
        ctx.clear(waitT);
        const b = balls[turn];
        const max = fl.turbo ? 2500 : 1450;
        const l = Math.hypot(dx, dy) || 1;
        b.vx = (dx / l) * pw * max; b.vy = (dy / l) * pw * max;
        lastPos = { x: b.x, y: b.y };
        strokes[turn] = (strokes[turn] || 0) + 1;
        flying = true; aim = null;
        ctx.sfx('putt');
        ctx.wait(turn, 'Lá vai!', 'Olha a bola na TV 👀', '⛳');
        chips();
      }
      function settle() {
        flying = false;
        const b = balls[turn];
        if (b.sunk) {
          done[turn] = true; b.vx = b.vy = 0;
          const s = strokes[turn], d = s - H.par;
          const name = s === 1 ? 'HOLE IN ONE!! 🤯' : d <= -2 ? 'Eagle! 🦅' : d === -1 ? 'Birdie! 🐦' : d === 0 ? 'Par 👍' : d === 1 ? 'Bogey' : `+${d}`;
          ctx.banner(`${Festa.esc(ctx.p(turn).name)}: ${name}`, ctx.col(turn), 1800);
          ctx.sfx('cup'); if (d < 0) { ctx.confetti(H.hole[0], H.hole[1], 90); ctx.sfx('win'); }
          ctx.fx(turn, 'vibrate', { ms: 200 });
        } else if (strokes[turn] >= (ctx.battle ? 6 : 8)) {
          done[turn] = true; strokes[turn] += 1;
          ctx.toast(`${ctx.p(turn).name} atingiu o limite de tacadas`);
        }
        ctx.after(700, nextTurn);
      }
      function sim(b, flags) {
        const pts = []; const c = { x: b.x, y: b.y, vx: b.vx, vy: b.vy };
        let t2 = time;
        for (let i = 0; i < 400; i++) { for (let s = 0; s < 4; s++) step(c, 1 / 240, flags, t2 += 1 / 240); if (i % 3 === 0) pts.push([c.x, c.y]); if (c.water || c.sunk || Math.hypot(c.vx, c.vy) < 6) break; }
        return pts;
      }
      function frame(dt) {
        time += dt;
        if (flying) {
          const b = balls[turn];
          for (let s = 0; s < 4; s++) {
            b.hit = b.bump = 0; step(b, dt / 4, fl, time);
            if (b.hit && Math.hypot(b.vx, b.vy) > 200) ctx.sfx('click');
            if (b.bump) ctx.sfx('hit');
            if (b.water) { b.water = 0; ctx.sfx('splash'); ctx.floaty(b.x - 30, b.y - 30, '💦 +1', '#7ec8ff'); strokes[turn]++; b.x = lastPos.x; b.y = lastPos.y; b.vx = b.vy = 0; break; }
            if (b.sunk) break;
          }
          if (b.sunk || Math.hypot(b.vx, b.vy) < 6) { b.vx = b.vy = 0; settle(); }
        }
        draw();
      }
      function draw() {
        g.fillStyle = '#0d2614'; g.fillRect(0, 0, 1280, 720);
        for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3f9a4c' : '#46a653'; g.fillRect(X0 + i * ((X1 - X0) / 12), Y0, (X1 - X0) / 12 + 1, Y1 - Y0); }
        if (!H) return;
        for (const r of H.sand || []) { g.fillStyle = '#e8d29a'; roundRect(r[0], r[1], r[2], r[3], 30); g.fill(); }
        for (const r of H.water || []) { g.fillStyle = '#2b7fd6'; roundRect(r[0], r[1], r[2], r[3], 26); g.fill(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); const yy = r[1] + 30 + k * (r[3] / 4); for (let x = r[0] + 20; x < r[0] + r[2] - 20; x += 10) g.lineTo(x, yy + Math.sin(x * 0.05 + time * 3) * 4); g.stroke(); } }
        for (const r of H.walls) { g.fillStyle = '#7b4a1e'; g.fillRect(r[0], r[1], r[2], r[3]); g.fillStyle = '#9a6130'; g.fillRect(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8); }
        g.strokeStyle = '#6b3d15'; g.lineWidth = 12; g.strokeRect(X0 - 6, Y0 - 6, X1 - X0 + 12, Y1 - Y0 + 12);
        for (const c of H.bump || []) { g.fillStyle = '#ff4d5e'; g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); g.fillStyle = '#ffd0d5'; g.beginPath(); g.arc(c[0], c[1], c[2] * 0.5, 0, 7); g.fill(); }
        if (H.spin) {
          const a = time * H.spin.speed, s = H.spin;
          g.strokeStyle = '#e9e2d0'; g.lineWidth = 14; g.lineCap = 'round';
          for (const ang of [a, a + Math.PI / 2]) { g.beginPath(); g.moveTo(s.c[0] - Math.cos(ang) * s.len, s.c[1] - Math.sin(ang) * s.len); g.lineTo(s.c[0] + Math.cos(ang) * s.len, s.c[1] + Math.sin(ang) * s.len); g.stroke(); }
          g.fillStyle = '#c0392b'; g.beginPath(); g.arc(s.c[0], s.c[1], 16, 0, 7); g.fill();
        }
        // buraco e bandeira
        g.fillStyle = '#0b0b0b'; g.beginPath(); g.arc(H.hole[0], H.hole[1], HR, 0, 7); g.fill();
        if (fl.magnet && turn) { g.strokeStyle = 'rgba(166,107,255,.6)'; g.lineWidth = 3; g.setLineDash([8, 8]); g.beginPath(); g.arc(H.hole[0], H.hole[1], 170, 0, 7); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = '#ddd'; g.lineWidth = 4; g.beginPath(); g.moveTo(H.hole[0], H.hole[1]); g.lineTo(H.hole[0], H.hole[1] - 70); g.stroke();
        g.fillStyle = '#ff4d5e'; g.beginPath(); g.moveTo(H.hole[0], H.hole[1] - 70); g.lineTo(H.hole[0] + 40, H.hole[1] - 58 + Math.sin(time * 4) * 4); g.lineTo(H.hole[0], H.hole[1] - 46); g.fill();
        g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(H.tee[0], H.tee[1], 6, 0, 7); g.fill();
        // mira
        if (aim && turn && !flying) {
          const b = balls[turn];
          if (fl.vision) {
            const max = fl.turbo ? 2500 : 1450, l = Math.hypot(aim.x, aim.y) || 1;
            const pts = sim({ x: b.x, y: b.y, vx: (aim.x / l) * aim.p * max, vy: (aim.y / l) * aim.p * max }, fl);
            g.fillStyle = 'rgba(255,255,255,.85)';
            pts.forEach((p, i) => { if (i % 2 === 0) { g.beginPath(); g.arc(p[0], p[1], 3.5, 0, 7); g.fill(); } });
          }
          const l = Math.hypot(aim.x, aim.y) || 1, len = 40 + aim.p * 220;
          const ex = b.x + (aim.x / l) * len, ey = b.y + (aim.y / l) * len;
          g.strokeStyle = ctx.col(turn); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(ex, ey); g.stroke();
          const ang = Math.atan2(ey - b.y, ex - b.x);
          g.fillStyle = ctx.col(turn); g.beginPath(); g.moveTo(ex + Math.cos(ang) * 16, ey + Math.sin(ang) * 16); g.lineTo(ex + Math.cos(ang + 2.4) * 16, ey + Math.sin(ang + 2.4) * 16); g.lineTo(ex + Math.cos(ang - 2.4) * 16, ey + Math.sin(ang - 2.4) * 16); g.fill();
        }
        // bolas
        for (const p of pids) {
          if (done[p] && balls[p].sunk) continue;
          const b = balls[p];
          if (turn === p && !flying) { g.strokeStyle = 'rgba(255,255,255,' + (0.4 + 0.4 * Math.sin(time * 6)) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, BR + 9, 0, 7); g.stroke(); }
          g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(b.x + 3, b.y + 4, BR, 0, 7); g.fill();
          g.fillStyle = fl.ghost && p === turn ? 'rgba(255,255,255,.55)' : '#fff'; g.beginPath(); g.arc(b.x, b.y, BR, 0, 7); g.fill();
          g.strokeStyle = ctx.col(p); g.lineWidth = 4; g.stroke();
          if (p === turn) { g.fillStyle = '#fff'; g.font = '600 18px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(ctx.p(p).name, b.x, b.y - 22); }
        }
      }
      function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

      return {
        start() { ctx.loop(frame); nextHole(); },
        input(pid, d) {
          if (pid !== turn || flying) return;
          if (d.power) {
            const id = d.power;
            if (fl[id]) { fl[id] = false; charges[pid]++; }
            else if (charges[pid] > 0 && POWERS.some((x) => x.id === id)) { fl[id] = true; charges[pid]--; ctx.sfx('build'); ctx.toast(`${ctx.p(pid).name} ativou ${POWERS.find((x) => x.id === id).e} ${POWERS.find((x) => x.id === id).n}`); }
            chips(); sendAim(); return;
          }
          if (d.ax != null) aim = { x: d.ax, y: d.ay, p: Festa.clamp(d.p, 0, 1) };
          if (d.shoot && aim && aim.p > 0.04) shoot(aim.x, aim.y, aim.p);
        },
        connection(pid, on) { if (!on && pid === turn && !flying) waitT = ctx.after(4000, autoShot); },
      };
    },

    phone: {
      aim(root, d, api) {
        root.innerHTML = `<div class="scr-title" style="margin:0">⛳ Sua vez! <span class="mut" style="font-size:16px">Buraco ${d.hole} · ${d.strokes} tacada(s)</span></div>
          <div class="mut center" style="font-size:15px;margin:4px 0 8px">Arraste o dedo: direção = mira, distância = força</div>
          <canvas id="pad" style="width:100%;aspect-ratio:1;background:radial-gradient(circle,#2f8a3c,#1d5a27);border-radius:24px;touch-action:none;display:block"></canvas>
          <div id="pw" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px"></div>
          <button class="btn big good" id="shoot" disabled>⛳ TACAR</button>`;
        const cv = root.querySelector('#pad'); const r0 = cv.getBoundingClientRect();
        cv.width = cv.height = r0.width * 2;
        const g = cv.getContext('2d'); const W = cv.width, C = W / 2;
        const key = d.hole + '-' + d.strokes;
        const mem = (Festa._golfAim = Festa._golfAim && Festa._golfAim.key === key ? Festa._golfAim : { key, ax: 0, ay: 0, p: 0 });
        let ax = mem.ax, ay = mem.ay, p = mem.p, last = 0;
        const draw = () => {
          g.clearRect(0, 0, W, W);
          g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; [0.25, 0.5, 0.75, 1].forEach((k) => { g.beginPath(); g.arc(C, C, k * C * 0.9, 0, 7); g.stroke(); });
          g.fillStyle = '#fff'; g.beginPath(); g.arc(C, C, 18, 0, 7); g.fill();
          if (p > 0) {
            const l = Math.hypot(ax, ay) || 1, len = p * C * 0.9;
            const ex = C + (ax / l) * len, ey = C + (ay / l) * len;
            const col = p > 0.75 ? '#ff4d5e' : p > 0.4 ? '#ffc93d' : '#2fd27a';
            g.strokeStyle = col; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(C, C); g.lineTo(ex, ey); g.stroke();
            g.fillStyle = '#fff'; g.font = '700 44px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(p * 100) + '%', C, W - 30);
          }
        };
        draw();
        setTimeout(() => { const sb = root.querySelector('#shoot'); if (sb) sb.disabled = p < 0.04; }, 0);
        const setP = (cx, cy) => {
          const r = cv.getBoundingClientRect();
          const x = ((cx - r.left) / r.width) * W - C, y = ((cy - r.top) / r.height) * W - C;
          const d2 = Math.hypot(x, y);
          if (d2 < 10) return;
          ax = x / d2; ay = y / d2; p = Math.min(1, d2 / (C * 0.9));
          mem.ax = ax; mem.ay = ay; mem.p = p;
          draw();
          root.querySelector('#shoot').disabled = p < 0.04;
          const now = performance.now(); if (now - last > 60) { last = now; api.send({ ax: +ax.toFixed(3), ay: +ay.toFixed(3), p: +p.toFixed(3) }); }
        };
        cv.addEventListener('touchstart', (e) => { e.preventDefault(); setP(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
        cv.addEventListener('touchmove', (e) => { e.preventDefault(); setP(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
        cv.addEventListener('touchend', () => api.send({ ax: +ax.toFixed(3), ay: +ay.toFixed(3), p: +p.toFixed(3) }));
        let md = false;
        cv.addEventListener('mousedown', (e) => { md = true; setP(e.clientX, e.clientY); });
        cv.addEventListener('mousemove', (e) => md && setP(e.clientX, e.clientY));
        cv.addEventListener('mouseup', () => { md = false; api.send({ ax: +ax.toFixed(3), ay: +ay.toFixed(3), p: +p.toFixed(3) }); });
        const pw = root.querySelector('#pw');
        for (const x of d.powers) {
          const on = d.sel.includes(x.id);
          const b = Festa.el(`<button class="choice" style="min-height:64px;padding:6px;font-size:13px;${on ? 'background:#a66bff;outline:3px solid #fff' : ''}" ${!on && d.charges <= 0 ? 'disabled' : ''}><span style="font-size:26px">${x.e}</span>${x.n}</button>`);
          b.onclick = () => { api.send({ ax: +ax.toFixed(3), ay: +ay.toFixed(3), p: +p.toFixed(3) }); api.send({ power: x.id }); api.vibrate(20); };
          pw.appendChild(b);
        }
        pw.insertAdjacentHTML('afterend', `<div class="mut center" style="font-size:14px;margin-top:6px">Poderes restantes: ${'⚡'.repeat(d.charges) || 'nenhum'}</div>`);
        root.querySelector('#shoot').onclick = () => { api.send({ ax, ay, p }); api.send({ shoot: 1 }); api.vibrate(60); };
      },
    },
  });
})();
