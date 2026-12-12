// Duelo de Reflexo — quem toca primeiro quando aparecer "JÁ!"
Festa.register({
  id: 'duelo', name: 'Duelo de Reflexo', emoji: '🤠', cat: 'reflexo', min: 2, max: 4, time: '~2 min',
  desc: 'Espere o sinal e toque o mais rápido que puder. Cuidado com os sinais falsos!',
  howTo: [
    'A tela fica <b>vermelha</b>: espere, não toque!',
    'Às vezes aparece um sinal <b>falso</b> (tipo "JACA!"). Não caia nessa.',
    'Quando ficar <b>verde com JÁ!</b>, toque o mais rápido possível.',
    'O mais rápido ganha a rodada. Quem tocar antes da hora <b>queima</b> e fica sem a rodada.',
  ],
  controls: 'um botão gigante. Pode olhar a TV ou o celular, os dois mostram o sinal.',
  options: [{ key: 'rounds', label: 'Rodadas', choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 7, label: '7' }], def: 5, battle: 5 }],

  create(ctx) {
    const FAKES = ['JACA!', 'JÁ NÃO!', 'JAPÃO!', 'JAVALI!', 'JÁÁ…?', 'JOGA!'];
    const pids = ctx.players.map((p) => p.pid);
    const score = Object.fromEntries(pids.map((p) => [p, 0]));
    let round = 0, state = 'idle', res = {}, timer = null;
    const root = ctx.root;
    root.innerHTML = `<div class="hud"><div class="title">🤠 Duelo de Reflexo</div><div id="dRound" class="timer"></div></div>
      <div id="dSign" style="position:absolute;left:240px;right:240px;top:110px;height:220px;border-radius:40px;display:flex;align-items:center;justify-content:center;font-size:120px;font-weight:700;transition:background .1s"></div>
      <div id="dRow" style="position:absolute;left:0;right:0;bottom:70px;display:flex;justify-content:center;gap:50px"></div>`;
    const sign = root.querySelector('#dSign'), row = root.querySelector('#dRow');

    function drawRow() {
      row.innerHTML = pids.map((pid) => {
        const r = res[pid];
        const txt = !r ? '' : r.early ? '🔥 Queimou!' : r.ms != null ? `${r.ms} ms` : '';
        return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:220px">
          <div style="position:relative;${r && r.early ? 'filter:grayscale(.8);transform:rotate(-12deg)' : r && r.win ? 'transform:scale(1.15)' : ''};transition:transform .2s">${ctx.monHTML(pid, 150)}<div style="position:absolute;right:-6px;top:0;font-size:46px">${r && r.win ? '🏆' : r && r.early ? '😵' : '🤠'}</div></div>${ctx.avatar(pid, 54)}
          <div style="font-size:26px;font-weight:700">${Festa.esc(ctx.p(pid).name)}</div>
          <div style="font-size:24px;color:var(--acc)">⭐ ${score[pid]}</div>
          <div style="font-size:26px;min-height:34px;font-weight:700;color:${r && r.early ? 'var(--bad)' : '#fff'}">${txt}</div></div>`;
      }).join('');
    }
    function setSign(bg, txt, color = '#fff') { sign.style.background = bg; sign.style.color = color; sign.textContent = txt; }

    function nextRound() {
      round++;
      if (round > ctx.opts.rounds) return finish();
      res = {}; state = 'wait';
      root.querySelector('#dRound').textContent = `Rodada ${round}/${ctx.opts.rounds}`;
      drawRow();
      setSign('#a3243a', 'ESPERE…');
      ctx.sendAll('btn', { st: 'wait' });
      ctx.sfx('ready');
      // sinais falsos
      const fakes = Math.random() < 0.6 ? Festa.randi(1, 2) : 0;
      let t = Festa.rand(1500, 2500);
      for (let i = 0; i < fakes; i++) {
        const w = Festa.pick(FAKES);
        ctx.after(t, () => { if (state !== 'wait') return; setSign('#b8761c', w); ctx.sendAll('btn', { st: 'fake', w }); ctx.sfx('tick'); });
        t += 900;
        ctx.after(t, () => { if (state !== 'wait') return; setSign('#a3243a', 'ESPERE…'); ctx.sendAll('btn', { st: 'wait' }); });
        t += Festa.rand(700, 1600);
      }
      timer = ctx.after(t + Festa.rand(300, 1800), go);
    }
    function go() {
      if (state !== 'wait') return;
      state = 'go';
      setSign('#1fa85a', 'JÁ!');
      ctx.sfx('go');
      ctx.sendAll('btn', { st: 'go' });
      timer = ctx.after(4000, settle);
    }
    function settle() {
      if (state !== 'go' && state !== 'wait') return;
      state = 'show';
      const valid = pids.filter((p) => res[p] && res[p].ms != null);
      if (valid.length) {
        const best = Math.min(...valid.map((p) => res[p].ms));
        valid.filter((p) => res[p].ms === best).forEach((p) => { res[p].win = true; score[p]++; ctx.fx(p, 'vibrate', { ms: 200 }); ctx.fx(p, 'flash', { color: '#2fd27a' }); });
        const w = valid.find((p) => res[p].win);
        ctx.banner(`${Festa.esc(ctx.p(w).name)} <small>${best} ms</small>`, ctx.col(w));
        ctx.sfx('good');
      } else { ctx.banner('Ninguém acertou!'); ctx.sfx('bad'); }
      drawRow();
      ctx.sendAll('btn', { st: 'done' });
      ctx.after(2600, nextRound);
    }
    function finish() { ctx.end(score, { labels: Object.fromEntries(pids.map((p) => [p, `${score[p]} vitória(s)`])) }); }

    return {
      start() { drawRow(); ctx.after(500, nextRound); },
      input(pid, d) {
        if (res[pid]) return;
        if (d.early && (state === 'wait')) {
          res[pid] = { early: true }; ctx.sfx('bad'); ctx.shake(); drawRow();
          ctx.fx(pid, 'vibrate', { ms: 300 });
          if (pids.every((p) => res[p])) { ctx.clear(timer); state = 'go'; settle(); }
        } else if (d.ms != null && state === 'go') {
          res[pid] = { ms: Math.max(80, Math.round(d.ms)) }; drawRow();
          if (pids.every((p) => res[p])) { ctx.clear(timer); settle(); }
        }
      },
    };
  },

  phone: {
    btn(root, d, api) {
      const cfg = { wait: ['#a3243a', 'ESPERE…'], fake: ['#b8761c', d.w || '???'], go: ['#1fa85a', 'JÁ! TOCA!'], done: ['#2a3370', 'Olha a TV 👀'] }[d.st];
      root.innerHTML = `<button class="bigtap" style="height:70vh;background:${cfg[0]};font-size:54px">${cfg[1]}</button>`;
      const t0 = performance.now();
      let sent = false;
      const h = (e) => {
        e.preventDefault(); if (sent || d.st === 'done') return; sent = true;
        if (d.st === 'go') { api.send({ ms: performance.now() - t0 }); api.vibrate(40); root.querySelector('.bigtap').textContent = '✓'; }
        else { api.send({ early: 1 }); api.vibrate(300); root.querySelector('.bigtap').textContent = '🔥 Queimou!'; }
      };
      const b = root.querySelector('.bigtap');
      b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', h);
    },
  },
});
