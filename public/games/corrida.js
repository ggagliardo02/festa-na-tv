// Corrida Sinal Verde — toque rápido no verde, pare no vermelho
Festa.register({
  id: 'corrida', name: 'Corrida Sinal Verde', emoji: '🚦', cat: 'acao', min: 2, max: 4, time: '~1 min',
  desc: 'Toque sem parar pra correr. Quando o sinal fica vermelho, congela! Quem tocar no vermelho volta pra trás.',
  howTo: [
    'Toque o botão do celular o mais rápido que puder: cada toque é um passo.',
    'Quando o sinal ficar <b>vermelho</b>, pare tudo!',
    'Tocou no vermelho? Você <b>volta 6 passos</b>.',
    'Quem cruzar a linha de chegada primeiro vence.',
  ],
  controls: 'um botão gigante que muda de cor junto com o sinal.',
  options: [{ key: 'len', label: 'Tamanho da pista', choices: [{ v: 80, label: 'Curta' }, { v: 120, label: 'Média' }, { v: 170, label: 'Longa' }], def: 120, battle: 110 }],

  create(ctx) {
    const pids = ctx.players.map((p) => p.pid);
    const LEN = ctx.opts.len;
    const pos = Object.fromEntries(pids.map((p) => [p, 0]));
    const shown = Object.fromEntries(pids.map((p) => [p, 0]));
    const finish = [];
    let light = 'green', changedAt = 0, over = false;
    const root = ctx.root;
    const laneH = 120, top = 190;
    root.innerHTML = `<div class="hud"><div class="title">🚦 Corrida Sinal Verde</div></div>
      <div id="cLight" style="position:absolute;left:540px;top:28px;width:200px;height:130px;border-radius:30px;background:#111;display:flex;align-items:center;justify-content:center;gap:16px;border:6px solid #333">
        <div id="cR" style="width:70px;height:70px;border-radius:50%"></div><div id="cG" style="width:70px;height:70px;border-radius:50%"></div></div>
      <div id="cTrack" style="position:absolute;left:40px;right:40px;top:${top}px"></div>`;
    const track = root.querySelector('#cTrack');
    track.innerHTML = pids.map((pid, i) => `
      <div style="position:relative;height:${laneH}px;border-bottom:3px dashed rgba(255,255,255,.15);background:${i % 2 ? 'rgba(255,255,255,.03)' : 'transparent'}">
        <div style="position:absolute;right:30px;top:0;bottom:0;width:20px;background:repeating-linear-gradient(0deg,#fff 0 15px,#111 15px 30px)"></div>
        <div id="run-${pid}" style="position:absolute;left:0;top:-4px;transition:left .12s linear;display:flex;align-items:flex-end;gap:2px"><div class="runbob">${ctx.monHTML(pid, 104)}</div><div style="display:flex;flex-direction:column;align-items:center;margin-bottom:8px">${ctx.avatar(pid, 34)}<div style="font-size:16px;font-weight:700">${Festa.esc(ctx.p(pid).name)}</div></div></div>
      </div>`).join('');
    const W = 1200 - 30 - 150;
    root.insertAdjacentHTML('beforeend', '<style>@keyframes rb{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-10px) rotate(4deg)}} .runbob{animation:rb .35s ease-in-out infinite}</style>');

    function setLight(l) {
      light = l; changedAt = performance.now();
      root.querySelector('#cR').style.background = l === 'red' ? '#ff3b4d' : '#3a1418';
      root.querySelector('#cG').style.background = l === 'green' ? '#2fe07a' : '#0f2a1a';
      root.querySelector('#cR').style.boxShadow = l === 'red' ? '0 0 40px #ff3b4d' : 'none';
      root.querySelector('#cG').style.boxShadow = l === 'green' ? '0 0 40px #2fe07a' : 'none';
      pids.forEach((p) => { if (!finish.includes(p)) ctx.send(p, 'pad', { light: l }); });
      ctx.sfx(l === 'red' ? 'bad' : 'go');
      if (l === 'red') ctx.banner('🛑 PARE!', '#ff3b4d', 900);
    }
    function cycle() {
      if (over) return;
      if (light === 'green') ctx.after(Festa.rand(2200, 4800), () => { setLight('red'); ctx.after(Festa.rand(1400, 2600), () => { setLight('green'); cycle(); }); });
    }
    function draw() {
      for (const p of pids) {
        const el = root.querySelector('#run-' + p);
        if (el) el.style.left = (Math.min(pos[p], LEN) / LEN) * W + 'px';
      }
    }
    function done() {
      over = true;
      const sc = {};
      const rest = pids.filter((p) => !finish.includes(p)).sort((a, b) => pos[b] - pos[a]);
      const order = finish.concat(rest);
      order.forEach((p, i) => (sc[p] = pids.length - i));
      ctx.after(1500, () => ctx.end(sc, { labels: Object.fromEntries(order.map((p, i) => [p, finish.includes(p) ? `${i + 1}º a chegar` : `${Math.round((pos[p] / LEN) * 100)}% da pista`])) }));
    }
    return {
      start() { setLight('green'); cycle(); ctx.after(45000, () => { if (!over) { ctx.banner('⏱️ Tempo!'); done(); } }); },
      input(pid, d) {
        if (!d.tap || over || finish.includes(pid)) return;
        if (light === 'red' && performance.now() - changedAt > 300) {
          pos[pid] = Math.max(0, pos[pid] - 6);
          ctx.fx(pid, 'vibrate', { ms: 250 }); ctx.fx(pid, 'flash', { color: '#ff3b4d' });
          const el = root.querySelector('#run-' + pid);
          ctx.floaty(60 + (pos[pid] / LEN) * W, top + pids.indexOf(pid) * laneH, '-6 😱', '#ff6b7a');
          ctx.sfx('pay');
        } else if (light === 'green') {
          pos[pid]++;
          if (pos[pid] % 6 === 0) ctx.sfx('step');
        }
        draw();
        if (pos[pid] >= LEN) {
          finish.push(pid);
          ctx.sfx('good'); ctx.confetti(1180, top + pids.indexOf(pid) * laneH + 40, 50);
          ctx.send(pid, 'pad', { light: 'done', place: finish.length });
          ctx.banner(`${Festa.esc(ctx.p(pid).name)} chegou em ${finish.length}º!`, ctx.col(pid), 1200);
          if (finish.length >= pids.length - 1) done();
        }
      },
    };
  },
  phone: {
    pad(root, d, api) {
      if (d.light === 'done') { root.innerHTML = `<div class="result"><div class="e">🏁</div><h2>Chegou em ${d.place}º!</h2><p class="mut">Olha a TV</p></div>`; return; }
      const red = d.light === 'red';
      root.innerHTML = `<button class="bigtap" style="height:72vh;background:${red ? '#b3182b' : '#1fa85a'};font-size:52px">${red ? '🛑 PARE!' : '🏃 TOCA TOCA!'}</button>`;
      const b = root.querySelector('.bigtap');
      const h = (e) => { e.preventDefault(); api.send({ tap: 1 }); };
      b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', h);
      if (red) api.vibrate(120);
    },
  },
});
