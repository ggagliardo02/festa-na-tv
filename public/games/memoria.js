// Memória Colorida — repita a sequência que pisca na TV
Festa.register({
  id: 'memoria', name: 'Memória Colorida', emoji: '🧩', cat: 'reflexo', min: 2, max: 4, time: '~3 min',
  desc: 'A TV pisca uma sequência de cores e sons. Repita no celular. A cada rodada fica maior. Errou, saiu!',
  howTo: [
    'Olhe a TV: as cores vão piscar em uma ordem.',
    'Depois, toque as <b>mesmas cores na mesma ordem</b> no celular.',
    'Todo mundo joga ao mesmo tempo. A cada rodada entra mais uma cor.',
    'Errou a ordem? Você sai. Quem durar mais vence.',
  ],
  controls: 'quatro botões coloridos, iguais aos da TV.',
  options: [],

  create(ctx) {
    const pids = ctx.players.map((p) => p.pid);
    const COLS = ['#2fd27a', '#ff4d5e', '#ffc93d', '#3d8bff'];
    const NAMES = ['verde', 'vermelho', 'amarelo', 'azul'];
    const seq = [Festa.randi(0, 3), Festa.randi(0, 3), Festa.randi(0, 3)];
    const alive = new Set(pids);
    const best = Object.fromEntries(pids.map((p) => [p, 0]));
    let prog = {}, done = {}, phase = 'show', turnT = null;
    const root = ctx.root;
    root.innerHTML = `<div class="hud"><div class="title">🧩 Memória Colorida</div><div id="mLvl" class="timer"></div></div>
      <div style="position:absolute;left:390px;top:110px;width:500px;height:500px;display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${COLS.map((c, i) => `<div id="pad${i}" style="background:${c};opacity:.28;border-radius:${['200px 20px 20px 20px', '20px 200px 20px 20px', '20px 20px 20px 200px', '20px 20px 200px 20px'][i]};transition:opacity .12s, transform .12s"></div>`).join('')}</div>
      <div id="mMsg" class="center-msg" style="top:630px;font-size:32px"></div>
      <div id="mL" style="position:absolute;left:40px;top:150px;display:flex;flex-direction:column;gap:26px"></div>
      <div id="mR" style="position:absolute;right:40px;top:150px;display:flex;flex-direction:column;gap:26px;align-items:flex-end"></div>`;
    const msg = (t) => (root.querySelector('#mMsg').textContent = t);
    function drawPlayers() {
      const card = (p) => `<div style="display:flex;align-items:center;gap:12px;opacity:${alive.has(p) ? 1 : 0.35}">${ctx.avatar(p, 70)}<div><div style="font-size:24px;font-weight:700">${Festa.esc(ctx.p(p).name)}</div>
        <div style="font-size:20px">${!alive.has(p) ? '❌ Fora' : done[p] ? '✅ Acertou' : phase === 'input' ? `${prog[p] || 0}/${seq.length}` : '👀'}</div></div></div>`;
      root.querySelector('#mL').innerHTML = pids.filter((_, i) => i % 2 === 0).map(card).join('');
      root.querySelector('#mR').innerHTML = pids.filter((_, i) => i % 2 === 1).map(card).join('');
    }
    function lightPad(i, ms = 380) {
      const el = root.querySelector('#pad' + i);
      el.style.opacity = '1'; el.style.transform = 'scale(1.05)';
      ctx.sfx('simon' + i);
      ctx.after(ms, () => { el.style.opacity = '.28'; el.style.transform = ''; });
    }
    function showSeq() {
      phase = 'show'; prog = {}; done = {};
      root.querySelector('#mLvl').textContent = `Sequência de ${seq.length}`;
      msg('👀 Olha a TV e decora!');
      drawPlayers();
      [...alive].forEach((p) => ctx.send(p, 'pads', { on: false }));
      const step = Math.max(380, 750 - seq.length * 30);
      seq.forEach((c, i) => ctx.after(700 + i * step, () => lightPad(c, step * 0.6)));
      ctx.after(700 + seq.length * step + 200, () => {
        phase = 'input'; msg('📱 Agora repita no celular!'); ctx.sfx('go');
        [...alive].forEach((p) => ctx.send(p, 'pads', { on: true, n: seq.length }));
        drawPlayers();
        turnT = ctx.after(4000 + seq.length * 1200, () => { for (const p of [...alive]) if (!done[p]) fail(p, true); check(); });
      });
    }
    function fail(p, slow) {
      alive.delete(p);
      best[p] = best[p] + (prog[p] || 0) / 100; ctx.sfx('bad');
      ctx.fx(p, 'vibrate', { ms: 400 }); ctx.fx(p, 'flash', { color: '#ff4d5e' });
      ctx.send(p, 'out', { slow, level: Math.floor(best[p]) });
      ctx.toast(`${ctx.p(p).name} ${slow ? 'demorou demais' : 'errou'}!`);
    }
    function check() {
      if (phase !== 'input') return;
      const remaining = [...alive];
      if (remaining.length && !remaining.every((p) => done[p])) { drawPlayers(); return; }
      ctx.clear(turnT);
      phase = 'between';
      drawPlayers();
      if (remaining.length <= (pids.length > 1 ? 1 : 0) || seq.length >= 25) {
        if (remaining.length === 0) { msg('Todo mundo errou nessa!'); }
        ctx.after(1500, () => ctx.end(best, { labels: Object.fromEntries(pids.map((p) => [p, `${Math.floor(best[p])} cores certas`])) }));
        if (remaining.length === 1) { ctx.banner(`🧠 ${Festa.esc(ctx.p(remaining[0]).name)} é o mestre da memória!`, ctx.col(remaining[0])); }
        return;
      }
      msg('✨ Todo mundo que ficou acertou! Mais uma…'); ctx.sfx('good');
      seq.push(Festa.randi(0, 3));
      ctx.after(1400, showSeq);
    }
    return {
      start() { ctx.after(300, showSeq); },
      input(pid, d) {
        if (phase !== 'input' || !alive.has(pid) || done[pid] || d.i == null) return;
        const k = prog[pid] || 0;
        if (seq[k] === d.i) {
          prog[pid] = k + 1;
          if (prog[pid] === seq.length) { done[pid] = true; best[pid] = seq.length; ctx.send(pid, 'pads', { on: false, ok: true }); ctx.sfx('coin'); }
        } else fail(pid, false);
        drawPlayers();
        check();
      },
      connection(pid, on) { if (!on && alive.has(pid) && phase === 'input') { fail(pid, true); check(); } },
    };
  },
  phone: {
    pads(root, d, api) {
      const COLS = ['#2fd27a', '#ff4d5e', '#ffc93d', '#3d8bff'];
      root.innerHTML = `<div class="scr-title">${d.ok ? '✅ Boa! Espera os outros' : d.on ? 'Repita a sequência!' : '👀 Olha a TV'}</div><div class="scr-sub" id="cnt">${d.on ? `0 / ${d.n}` : ''}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;height:62vh">${COLS.map((c, i) => `<button data-i="${i}" style="border:0;border-radius:28px;background:${c};opacity:${d.on ? 1 : 0.3};box-shadow:0 8px 0 rgba(0,0,0,.35)" ${d.on ? '' : 'disabled'}></button>`).join('')}</div>`;
      let n = 0;
      root.querySelectorAll('[data-i]').forEach((b) => {
        const h = (e) => {
          e.preventDefault(); if (!d.on) return;
          const i = +b.dataset.i; api.send({ i }); api.sfx('simon' + i); api.vibrate(20);
          b.style.transform = 'scale(.94)'; setTimeout(() => (b.style.transform = ''), 120);
          n++; const c = root.querySelector('#cnt'); if (c) c.textContent = `${n} / ${d.n}`;
        };
        b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', h);
      });
    },
    out(root, d) { root.innerHTML = `<div class="result"><div class="e">😵</div><h2>${d.slow ? 'Acabou o tempo!' : 'Errou a ordem!'}</h2><p class="mut">Você chegou em ${d.level} cores. Torça pelos outros!</p></div>`; },
  },
});
