// Batata Quente — resolva o desafio rapidinho e passe a bomba
Festa.register({
  id: 'batata', name: 'Batata Quente', emoji: '🥔', cat: 'festa', min: 2, max: 4, time: '~3 min',
  desc: 'A batata vai explodir! Acerte o desafio no celular e passe pra outra pessoa antes do BUM.',
  howTo: [
    'Quem está com a <b>batata 🥔</b> recebe um desafio rápido no celular.',
    'Acertou? Escolha pra quem passar a batata.',
    'Errou? Perde um tempinho e ganha outro desafio.',
    'Ninguém sabe quando ela explode. Quem estiver segurando no <b>BUM</b> se queima 🔥. Menos queimaduras vence.',
  ],
  controls: 'botões grandes com o desafio, depois os nomes de quem pode receber a batata.',
  options: [{ key: 'bombs', label: 'Batatas', choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 7, label: '7' }], def: 5, battle: 4 }],

  create(ctx) {
    const pids = ctx.players.map((p) => p.pid);
    const burns = Object.fromEntries(pids.map((p) => [p, 0]));
    let holder = Festa.pick(pids), bomb = 0, fuseEnd = 0, startAt = 0, task = null, live = false, tickT = null;
    const root = ctx.root;
    const EMO = ['🍕', '🐶', '⚽', '🚗', '🌵', '🎸', '🍩', '👻', '🐸', '🚀', '🍉', '🎈', '🦄', '🐙', '🍔', '⭐'];
    const COLS = [['VERMELHO', '#ff4d5e'], ['AZUL', '#3d8bff'], ['VERDE', '#2fd27a'], ['AMARELO', '#ffc93d']];
    root.innerHTML = `<div class="hud"><div class="title">🥔 Batata Quente</div><div id="bInfo" class="timer"></div></div>
      <div id="bRing" style="position:absolute;inset:0"></div>
      <div id="bBomb" style="position:absolute;width:220px;height:220px;font-size:170px;display:flex;align-items:center;justify-content:center;transition:left .35s cubic-bezier(.3,1.4,.5,1),top .35s cubic-bezier(.3,1.4,.5,1);filter:drop-shadow(0 0 30px rgba(255,120,0,.6))">🥔</div>`;
    const bombEl = root.querySelector('#bBomb');
    const spots = (() => {
      const n = pids.length, out = {};
      pids.forEach((p, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; out[p] = [640 + Math.cos(a) * 400, 400 + Math.sin(a) * 220]; });
      return out;
    })();
    function drawRing() {
      root.querySelector('#bRing').innerHTML = pids.map((p) => `<div style="position:absolute;left:${spots[p][0] - 90}px;top:${spots[p][1] - 110}px;width:180px;display:flex;flex-direction:column;align-items:center;gap:6px;${p === holder ? 'transform:scale(1.15)' : ''}">
        ${ctx.monHTML(p, 130, spots[p][0] < 640 ? 1 : -1, p === holder ? 'animation:shake .4s infinite' : '')}<div style="display:flex;align-items:center;gap:6px">${ctx.avatar(p, 36)}<div style="font-size:24px;font-weight:700">${Festa.esc(ctx.p(p).name)}</div></div><div style="font-size:24px">${'🔥'.repeat(burns[p]) || '😎'}</div></div>`).join('');
      const [x, y] = spots[holder];
      const cx = 640 + (x - 640) * 0.3, cy = 400 + (y - 400) * 0.3;
      bombEl.style.left = cx - 110 + 'px'; bombEl.style.top = cy - 110 + 'px';
    }
    function newTask() {
      if (Math.random() < 0.5) {
        const target = Festa.pick(EMO);
        const opts = Festa.shuffle([target, ...Festa.shuffle(EMO.filter((e) => e !== target)).slice(0, 3)]);
        task = { ans: target, q: `Toque no ${target}`, opts: opts.map((e) => ({ v: e, label: e, big: true })) };
      } else {
        const a = Festa.randi(2, 9), b = Festa.randi(1, 9), plus = Math.random() < 0.6;
        const ans = plus ? a + b : a * b > 40 ? a + b : a * b;
        const op = plus || a * b > 40 ? '+' : '×';
        const set = new Set([ans]); while (set.size < 4) set.add(Math.max(0, ans + Festa.randi(-5, 5)));
        task = { ans: String(ans), q: `${a} ${op} ${b} = ?`, opts: Festa.shuffle([...set]).map((n) => ({ v: String(n), label: String(n) })) };
      }
      ctx.send(holder, 'task', { q: task.q, opts: task.opts });
    }
    function giveTo(p) {
      holder = p; ctx.sfx('whoosh'); drawRing();
      ctx.fx(p, 'vibrate', { ms: 150 });
      pids.filter((x) => x !== p).forEach((x) => ctx.wait(x, 'Ufa!', `${ctx.p(p).name} está com a batata`, '😅'));
      newTask();
    }
    function startBomb() {
      bomb++;
      if (bomb > ctx.opts.bombs) return over();
      root.querySelector('#bInfo').textContent = `Batata ${bomb}/${ctx.opts.bombs}`;
      live = true;
      startAt = performance.now();
      fuseEnd = startAt + Festa.rand(12000, 26000);
      ctx.banner('🥔 Nova batata!', '#ffc93d', 1000);
      giveTo(holder);
      tick();
    }
    function tick() {
      if (!live) return;
      const now = performance.now();
      if (now >= fuseEnd) return explode();
      const el = (now - startAt) / 1000;
      ctx.sfx('tick');
      bombEl.style.transform = `scale(${1 + Math.min(0.35, el * 0.015)}) rotate(${Festa.rand(-10, 10)}deg)`;
      tickT = ctx.after(Math.max(140, 700 - el * 32), tick);
    }
    function explode() {
      live = false;
      burns[holder]++;
      ctx.sfx('boom'); ctx.shake();
      bombEl.textContent = '💥';
      ctx.fx(holder, 'vibrate', { ms: 600 }); ctx.fx(holder, 'flash', { color: '#ff7a00' });
      ctx.banner(`💥 BUM! ${Festa.esc(ctx.p(holder).name)} se queimou!`, '#ff9d3d', 2000);
      ctx.send(holder, 'boom', {});
      pids.filter((x) => x !== holder).forEach((x) => ctx.wait(x, 'BUM!', `${ctx.p(holder).name} se queimou`, '💥'));
      drawRing();
      ctx.after(2600, () => { bombEl.textContent = '🥔'; bombEl.style.transform = ''; startBomb(); });
    }
    function over() {
      const sc = Object.fromEntries(pids.map((p) => [p, ctx.opts.bombs - burns[p]]));
      ctx.end(sc, { labels: Object.fromEntries(pids.map((p) => [p, burns[p] ? `${burns[p]} queimadura(s)` : 'Intacto 😎'])) });
    }
    return {
      start() { drawRing(); ctx.after(400, startBomb); },
      input(pid, d) {
        if (!live || pid !== holder) return;
        if (d.v != null && task) {
          if (String(d.v) === task.ans) {
            task = null; ctx.sfx('good');
            const others = pids.filter((p) => p !== pid);
            if (others.length === 1) return giveTo(others[0]);
            ctx.send(pid, 'pass', { to: others.map((p) => ({ pid: p, name: ctx.p(p).name, color: ctx.col(p) })) });
          } else {
            ctx.sfx('bad'); ctx.fx(pid, 'vibrate', { ms: 200 });
            ctx.send(pid, 'oops', {});
            ctx.after(900, () => { if (live && holder === pid) newTask(); });
          }
        }
        if (d.to && !task && pids.includes(d.to) && d.to !== pid) giveTo(d.to);
      },
      connection(pid, on) { if (!on && pid === holder && live) { const o = pids.filter((p) => p !== pid && ctx.connected(p)); if (o.length) giveTo(Festa.pick(o)); } },
    };
  },
  phone: {
    task(root, d, api) {
      root.innerHTML = `<div class="scr-title" style="font-size:30px">🥔 A batata é SUA!</div><div class="scr-sub" style="font-size:34px;color:#fff;font-weight:700">${api.esc(d.q)}</div><div class="choices c2"></div>`;
      const box = root.querySelector('.choices');
      api.vibrate(120);
      for (const o of d.opts) {
        const b = Festa.el(`<button class="choice" style="font-size:${o.big ? 54 : 40}px;min-height:110px">${api.esc(o.label)}</button>`);
        b.onclick = () => { api.send({ v: o.v }); box.querySelectorAll('button').forEach((x) => (x.disabled = true)); };
        box.appendChild(b);
      }
    },
    pass(root, d, api) {
      root.innerHTML = `<div class="scr-title" style="font-size:30px">✅ Acertou! Passa pra quem?</div><div class="choices"></div>`;
      const box = root.querySelector('.choices');
      for (const p of d.to) {
        const b = Festa.el(`<button class="choice" style="background:${p.color};font-size:30px;min-height:96px">${api.esc(p.name)} 🥔➡️</button>`);
        b.onclick = () => { api.send({ to: p.pid }); box.querySelectorAll('button').forEach((x) => (x.disabled = true)); api.vibrate(40); };
        box.appendChild(b);
      }
    },
    oops(root) { root.innerHTML = '<div class="result"><div class="e">❌</div><h2>Errou! Espera…</h2></div>'; },
    boom(root, d, api) { api.vibrate(600); root.innerHTML = '<div class="result"><div class="e pop">💥</div><h2>BUM! Você se queimou</h2></div>'; },
  },
});
