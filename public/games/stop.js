// Stop! (Adedonha)
(function () {
  const CATS = ['Nome', 'Animal', 'Cidade/Estado/País', 'Fruta, legume ou verdura', 'Comida', 'Cor', 'Objeto', 'Marca', 'Profissão', 'Filme ou série',
    'Parte do corpo', 'Esporte ou jogo', 'Coisa da escola', 'Algo que tem na cozinha', 'Personagem', 'Time de futebol', 'Instrumento musical', 'Meio de transporte', 'Bebida', 'Algo gelado'];
  const LETTERS = 'ABCDEFGILMNOPRSTV'.split('');

  Festa.register({
    id: 'stop', name: 'Stop!', emoji: '✋', cat: 'palavras', min: 2, max: 4, time: '~6 min',
    desc: 'O clássico: sorteia uma letra e você preenche Nome, Animal, Cidade… Quem terminar grita STOP!',
    howTo: [
      'A TV sorteia uma <b>letra</b>. Escreva no celular uma palavra com essa letra para cada tema.',
      'Terminou tudo? Aperte <b>STOP!</b> e acaba a rodada pra todo mundo.',
      'Resposta única vale <b>10</b>, repetida vale <b>5</b>, vazia ou errada vale <b>0</b>.',
      'Depois, todo mundo confere as respostas dos outros e pode votar 👎 nas que não valem.',
    ],
    controls: 'campos de texto para cada tema e um botão STOP.',
    battle: true,
    options: [{ key: 'rounds', label: 'Rodadas', choices: [{ v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: '5' }], def: 3, battle: 2 },
      { key: 'cats', label: 'Temas por rodada', choices: [{ v: 4, label: '4' }, { v: 6, label: '6' }, { v: 8, label: '8' }], def: 6, battle: 5 },
      { key: 't', label: 'Tempo máximo', choices: [{ v: 60, label: '60s' }, { v: 90, label: '90s' }, { v: 150, label: '150s' }], def: 90, battle: 75 }],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const score = Object.fromEntries(pids.map((p) => [p, 0]));
      const lettersLeft = Festa.shuffle(LETTERS);
      let round = 0, letter = '', cats = [], ans = {}, phase = 'idle', tick = null, endT = null, ci = 0, votes = {}, ready = {}, rscore = {};
      const root = ctx.root;
      const $ = (s) => root.querySelector(s);

      function layoutPlay() {
        root.innerHTML = `<div class="hud"><div class="title">✋ Stop! · Rodada ${round}/${ctx.opts.rounds}</div><div id="sTime" class="timer"></div></div>
          <div style="position:absolute;left:60px;top:110px;width:300px;height:300px;border-radius:40px;background:linear-gradient(135deg,#ffc93d,#ff8a3d);display:flex;align-items:center;justify-content:center;font-size:230px;font-weight:700;color:#1b1b1b;box-shadow:0 20px 50px rgba(0,0,0,.4)" class="pop">${letter}</div>
          <div style="position:absolute;left:60px;top:430px;width:300px;text-align:center;font-size:22px;color:var(--mut)">Todas as palavras começam com <b>${letter}</b></div>
          <div id="sCats" style="position:absolute;left:400px;right:40px;top:110px;display:grid;grid-template-columns:1fr 1fr;gap:12px"></div>
          <div id="sProg" style="position:absolute;left:400px;right:40px;bottom:40px;display:flex;gap:18px;justify-content:center"></div>`;
        $('#sCats').innerHTML = cats.map((c) => `<div style="background:var(--card);border-radius:16px;padding:14px 18px;font-size:28px;font-weight:600">${Festa.esc(c)}</div>`).join('');
        prog();
      }
      function filled(p) { return cats.filter((_, i) => (ans[p][i] || '').trim()).length; }
      function prog() {
        const el = $('#sProg'); if (!el) return;
        el.innerHTML = pids.map((p) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px">${ctx.avatar(p, 64)}<div style="font-size:20px;font-weight:700">${filled(p)}/${cats.length}</div></div>`).join('');
      }
      function startRound() {
        round++;
        if (round > ctx.opts.rounds) return ctx.end(score);
        letter = lettersLeft.pop() || Festa.pick(LETTERS);
        cats = Festa.shuffle(CATS).slice(0, ctx.opts.cats);
        ans = Object.fromEntries(pids.map((p) => [p, cats.map(() => '')]));
        phase = 'play';
        layoutPlay();
        ctx.sfx('whoosh');
        ctx.sendAll('form', { letter, cats, timer: ctx.opts.t });
        let left = ctx.opts.t;
        $('#sTime').textContent = left;
        tick = ctx.every(1000, () => { left--; const t = $('#sTime'); if (!t) return; t.textContent = Math.max(0, left); if (left <= 10) { t.classList.add('low'); ctx.sfx('tick'); } });
        endT = ctx.after(ctx.opts.t * 1000, () => stopRound(null));
      }
      function stopRound(by) {
        if (phase !== 'play') return;
        phase = 'stopping'; ctx.clear(tick); ctx.clear(endT);
        ctx.sfx('boom'); ctx.shake();
        ctx.banner(by ? `✋ STOP! <small>${Festa.esc(ctx.p(by).name)} parou a rodada</small>` : '⏱️ Acabou o tempo!', by ? ctx.col(by) : '#fff', 1800);
        ctx.sendAll('stopped', {});
        ctx.after(1600, () => { phase = 'review'; ci = 0; rscore = Object.fromEntries(pids.map((p) => [p, 0])); reviewCat(); });
      }
      function judge(i) {
        const out = {};
        const norm = (p) => Festa.norm(ans[p][i]);
        for (const p of pids) {
          const a = norm(p);
          const invalid = !a || a[0] !== letter.toLowerCase() || a.length < 2;
          const downs = pids.filter((v) => v !== p && votes[v] && votes[v][p]).length;
          const voted = downs > 0 && downs * 2 >= pids.length - 1;
          const dup = !invalid && pids.some((q) => q !== p && norm(q) === a && !(pids.filter((v) => v !== q && votes[v] && votes[v][q]).length * 2 >= pids.length - 1 && pids.filter((v) => v !== q && votes[v] && votes[v][q]).length > 0));
          out[p] = { a: ans[p][i], pts: invalid || voted ? 0 : dup ? 5 : 10, invalid, voted, dup };
        }
        return out;
      }
      function reviewCat() {
        if (ci >= cats.length) return roundSummary();
        votes = {}; ready = {};
        drawReview(false);
        for (const p of pids) {
          ctx.send(p, 'review', { cat: cats[ci], letter, idx: ci + 1, total: cats.length, list: pids.filter((q) => q !== p).map((q) => ({ pid: q, name: ctx.p(q).name, color: ctx.col(q), a: ans[q][ci] || '' })), timer: 20 });
        }
        endT = ctx.after(20000, finishCat);
      }
      function drawReview(final) {
        const j = judge(ci);
        root.innerHTML = `<div class="hud"><div class="title">✋ Conferindo · ${letter}</div><div class="timer">${ci + 1}/${cats.length}</div></div>
          <div style="position:absolute;left:0;right:0;top:100px;text-align:center;font-size:54px;font-weight:700">${Festa.esc(cats[ci])}</div>
          <div style="position:absolute;left:120px;right:120px;top:200px;display:flex;flex-direction:column;gap:14px">${pids.map((p) => {
            const r = j[p]; const downs = pids.filter((v) => v !== p && votes[v] && votes[v][p]).length;
            return `<div style="display:flex;align-items:center;gap:18px;background:var(--card);border-radius:18px;padding:10px 18px;border-left:10px solid ${ctx.col(p)}">${ctx.avatar(p, 54)}
              <div style="flex:1;font-size:34px;font-weight:700;${r.pts === 0 && final ? 'text-decoration:line-through;opacity:.5' : ''}">${r.a ? Festa.esc(r.a) : '<span style="opacity:.4">(vazio)</span>'}</div>
              <div style="font-size:26px">${'👎'.repeat(downs)}</div>
              ${final ? `<div class="pop" style="font-size:34px;font-weight:700;width:90px;text-align:right;color:${r.pts === 10 ? 'var(--good)' : r.pts === 5 ? 'var(--acc)' : 'var(--bad)'}">${r.pts}</div>` : `<div style="width:90px;text-align:right;font-size:26px">${ready[p] ? '✅' : '⏳'}</div>`}</div>`;
          }).join('')}</div>`;
      }
      function finishCat() {
        if (phase !== 'review') return;
        phase = 'reviewShow'; ctx.clear(endT);
        const j = judge(ci);
        for (const p of pids) rscore[p] += j[p].pts;
        drawReview(true); ctx.sfx('coin');
        pids.forEach((p) => ctx.wait(p, `${cats[ci]}: +${j[p].pts}`, 'Olha a TV', j[p].pts === 10 ? '🤩' : j[p].pts === 5 ? '🙂' : '😬'));
        ctx.after(2600, () => { phase = 'review'; ci++; reviewCat(); });
      }
      function roundSummary() {
        phase = 'summary';
        for (const p of pids) score[p] += rscore[p];
        const best = Math.max(...pids.map((p) => rscore[p]));
        root.innerHTML = `<div class="hud"><div class="title">✋ Fim da rodada ${round}</div></div>
          <div style="position:absolute;left:200px;right:200px;top:130px;display:flex;flex-direction:column;gap:16px">${pids.slice().sort((a, b) => score[b] - score[a]).map((p) => `<div class="rank-row" style="--c:${ctx.col(p)}">${ctx.avatar(p, 60)}<div class="nm">${Festa.esc(ctx.p(p).name)}</div><div style="color:var(--good);font-size:26px">+${rscore[p]}${rscore[p] === best ? ' 🔥' : ''}</div><div class="pts">${score[p]}</div></div>`).join('')}</div>`;
        ctx.sfx('good');
        ctx.after(4200, startRound);
      }
      return {
        start() { startRound(); },
        input(pid, d) {
          if ((phase === 'play' || phase === 'stopping') && Array.isArray(d.vals)) {
            ans[pid] = cats.map((_, i) => String(d.vals[i] || '').slice(0, 30));
            prog();
            if (phase === 'play' && d.stop && filled(pid) === cats.length) stopRound(pid);
          } else if (phase === 'review') {
            if (d.down) { votes[pid] = votes[pid] || {}; votes[pid][d.down] = !!d.on; drawReview(false); }
            if (d.ready) { ready[pid] = true; drawReview(false); if (pids.every((p) => ready[p] || !ctx.connected(p))) finishCat(); }
          }
        },
      };
    },

    phone: {
      form(root, d, api) {
        root.innerHTML = `<div style="display:flex;align-items:center;gap:14px"><div style="width:80px;height:80px;border-radius:20px;background:linear-gradient(135deg,#ffc93d,#ff8a3d);color:#1b1b1b;font-size:60px;font-weight:700;display:flex;align-items:center;justify-content:center">${d.letter}</div><div class="mut">Tudo com <b>${d.letter}</b>. Quando terminar tudo, aperte STOP!</div></div>${api.timerBar(d.timer)}
          <div id="flds" style="display:flex;flex-direction:column;gap:10px"></div><button class="btn big bad" id="stopB" disabled>✋ STOP!</button>`;
        const box = root.querySelector('#flds');
        const vals = d.cats.map(() => '');
        let deb = null;
        const push = (stop) => { clearTimeout(deb); deb = null; api.send({ vals, stop: stop ? 1 : 0 }); };
        d.cats.forEach((c, i) => {
          const w = Festa.el(`<label style="display:block"><div class="mut" style="font-size:14px;margin:0 0 4px 4px">${api.esc(c)}</div><input class="inp" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${d.letter}…"></label>`);
          const inp = w.querySelector('input');
          inp.addEventListener('input', () => {
            vals[i] = inp.value;
            const ok = vals.every((v) => v.trim());
            root.querySelector('#stopB').disabled = !ok;
            clearTimeout(deb); deb = setTimeout(() => push(false), 250);
          });
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const n = box.querySelectorAll('input')[i + 1]; if (n) n.focus(); else inp.blur(); } });
          box.appendChild(w);
        });
        root.querySelector('#stopB').onclick = () => { push(true); api.vibrate(80); };
        api.onCleanup(() => { if (deb) { clearTimeout(deb); api.send({ vals }); } });
      },
      stopped(root) { root.innerHTML = '<div class="result"><div class="e pop">✋</div><h2>STOP!</h2><p class="mut">Hora de conferir as respostas</p></div>'; },
      review(root, d, api) {
        root.innerHTML = `<div class="scr-title">${api.esc(d.cat)} · ${d.letter}</div><div class="scr-sub">${d.idx}/${d.total} · Toque 👎 na resposta que não vale</div>${api.timerBar(d.timer)}<div id="rl" style="display:flex;flex-direction:column;gap:10px"></div><button class="btn big good" id="okR">Pronto ✓</button>`;
        const box = root.querySelector('#rl');
        for (const it of d.list) {
          const row = Festa.el(`<div style="display:flex;align-items:center;gap:10px;background:var(--card);border-radius:16px;padding:12px;border-left:8px solid ${it.color}"><div style="flex:1"><div class="mut" style="font-size:13px">${api.esc(it.name)}</div><div style="font-size:22px;font-weight:700">${it.a ? api.esc(it.a) : '<span class="mut">(vazio)</span>'}</div></div><button class="btn ghost small">👎</button></div>`);
          const b = row.querySelector('button'); let on = false;
          if (!it.a) b.disabled = true;
          b.onclick = () => { on = !on; b.className = 'btn small ' + (on ? 'bad' : 'ghost'); api.send({ down: it.pid, on }); api.vibrate(20); };
          box.appendChild(row);
        }
        root.querySelector('#okR').onclick = (e) => { api.send({ ready: 1 }); e.target.disabled = true; e.target.textContent = 'Esperando os outros…'; };
      },
    },
  });
})();
