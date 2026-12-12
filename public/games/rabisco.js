// Rabisco — um desenha no celular, os outros adivinham
(function () {
  const WORDS = ['casa', 'gato', 'cachorro', 'sol', 'lua', 'árvore', 'carro', 'bola', 'pizza', 'sorvete', 'peixe', 'avião', 'barco', 'bicicleta', 'flor',
    'guitarra', 'óculos', 'chapéu', 'bolo', 'banana', 'maçã', 'cobra', 'girafa', 'elefante', 'tartaruga', 'foguete', 'robô', 'fantasma', 'castelo', 'coroa',
    'dragão', 'tênis', 'cesta de basquete', 'troféu', 'celular', 'televisão', 'relógio', 'guarda-chuva', 'nuvem', 'chuva', 'arco-íris', 'montanha', 'praia',
    'ponte', 'trem', 'pirata', 'sereia', 'dinossauro', 'aranha', 'borboleta', 'abelha', 'coração', 'estrela', 'vulcão', 'iglu', 'boneco de neve', 'pipa',
    'escada', 'tesoura', 'lâmpada', 'cadeira', 'cama', 'janela', 'chave', 'cenoura', 'hambúrguer', 'pipoca', 'cupcake', 'polvo', 'baleia', 'pinguim',
    'coelho', 'cavalo', 'unicórnio', 'skate', 'mochila', 'livro', 'lápis', 'caneca', 'vela', 'presente', 'balão', 'microfone', 'fone de ouvido', 'controle de videogame'];
  const PAL = ['#111111', '#ffffff', '#ff4d5e', '#ff8a3d', '#ffc93d', '#2fd27a', '#3d8bff', '#a66bff', '#8b5a2b', '#ff6fcf'];

  function lev(a, b) {
    const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
    const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }

  Festa.register({
    id: 'rabisco', name: 'Rabisco', emoji: '🎨', cat: 'desenho', min: 2, max: 4, time: '~5 min',
    desc: 'Na sua vez, desenhe no celular uma palavra secreta. Os outros tentam adivinhar digitando. Ninguém precisa saber desenhar!',
    howTo: [
      'Na sua vez, escolha uma de 3 palavras e <b>desenhe no celular</b>. O desenho aparece na TV.',
      'Proibido escrever letras ou números no desenho 😉',
      'Quem não está desenhando <b>digita palpites</b> no celular. Pode chutar à vontade.',
      'Acertou rápido = mais pontos. Quem desenha também ganha quando alguém acerta.',
    ],
    controls: 'quem desenha usa o dedo como pincel (tem cores, borracha e desfazer). Quem adivinha tem um campo de texto.',
    options: [{ key: 'turns', label: 'Vezes de desenhar (cada um)', choices: [{ v: 1, label: '1' }, { v: 2, label: '2' }], def: 1, battle: 1 },
      { key: 't', label: 'Tempo pra desenhar', choices: [{ v: 60, label: '60s' }, { v: 80, label: '80s' }, { v: 100, label: '100s' }], def: 80, battle: 70 }],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const score = Object.fromEntries(pids.map((p) => [p, 0]));
      const turns = [];
      const reps = pids.length === 2 ? Math.max(2, ctx.opts.turns) : ctx.opts.turns;
      for (let r = 0; r < reps; r++) turns.push(...pids);
      const used = new Set();
      let ti = -1, drawer = null, word = null, got = {}, live = false, t0 = 0, T = ctx.opts.t || 70, tick = null, endT = null, revealed = new Set();
      const root = ctx.root;
      root.innerHTML = `<div class="hud"><div class="title" id="rTitle">🎨 Rabisco</div><div id="rTime" class="timer"></div></div>
        <div style="position:absolute;left:40px;top:84px;width:820px;height:615px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.4)"><canvas id="rCv" width="820" height="615"></canvas></div>
        <div id="rHint" style="position:absolute;left:40px;width:820px;top:30px;text-align:center;font-size:40px;font-weight:700;letter-spacing:10px"></div>
        <div style="position:absolute;right:30px;top:84px;width:360px;display:flex;flex-direction:column;gap:12px" id="rSide"></div>
        <div id="rFeed" style="position:absolute;right:30px;top:420px;width:360px;display:flex;flex-direction:column;gap:6px;font-size:20px"></div>`;
      const $ = (s) => root.querySelector(s);
      const cv = $('#rCv'), g = cv.getContext('2d');
      g.lineCap = g.lineJoin = 'round';
      let strokes = [], curStroke = null;
      function redraw() {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 820, 615);
        for (const s of strokes) drawStroke(s, 0);
      }
      function drawStroke(s, from) {
        g.strokeStyle = s.c; g.lineWidth = s.w * 820; g.beginPath();
        const pts = s.p;
        if (pts.length === 1) { g.fillStyle = s.c; g.beginPath(); g.arc(pts[0][0] * 820, pts[0][1] * 615, (s.w * 820) / 2, 0, 7); g.fill(); return; }
        const st = Math.max(0, from - 1);
        g.moveTo(pts[st][0] * 820, pts[st][1] * 615);
        for (let i = st + 1; i < pts.length; i++) g.lineTo(pts[i][0] * 820, pts[i][1] * 615);
        g.stroke();
      }
      function side() {
        $('#rSide').innerHTML = pids.map((p) => `<div class="chip" style="--c:${ctx.col(p)};${p === drawer ? 'box-shadow:0 0 0 4px var(--acc)' : ''}">${ctx.avatar(p, 40)}<span>${Festa.esc(ctx.p(p).name)}</span><b style="margin-left:auto">${p === drawer ? '✏️' : got[p] ? '✅' : ''} ${score[p]}</b></div>`).join('');
      }
      function feed(html) { const f = $('#rFeed'); f.insertAdjacentHTML('afterbegin', `<div class="pop" style="background:rgba(0,0,0,.3);border-radius:12px;padding:6px 12px">${html}</div>`); while (f.children.length > 7) f.lastChild.remove(); }
      function hint() {
        if (!word) return;
        $('#rHint').textContent = [...word].map((ch, i) => (ch === ' ' || ch === '-' ? ch : revealed.has(i) ? ch.toUpperCase() : '_')).join('');
      }
      function nextTurn() {
        ti++;
        if (ti >= turns.length) return ctx.end(score);
        drawer = turns[ti]; word = null; got = {}; strokes = []; revealed = new Set(); redraw();
        $('#rTitle').textContent = `🎨 ${ctx.p(drawer).name} vai desenhar`;
        $('#rHint').textContent = ''; $('#rTime').textContent = '';
        side();
        const opts = Festa.shuffle(WORDS.filter((w) => !used.has(w))).slice(0, 3);
        ctx.send(drawer, 'choice', { title: 'Sua vez de desenhar!', sub: 'Escolha a palavra (os outros não veem)', options: opts.map((w) => ({ v: w, label: w.toUpperCase() })), timer: 15 }, false);
        pids.filter((p) => p !== drawer).forEach((p) => ctx.wait(p, `${ctx.p(drawer).name} está escolhendo…`, 'Prepare os dedos pra chutar!', '🤔'));
        ctx.sfx('whoosh');
        endT = ctx.after(15000, () => { if (!word) startDraw(opts[0]); });
      }
      function startDraw(w) {
        ctx.clear(endT);
        word = w; used.add(w); live = true; t0 = performance.now();
        hint();
        ctx.send(drawer, 'draw', { word: w, timer: T, pal: PAL });
        pids.filter((p) => p !== drawer).forEach((p) => ctx.send(p, 'text', { title: 'O que é o desenho?', sub: 'Pode chutar várias vezes', placeholder: 'Seu palpite…', button: 'Chutar', keep: true, max: 30, timer: T }, false));
        let left = T; $('#rTime').textContent = left; $('#rTime').classList.remove('low');
        tick = ctx.every(1000, () => {
          left--; $('#rTime').textContent = Math.max(0, left);
          if (left <= 10) { $('#rTime').classList.add('low'); ctx.sfx('tick'); }
          const letters = [...word].map((c, i) => i).filter((i) => word[i] !== ' ' && word[i] !== '-');
          const want = left === Math.round(T * 0.5) ? 1 : left === Math.round(T * 0.25) ? 1 : 0;
          for (let k = 0; k < want && revealed.size < letters.length - 1; k++) { const c = Festa.pick(letters.filter((i) => !revealed.has(i))); revealed.add(c); hint(); }
        });
        endT = ctx.after(T * 1000, () => endTurn(false));
      }
      function endTurn(all) {
        if (!live) return; live = false; ctx.clear(tick); ctx.clear(endT);
        $('#rHint').textContent = word.toUpperCase();
        ctx.banner(all ? `Todo mundo acertou! <small>${Festa.esc(word)}</small>` : `Era: ${Festa.esc(word.toUpperCase())}`, '#ffc93d', 2600);
        ctx.sfx(all ? 'win' : 'bad');
        pids.forEach((p) => ctx.wait(p, `Era: ${word.toUpperCase()}`, got[p] ? 'Você acertou! 🎉' : p === drawer ? `${Object.keys(got).length} pessoa(s) acertaram` : 'Fica pra próxima', p === drawer ? '🎨' : got[p] ? '✅' : '🙈'));
        side();
        ctx.after(3500, nextTurn);
      }
      return {
        start() { redraw(); nextTurn(); },
        input(pid, d) {
          if (pid === drawer) {
            if (d.v && !word) return startDraw(d.v);
            if (!live) return;
            if (d.clear) { strokes = []; redraw(); return; }
            if (d.undo) { strokes.pop(); redraw(); return; }
            if (d.s) {
              if (d.n || !curStroke) { curStroke = { c: d.c, w: d.w, p: [] }; strokes.push(curStroke); }
              const from = curStroke.p.length;
              curStroke.p.push(...d.s);
              drawStroke(curStroke, from);
            }
            return;
          }
          if (!live || got[pid] || !d.text) return;
          const guess = Festa.norm(d.text), ans = Festa.norm(word);
          if (guess === ans) {
            const el = (performance.now() - t0) / 1000;
            const pts = 100 + Math.round(200 * Math.max(0, 1 - el / T));
            got[pid] = true; score[pid] += pts; score[drawer] += 60;
            ctx.sfx('good'); ctx.fx(pid, 'flash', { color: '#2fd27a' }); ctx.fx(pid, 'vibrate', { ms: 150 });
            feed(`✅ <b style="color:${ctx.col(pid)}">${Festa.esc(ctx.p(pid).name)}</b> acertou! +${pts}`);
            ctx.wait(pid, 'Acertou! 🎉', `+${pts} pontos. Agora é só torcer.`, '✅');
            side();
            if (pids.filter((p) => p !== drawer).every((p) => got[p] || !ctx.connected(p))) endTurn(true);
          } else {
            const close = lev(guess, ans) <= (ans.length > 5 ? 2 : 1);
            feed(`<b style="color:${ctx.col(pid)}">${Festa.esc(ctx.p(pid).name)}:</b> ${Festa.esc(d.text.slice(0, 24))}`);
            if (close) ctx.fx(pid, 'toast', { text: '🔥 Tá quase!' });
          }
        },
        connection(pid, on) { if (!on && pid === drawer && live) endTurn(false); },
      };
    },

    phone: {
      draw(root, d, api) {
        root.innerHTML = `<div class="scr-title" style="margin:0">Desenhe: <span style="color:var(--acc)">${api.esc(d.word.toUpperCase())}</span></div>${api.timerBar(d.timer)}
          <canvas id="pc" style="width:100%;aspect-ratio:4/3;background:#fff;border-radius:18px;touch-action:none;display:block"></canvas>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px" id="pal"></div>
          <div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost small" data-w="0.006">fino</button><button class="btn ghost small" data-w="0.014">médio</button><button class="btn ghost small" data-w="0.03">grosso</button>
          <button class="btn ghost small" id="undo">↩️</button><button class="btn bad small" id="clr">🗑️</button></div>`;
        const cv = root.querySelector('#pc');
        const r0 = cv.getBoundingClientRect();
        cv.width = r0.width * 2; cv.height = r0.width * 1.5;
        const g = cv.getContext('2d'); g.lineCap = g.lineJoin = 'round';
        let color = '#111111', width = 0.014, strokes = [], cur = null, buf = [], isNew = false;
        const pal = root.querySelector('#pal');
        for (const c of d.pal) {
          const b = Festa.el(`<button style="width:38px;height:38px;border-radius:50%;background:${c};border:3px solid ${c === color ? '#ffc93d' : '#555'}"></button>`);
          b.onclick = () => { color = c; pal.querySelectorAll('button').forEach((x) => (x.style.borderColor = '#555')); b.style.borderColor = '#ffc93d'; };
          pal.appendChild(b);
        }
        root.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => (width = +b.dataset.w)));
        const redraw = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); for (const s of strokes) paint(s); };
        const paint = (s) => { g.strokeStyle = s.c; g.lineWidth = s.w * cv.width; g.beginPath(); s.p.forEach((p, i) => (i ? g.lineTo(p[0] * cv.width, p[1] * cv.height) : g.moveTo(p[0] * cv.width, p[1] * cv.height))); if (s.p.length === 1) g.lineTo(s.p[0][0] * cv.width + 0.1, s.p[0][1] * cv.height); g.stroke(); };
        redraw();
        const pt = (cx, cy) => { const r = cv.getBoundingClientRect(); return [+((cx - r.left) / r.width).toFixed(4), +((cy - r.top) / r.height).toFixed(4)]; };
        const begin = (p) => { cur = { c: color, w: width, p: [p] }; strokes.push(cur); buf = [p]; isNew = true; paint(cur); };
        const move = (p) => { if (!cur) return; cur.p.push(p); buf.push(p); const n = cur.p.length; g.strokeStyle = cur.c; g.lineWidth = cur.w * cv.width; g.beginPath(); g.moveTo(cur.p[n - 2][0] * cv.width, cur.p[n - 2][1] * cv.height); g.lineTo(p[0] * cv.width, p[1] * cv.height); g.stroke(); };
        const flush = () => { if (!buf.length || !cur) return; api.send({ s: buf, c: cur.c, w: cur.w, n: isNew ? 1 : 0 }); buf = []; isNew = false; };
        const iv = setInterval(flush, 50);
        api.onCleanup(() => clearInterval(iv));
        cv.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.touches[0]; begin(pt(t.clientX, t.clientY)); }, { passive: false });
        cv.addEventListener('touchmove', (e) => { e.preventDefault(); const t = e.touches[0]; move(pt(t.clientX, t.clientY)); }, { passive: false });
        cv.addEventListener('touchend', () => { flush(); cur = null; });
        let md = false;
        cv.addEventListener('mousedown', (e) => { md = true; begin(pt(e.clientX, e.clientY)); });
        cv.addEventListener('mousemove', (e) => md && move(pt(e.clientX, e.clientY)));
        window.addEventListener('mouseup', () => { if (md) { md = false; flush(); cur = null; } });
        root.querySelector('#undo').onclick = () => { flush(); strokes.pop(); redraw(); api.send({ undo: 1 }); };
        root.querySelector('#clr').onclick = () => { strokes = []; redraw(); api.send({ clear: 1 }); };
      },
    },
  });
})();
