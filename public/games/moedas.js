// Pega-Moeda — junte moedas, dê dash nos outros pra roubar
Festa.register({
  id: 'moedas', name: 'Pega-Moeda', emoji: '🪙', cat: 'acao', min: 2, max: 4, time: '1 min',
  desc: 'Corra pela arena pegando moedas. Dê um DASH em alguém e a pessoa derruba moedas. Quem tiver mais no fim vence.',
  howTo: [
    'Mexa sua bolha com o <b>joystick</b> e passe por cima das moedas 🪙.',
    'A moeda <b>gigante ⭐</b> vale 5!',
    'Use o <b>💨 DASH</b> para trombar nos outros: quem leva a trombada derruba 3 moedas.',
    'Em 60 segundos, quem juntar mais vence.',
  ],
  controls: 'joystick (arraste o dedo) e botão de dash.',
  options: [{ key: 't', label: 'Duração', choices: [{ v: 45, label: '45s' }, { v: 60, label: '60s' }, { v: 90, label: '90s' }], def: 60, battle: 50 }],

  create(ctx) {
    const B = Festa.Balls;
    B.loadImgs(ctx);
    const pids = ctx.players.map((p) => p.pid);
    const coins = Object.fromEntries(pids.map((p) => [p, 0]));
    const root = ctx.root;
    root.innerHTML = `<canvas id="mc" width="1280" height="720" style="position:absolute;inset:0"></canvas><div class="hud"><div class="title">🪙 Pega-Moeda</div><div id="mChips" style="display:flex;gap:10px"></div><div id="mT" class="timer"></div></div>`;
    const g = root.querySelector('#mc').getContext('2d');
    const X0 = 60, Y0 = 90, X1 = 1220, Y1 = 690, R = 30;
    let balls = [], items = [], state = 'ready', left = ctx.opts.t, t = 0, spawnT = 0;
    const chips = () => (root.querySelector('#mChips').innerHTML = ctx.chips({ value: (p) => coins[p] }));
    balls = pids.map((pid, i) => ({ pid, x: [200, 1080, 200, 1080][i], y: [200, 580, 580, 200][i], vx: 0, vy: 0, ix: 0, iy: 0, fx: 1, fy: 0, cd: 0, dashing: 0, inv: 0 }));
    function spawn(big, x, y, vx = 0, vy = 0) {
      items.push({ x: x != null ? x : Festa.rand(X0 + 40, X1 - 40), y: y != null ? y : Festa.rand(Y0 + 40, Y1 - 40), vx, vy, big, born: t, v: big ? 5 : 1 });
    }
    for (let i = 0; i < 10; i++) spawn(false);
    function frame(dt) {
      t += dt;
      if (state === 'play') {
        spawnT += dt;
        if (spawnT > 0.7 && items.length < 16) { spawnT = 0; spawn(Math.random() < 0.08); }
        for (const b of balls) {
          B.control(b, dt, 1100, 0.955);
          if (b.inv > 0) b.inv -= dt;
          if (b.x < X0 + R) { b.x = X0 + R; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > X1 - R) { b.x = X1 - R; b.vx = -Math.abs(b.vx) * 0.6; }
          if (b.y < Y0 + R) { b.y = Y0 + R; b.vy = Math.abs(b.vy) * 0.6; } if (b.y > Y1 - R) { b.y = Y1 - R; b.vy = -Math.abs(b.vy) * 0.6; }
        }
        B.collide(balls, R, 0.8, (a, b, sp) => {
          if (sp > 80) ctx.sfx('hit');
          for (const [atk, vic] of [[a, b], [b, a]]) {
            if (atk.dashing > 0 && vic.dashing <= 0 && vic.inv <= 0 && coins[vic.pid] > 0) {
              const n = Math.min(3, coins[vic.pid]); coins[vic.pid] -= n; vic.inv = 1;
              for (let k = 0; k < n; k++) { const ang = Festa.rand(0, Math.PI * 2); spawn(false, vic.x, vic.y, Math.cos(ang) * 260, Math.sin(ang) * 260); items[items.length - 1].born = t + 0.4; }
              ctx.floaty(vic.x - 20, vic.y - 60, `-${n}`, '#ff6b7a'); ctx.fx(vic.pid, 'vibrate', { ms: 200 }); ctx.shake();
              chips();
            }
          }
        });
        for (const it of items) { it.x += it.vx * dt; it.y += it.vy * dt; it.vx *= 0.94; it.vy *= 0.94; it.x = Festa.clamp(it.x, X0 + 20, X1 - 20); it.y = Festa.clamp(it.y, Y0 + 20, Y1 - 20); }
        items = items.filter((it) => {
          if (t < it.born) return true;
          for (const b of balls) if (Math.hypot(b.x - it.x, b.y - it.y) < R + (it.big ? 26 : 14)) {
            coins[b.pid] += it.v; ctx.sfx('coin'); if (it.big) { ctx.floaty(it.x, it.y - 30, '+5 ⭐', '#ffc93d'); ctx.fx(b.pid, 'vibrate', { ms: 100 }); }
            chips(); return false;
          }
          return true;
        });
      }
      g.fillStyle = '#17361f'; g.fillRect(0, 0, 1280, 720);
      g.fillStyle = '#2a6b3a'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
      for (let x = X0; x < X1; x += 58) { g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, Y1); g.stroke(); }
      for (let y = Y0; y < Y1; y += 58) { g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); }
      g.strokeStyle = '#7b4a1e'; g.lineWidth = 14; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (const it of items) {
        const r = it.big ? 24 : 13, bob = Math.sin(t * 5 + it.x) * 3;
        g.fillStyle = it.big ? '#fff3a8' : '#ffc93d'; g.beginPath(); g.arc(it.x, it.y + bob, r, 0, 7); g.fill();
        g.strokeStyle = '#c98a00'; g.lineWidth = 3; g.stroke();
        if (it.big) { g.fillStyle = '#c98a00'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', it.x, it.y + bob + 1); }
      }
      for (const b of balls) B.draw(g, ctx, b, R, b.inv > 0 ? 0.5 + 0.5 * Math.sin(t * 30) : 1);
    }
    return {
      start() {
        chips(); root.querySelector('#mT').textContent = left;
        pids.forEach((p) => ctx.send(p, 'joystick', { title: 'Pegue as moedas!', color: ctx.col(p), buttons: [{ v: 'dash', label: '💨 DASH', cls: 'bad' }] }, false));
        ctx.loop(frame); state = 'play';
        ctx.every(1000, () => {
          if (state !== 'play') return;
          left--; const el = root.querySelector('#mT'); el.textContent = left;
          if (left <= 10) { el.classList.add('low'); ctx.sfx('tick'); }
          if (left <= 0) {
            state = 'end'; ctx.banner('⏱️ Acabou!'); ctx.sfx('win');
            pids.forEach((p) => ctx.wait(p, 'Acabou!', `Você juntou ${coins[p]} moedas`, '🪙'));
            ctx.after(1800, () => ctx.end(coins, { labels: Object.fromEntries(pids.map((p) => [p, `${coins[p]} 🪙`])) }));
          }
        });
      },
      input(pid, d) {
        const b = balls.find((x) => x.pid === pid); if (!b) return;
        if (d.x != null) { b.ix = Festa.clamp(d.x, -1, 1); b.iy = Festa.clamp(d.y, -1, 1); }
        if (d.b === 'dash' && state === 'play' && B.dash(b, 560)) ctx.sfx('whoosh');
      },
      connection(pid, on) { const b = balls.find((x) => x.pid === pid); if (b && !on) b.ix = b.iy = 0; },
    };
  },
});
