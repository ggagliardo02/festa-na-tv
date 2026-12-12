// Sumô Bolha + utilitário de bolinhas compartilhado com Pega-Moeda
(function () {
  const Balls = (Festa.Balls = {
    imgs: {},
    loadImgs(ctx) { for (const p of ctx.players) if (p.photo && !Balls.imgs[p.pid + p.photo.length]) { const i = new Image(); i.src = p.photo; Balls.imgs[p.pid + p.photo.length] = i; } },
    draw(g, ctx, b, r, alpha = 1) {
      const p = ctx.p(b.pid); if (!p) return;
      g.save(); g.globalAlpha = alpha;
      g.translate(b.x, b.y); g.scale(b.s || 1, b.s || 1);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(4, r * 0.85, r * 0.9, r * 0.35, 0, 0, 7); g.fill();
      const mon = ctx.mon && ctx.mon(b.pid);
      if (mon && Festa.drawMon) {
        g.fillStyle = ctx.col(b.pid); g.globalAlpha = alpha * 0.85; g.beginPath(); g.ellipse(0, r * 0.55, r * 1.05, r * 0.45, 0, 0, 7); g.fill(); g.globalAlpha = alpha;
        if (b.dashing > 0) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, r * 0.55, r * 1.2, r * 0.55, 0, 0, 7); g.stroke(); }
        Festa.drawMon(g, mon, 0, r * 0.6, r * 2.7, performance.now() / 1000, { face: b.face || 1, seed: b.x * 0.01, alpha });
        g.restore();
        g.save(); g.globalAlpha = alpha; g.fillStyle = '#fff'; g.font = '600 20px Fredoka, sans-serif'; g.textAlign = 'center';
        g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; g.strokeText(p.name, b.x, b.y - r * 2.2); g.fillText(p.name, b.x, b.y - r * 2.2); g.restore();
        return;
      }
      g.fillStyle = ctx.col(b.pid); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      const img = p.photo && Balls.imgs[b.pid + p.photo.length];
      if (img && img.complete) { g.save(); g.beginPath(); g.arc(0, 0, r - 5, 0, 7); g.clip(); g.drawImage(img, -r + 5, -r + 5, (r - 5) * 2, (r - 5) * 2); g.restore(); }
      else { g.fillStyle = '#fff'; g.font = `700 ${r}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((p.name || '?')[0].toUpperCase(), 0, 2); }
      g.strokeStyle = b.dashing > 0 ? '#fff' : 'rgba(255,255,255,.5)'; g.lineWidth = b.dashing > 0 ? 6 : 3; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
      g.restore();
      g.save(); g.globalAlpha = alpha; g.fillStyle = '#fff'; g.font = '600 20px Fredoka, sans-serif'; g.textAlign = 'center';
      g.fillText(p.name, b.x, b.y - r - 12); g.restore();
    },
    collide(balls, r, restitution, onHit) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j]; if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = r * 2;
        if (d > 0 && d < min) {
          const nx = dx / d, ny = dy / d, ov = (min - d) / 2;
          a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const ma = a.dashing > 0 ? 1.8 : 1, mb = b.dashing > 0 ? 1.8 : 1;
            const jj = (-(1 + restitution) * rv) / (1 / ma + 1 / mb);
            a.vx -= (jj / ma) * nx; a.vy -= (jj / ma) * ny; b.vx += (jj / mb) * nx; b.vy += (jj / mb) * ny;
            onHit && onHit(a, b, -rv);
          }
        }
      }
    },
    control(b, dt, acc, damp) {
      b.vx += b.ix * acc * dt; b.vy += b.iy * acc * dt;
      const k = Math.pow(damp, dt * 60); b.vx *= k; b.vy *= k;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.dashing > 0) b.dashing -= dt;
      if (b.cd > 0) b.cd -= dt;
      if (b.ix || b.iy) { b.fx = b.ix; b.fy = b.iy; }
      if (Math.abs(b.vx) > 20) b.face = b.vx < 0 ? -1 : 1;
    },
    dash(b, power) {
      if (b.cd > 0 || b.out) return false;
      const l = Math.hypot(b.fx, b.fy) || 1;
      b.vx += (b.fx / l) * power; b.vy += (b.fy / l) * power;
      b.dashing = 0.35; b.cd = 1.4;
      return true;
    },
  });

  Festa.register({
    id: 'sumo', name: 'Sumô Bolha', emoji: '🫧', cat: 'acao', min: 2, max: 4, time: '~2 min',
    desc: 'Empurre os outros pra fora da plataforma usando o joystick e o dash. A arena vai encolhendo!',
    howTo: [
      'Use o <b>joystick</b> do celular para mexer sua bolha.',
      'O botão <b>💨 DASH</b> dá um tranco forte. Use pra empurrar os outros!',
      'Caiu da plataforma, saiu da rodada. A plataforma <b>encolhe</b> com o tempo.',
      'O último em cima ganha a rodada. Quem ganhar mais rodadas vence.',
    ],
    controls: 'joystick à esquerda (arraste o dedo) e botão de dash.',
    options: [{ key: 'rounds', label: 'Rodadas', choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }], def: 3, battle: 3 }],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const score = Object.fromEntries(pids.map((p) => [p, 0]));
      const wins = Object.fromEntries(pids.map((p) => [p, 0]));
      Balls.loadImgs(ctx);
      const root = ctx.root;
      root.innerHTML = `<canvas id="sc" width="1280" height="720" style="position:absolute;inset:0"></canvas><div class="hud"><div class="title" id="sT">🫧 Sumô Bolha</div><div id="sChips" style="display:flex;gap:10px"></div></div>`;
      const g = root.querySelector('#sc').getContext('2d');
      const CX = 640, CY = 400, R = 34;
      let balls = [], arena = 300, round = 0, state = 'idle', outOrder = [], t = 0;
      const chips = () => (root.querySelector('#sChips').innerHTML = ctx.chips({ value: (p) => '🏆'.repeat(wins[p]) || '0' }));

      function newRound() {
        round++;
        if (round > ctx.opts.rounds) return ctx.end(score, { labels: Object.fromEntries(pids.map((p) => [p, `${wins[p]} rodada(s) · ${score[p]} pts`])) });
        root.querySelector('#sT').textContent = `🫧 Sumô Bolha · Rodada ${round}/${ctx.opts.rounds}`;
        arena = 300; outOrder = []; t = 0;
        balls = pids.map((pid, i) => {
          const a = (i / pids.length) * Math.PI * 2 + Math.PI / 4;
          return { pid, x: CX + Math.cos(a) * 170, y: CY + Math.sin(a) * 170, vx: 0, vy: 0, ix: 0, iy: 0, fx: -Math.cos(a), fy: -Math.sin(a), cd: 0, dashing: 0, out: false, s: 1 };
        });
        state = 'ready';
        chips();
        pids.forEach((p) => ctx.send(p, 'joystick', { title: 'Empurre todo mundo!', color: ctx.col(p), buttons: [{ v: 'dash', label: '💨 DASH', cls: 'bad' }] }, false));
        ctx.banner(`Rodada ${round}`, '#fff', 1200);
        ctx.after(1300, () => { state = 'play'; ctx.sfx('go'); });
      }
      function knockOut(b) {
        b.out = true; outOrder.push(b.pid); ctx.sfx('splash'); ctx.shake();
        ctx.fx(b.pid, 'vibrate', { ms: 400 });
        ctx.wait(b.pid, 'Caiu! 💦', 'Espera a próxima rodada', '😵');
        const alive = balls.filter((x) => !x.out);
        if (alive.length <= 1) {
          state = 'end';
          const order = outOrder.concat(alive.map((x) => x.pid));
          order.forEach((p, i) => (score[p] += i));
          if (alive[0]) { wins[alive[0].pid]++; score[alive[0].pid] += 1; ctx.banner(`🏆 ${Festa.esc(ctx.p(alive[0].pid).name)} venceu a rodada!`, ctx.col(alive[0].pid)); ctx.confetti(alive[0].x, alive[0].y, 80); ctx.sfx('win'); }
          chips();
          ctx.after(2800, newRound);
        }
      }
      function frame(dt) {
        t += dt;
        if (state === 'play') {
          arena = Math.max(150, 300 - Math.max(0, t - 8) * 5);
          for (const b of balls) if (!b.out) Balls.control(b, dt, 900, 0.965);
          Balls.collide(balls, R, 0.9, (a, b, sp) => { if (sp > 120) ctx.sfx('hit'); });
          for (const b of balls) if (!b.out && Math.hypot(b.x - CX, b.y - CY) > arena + 8) knockOut(b);
        }
        for (const b of balls) if (b.out && b.s > 0) { b.s = Math.max(0, b.s - dt * 1.8); b.x += b.vx * dt * 0.3; b.y += b.vy * dt * 0.3; }
        // desenho
        g.clearRect(0, 0, 1280, 720);
        g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 1280, 720);
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(80,160,255,.06)'; g.beginPath(); g.arc((i * 211) % 1280, (i * 137 + t * 20) % 720, 40, 0, 7); g.fill(); }
        const grd = g.createRadialGradient(CX, CY, 20, CX, CY, arena);
        grd.addColorStop(0, '#f6e6c4'); grd.addColorStop(1, '#d9b77a');
        g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(CX, CY + 24, arena, arena * 0.98, 0, 0, 7); g.fill();
        g.fillStyle = grd; g.beginPath(); g.arc(CX, CY, arena, 0, 7); g.fill();
        g.strokeStyle = arena < 200 ? '#ff4d5e' : '#b3122a'; g.lineWidth = 10; g.stroke();
        g.strokeStyle = 'rgba(179,18,42,.4)'; g.lineWidth = 4; g.beginPath(); g.arc(CX, CY, arena * 0.35, 0, 7); g.stroke();
        for (const b of balls) if (b.out && b.s > 0) Balls.draw(g, ctx, b, R, b.s);
        for (const b of balls) if (!b.out) Balls.draw(g, ctx, b, R);
      }
      return {
        start() { ctx.loop(frame); newRound(); },
        input(pid, d) {
          const b = balls.find((x) => x.pid === pid); if (!b || b.out) return;
          if (d.x != null) { b.ix = Festa.clamp(d.x, -1, 1); b.iy = Festa.clamp(d.y, -1, 1); }
          if (d.b === 'dash' && state === 'play' && Balls.dash(b, 520)) ctx.sfx('whoosh');
        },
        connection(pid, on) { const b = balls.find((x) => x.pid === pid); if (b && !on) { b.ix = b.iy = 0; } },
      };
    },
  });
})();
