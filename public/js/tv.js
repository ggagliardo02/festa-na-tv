// TV: dona do estado. Roda lobby, tutoriais, jogos e placar.
(function () {
  const F = window.Festa;
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');

  // ---------- escala 1280x720 para qualquer tela ----------
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener('resize', fit); fit();

  $('#soundBtn').onclick = () => { F.unlockAudio(); F.sfx('join'); $('#soundGate').remove(); };
  document.addEventListener('keydown', () => F.unlockAudio(), { once: true });

  // ---------- estado ----------
  const S = {
    code: null, hostPid: null,
    conn: {},             // pid -> conectado?
    players: {},          // pid -> {pid,name,color,photo}
    joinOrder: [],
    phase: 'lobby',
    lobby: { mode: 'single', cats: [], game: null, opts: {}, tutorial: true, battleN: 0 },
    run: null,            // partida atual
  };

  const socket = io({ transports: ['websocket', 'polling'] });
  const send = (to, data) => socket.emit('tv:send', { to, data });

  function createRoom() {
    const saved = JSON.parse(sessionStorage.getItem('festa-tv') || 'null');
    socket.emit('tv:create', saved || {}, (res) => {
      S.code = res.code;
      sessionStorage.setItem('festa-tv', JSON.stringify({ code: res.code, tvToken: res.tvToken }));
      $('#roomCode').textContent = res.code;
      setupJoinUrl();
      applyRoom(res.state);
      broadcastLobby();
      if (S.run) for (const pid of S.run.pids) resendScreen(pid);
    });
  }
  socket.on('connect', () => { $('#disc').classList.add('hidden'); createRoom(); });
  socket.on('disconnect', () => $('#disc').classList.remove('hidden'));

  async function setupJoinUrl() {
    let origin = location.origin;
    if (/^(localhost|127\.|\[::1\])/.test(location.hostname)) {
      try { const info = await (await fetch('/info')).json(); if (info.ips[0]) origin = `http://${info.ips[0]}:${location.port || 80}`; } catch (e) {}
    }
    const url = `${origin}/?r=${S.code}`;
    $('#joinUrl').textContent = origin.replace(/^https?:\/\//, '');
    $('#qr').src = '/qr.svg?d=' + encodeURIComponent(url);
  }

  function applyRoom(st) {
    S.hostPid = st.hostPid;
    const before = { ...S.conn };
    S.conn = {};
    for (const p of st.players) {
      S.conn[p.pid] = p.connected;
      if (!S.joinOrder.includes(p.pid)) S.joinOrder.push(p.pid);
    }
    // quem saiu de vez
    S.joinOrder = S.joinOrder.filter((pid) => pid in S.conn);
    for (const pid of Object.keys(S.players)) if (!(pid in S.conn)) delete S.players[pid];
    for (const pid of Object.keys(S.conn)) {
      if (before[pid] && !S.conn[pid] && S.players[pid]) toast(`📴 ${S.players[pid].name} desconectou`);
      if (S.run && S.run.inst && S.run.inst.connection) S.run.inst.connection(pid, S.conn[pid]);
    }
    renderLobby();
    broadcastLobby();
  }
  socket.on('room:state', applyRoom);

  // ---------- mensagens dos celulares ----------
  socket.on('tv:msg', ({ pid, data }) => {
    if (!data || !data.t) return;
    const isHost = pid === S.hostPid;
    switch (data.t) {
      case 'hello':
        if (data.profile) setProfile(pid, data.profile, true);
        if (S.run && S.run.pids.includes(pid)) resendScreen(pid);
        else if (S.run) sendWaitLate(pid);
        broadcastLobby();
        break;
      case 'profile': setProfile(pid, data); break;
      case 'lobby': if (isHost && S.phase === 'lobby') patchLobby(data.patch || {}); break;
      case 'start': if (isHost && S.phase === 'lobby') startRun(); break;
      case 'tutReady': tutReady(pid); break;
      case 'skipTut': if (isHost) tutDone(); break;
      case 'next': if (isHost) nextAfterScores(); break;
      case 'again': if (isHost && S.phase === 'done') { const g = S.lobby.game; toLobby(); if (g) startRun(); } break;
      case 'menu': if (isHost) toLobby(); break;
      case 'quit': if (isHost && S.run) { toast('O host encerrou a partida'); toLobby(); } break;
      case 'in':
        if (S.run && S.run.inst && S.run.pids.includes(pid) && S.phase === 'game') {
          try { S.run.inst.input(pid, data.d || {}); } catch (e) { console.error(e); }
        }
        break;
    }
  });

  function setProfile(pid, p, quiet) {
    const name = String(p.name || 'Jogador').slice(0, 14).trim() || 'Jogador';
    let color = F.COLORS.some((c) => c.id === p.color) ? p.color : null;
    const taken = Object.values(S.players).filter((x) => x.pid !== pid).map((x) => x.color);
    if (!color || taken.includes(color)) {
      color = (F.COLORS.find((c) => !taken.includes(c.id)) || F.COLORS[0]).id;
      send(pid, { t: 'profileFix', color });
    }
    let mon = F.MASCOT_IDS.includes(p.mon) ? p.mon : null;
    const takenM = Object.values(S.players).filter((x) => x.pid !== pid).map((x) => x.mon);
    if (!mon || takenM.includes(mon)) { mon = F.MASCOT_IDS.find((m) => !takenM.includes(m)) || F.MASCOT_IDS[0]; send(pid, { t: 'profileFix', mon }); }
    const isNew = !S.players[pid];
    S.players[pid] = { pid, name, color, mon, photo: typeof p.photo === 'string' && p.photo.startsWith('data:image') ? p.photo : null };
    if (isNew && !quiet) { F.sfx('join'); toast(`👋 ${name} entrou!`); }
    if (isNew && quiet) F.sfx('join');
    renderLobby();
    broadcastLobby();
  }

  function activePlayers() {
    return S.joinOrder.filter((pid) => S.players[pid] && S.conn[pid]).map((pid) => S.players[pid]);
  }

  // ---------- lobby ----------
  function patchLobby(p) {
    const L = S.lobby;
    if (p.mode === 'single' || p.mode === 'battle') L.mode = p.mode;
    if (Array.isArray(p.cats)) L.cats = p.cats.filter((c) => F.CATEGORIES.some((x) => x.id === c));
    if ('game' in p) { L.game = F.games[p.game] ? p.game : null; L.opts = {}; if (L.game) for (const o of F.games[L.game].options || []) L.opts[o.key] = o.def; }
    if (p.opt && L.game) { const o = (F.games[L.game].options || []).find((x) => x.key === p.opt.key); if (o && o.choices.some((c) => c.v === p.opt.v)) L.opts[o.key] = p.opt.v; }
    if (typeof p.tutorial === 'boolean') L.tutorial = p.tutorial;
    if (p.battleN != null && [0, 2, 3, 4, 5, 6, 8, 10, 13].includes(+p.battleN)) L.battleN = +p.battleN;
    F.sfx('click');
    renderLobby();
    broadcastLobby();
  }

  function battlePool(n) {
    const L = S.lobby;
    return F.order.map((id) => F.games[id]).filter((g) => g.battle !== false && n >= g.min && n <= g.max && (!L.cats.length || L.cats.includes(g.cat)));
  }

  function broadcastLobby() {
    const list = activePlayers();
    send('all', {
      t: 'lobby',
      phase: S.phase,
      lobby: S.lobby,
      hostPid: S.hostPid,
      players: S.joinOrder.filter((pid) => S.players[pid]).map((pid) => ({ ...S.players[pid], photo: null, hasPhoto: !!S.players[pid].photo, connected: !!S.conn[pid] })),
      count: list.length,
      battlePool: battlePool(list.length).map((g) => g.id),
    });
  }

  function renderLobby() {
    const list = S.joinOrder.filter((pid) => S.players[pid]).map((pid) => S.players[pid]);
    const slots = $('#slots'); slots.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const p = list[i];
      if (p) {
        const on = S.conn[p.pid];
        slots.appendChild(F.el(`<div class="slot on ${on ? '' : 'off'} pop" style="--c:${F.colorHex(p.color)}">
          ${p.pid === S.hostPid ? '<div class="crown">👑</div>' : ''}
          ${F.avatarHTML(p, 60)}
          <div style="flex:1;min-width:0"><div class="nm">${F.esc(p.name)}</div><div class="st">${p.pid === S.hostPid ? 'Host' : on ? 'Pronto' : 'Desconectado'}</div></div>${F.monHTML(p.mon, 64)}</div>`));
      } else {
        slots.appendChild(F.el(`<div class="slot"><div class="avatar" style="width:60px;height:60px;border-color:#33407e;background:transparent;color:#33407e">+</div><div class="st">Jogador ${i + 1}</div></div>`));
      }
    }
    const n = activePlayers().length;
    const L = S.lobby;
    $('#lbHint').innerHTML = n === 0 ? 'O primeiro a entrar vira o <b>host</b> 👑 e escolhe o jogo.'
      : n === 1 ? 'Chame mais gente! Os jogos são de <b>2 a 4</b> jogadores.'
      : `${n} jogadores prontos. O host 👑 escolhe no celular.`;
    $('#modeTag').textContent = L.mode === 'battle' ? '⚔️ Modo batalha' : '🎮 Jogo único';
    $('#catTags').innerHTML = (L.cats.length ? L.cats : []).map((c) => { const k = F.CATEGORIES.find((x) => x.id === c); return `<span class="cat-tag">${k.emoji} ${k.name}</span>`; }).join('') || '<span class="cat-tag">Todas as categorias</span>';
    const pool = battlePool(n).map((g) => g.id);
    const cat = $('#catalog'); cat.innerHTML = '';
    for (const id of F.order) {
      const g = F.games[id];
      const inCat = !L.cats.length || L.cats.includes(g.cat);
      const fits = n === 0 || (n >= g.min && n <= g.max);
      const k = F.CATEGORIES.find((x) => x.id === g.cat);
      const cls = ['gcard'];
      if (L.mode === 'single' && L.game === id) cls.push('sel');
      if (!inCat || !fits) cls.push('dim');
      if (L.mode === 'battle' && pool.includes(id)) cls.push('inbattle');
      cat.appendChild(F.el(`<div class="${cls.join(' ')}"><div class="ge">${g.emoji}</div><div class="gn">${F.esc(g.name)}</div><div class="gm">${k.emoji} ${k.name} · ${g.min}-${g.max} 👤 · ${g.time}</div></div>`));
    }
    const si = $('#selInfo');
    if (L.mode === 'battle') {
      const cnt = battleCount(n);
      si.innerHTML = `<h3>⚔️ Modo batalha</h3>${n < 2 ? 'Precisa de pelo menos 2 jogadores.' : `Serão <b>${cnt} jogos</b> sorteados entre os ${pool.length} destacados. Quem somar mais pontos vence!`}`;
    } else if (L.game) {
      const g = F.games[L.game];
      const opts = (g.options || []).map((o) => `${o.label}: <b>${o.choices.find((c) => c.v === L.opts[o.key]).label}</b>`).join(' · ');
      si.innerHTML = `<h3>${g.emoji} ${F.esc(g.name)}</h3>${F.esc(g.desc)}${opts ? `<div class="mut" style="margin-top:6px">${opts}</div>` : ''}`;
    } else {
      si.innerHTML = '<h3>Escolha um jogo</h3><span class="mut">O host escolhe pelo celular. Dá pra filtrar por categoria.</span>';
    }
  }

  // ---------- partidas ----------
  function battleCount(n) { return S.lobby.battleN || (n <= 2 ? 3 : n === 3 ? 4 : 5); }

  function startRun() {
    const plist = activePlayers();
    const n = plist.length;
    const L = S.lobby;
    let playlist;
    if (L.mode === 'battle') {
      const pool = F.shuffle(battlePool(n));
      if (n < 2 || !pool.length) return toast('Precisa de 2+ jogadores e jogos nas categorias escolhidas');
      const want = battleCount(n); const list2 = [];
      while (list2.length < want) { const round = F.shuffle(pool); if (list2.length && round[0] === list2[list2.length - 1] && round.length > 1) round.push(round.shift()); list2.push(...round); }
      playlist = list2.slice(0, want).map((g) => ({ id: g.id, opts: defaultsFor(g, true) }));
    } else {
      const g = F.games[L.game];
      if (!g) return toast('O host precisa escolher um jogo');
      if (n < g.min || n > g.max) return toast(`${g.name} é para ${g.min} a ${g.max} jogadores`);
      playlist = [{ id: g.id, opts: { ...L.opts } }];
    }
    S.run = { pids: plist.map((p) => p.pid), playlist, idx: -1, total: Object.fromEntries(plist.map((p) => [p.pid, 0])), inst: null, last: {}, mode: L.mode };
    for (const pid of Object.keys(S.conn)) if (!S.run.pids.includes(pid)) sendWaitLate(pid);
    nextGame();
  }
  function defaultsFor(g, battle) {
    const o = {};
    for (const x of g.options || []) o[x.key] = battle && x.battle !== undefined ? x.battle : x.def;
    return o;
  }

  function nextGame() {
    const R = S.run;
    R.idx++;
    if (R.idx >= R.playlist.length) return finalScreen();
    const item = R.playlist[R.idx];
    if (S.lobby.tutorial) showTutorial(item.id);
    else launch();
  }

  // ----- tutorial -----
  function showTutorial(id) {
    const g = F.games[id];
    S.phase = 'tutorial';
    S.run.ready = {};
    show('tutorial');
    $('#tutEmoji').textContent = g.emoji;
    $('#tutTitle').textContent = g.name;
    $('#tutKicker').textContent = S.run.mode === 'battle' ? `Jogo ${S.run.idx + 1} de ${S.run.playlist.length} · Como jogar` : 'Como jogar';
    $('#tutSteps').innerHTML = g.howTo.map((s, i) => `<li style="animation-delay:${i * 0.12}s">${s}</li>`).join('');
    renderTutReady();
    for (const pid of S.run.pids) sendScreen(pid, null, 'tutorial', { game: id, isHost: pid === S.hostPid });
    broadcastLobby();
  }
  function renderTutReady() {
    $('#tutReady').innerHTML = S.run.pids.map((pid) => {
      const p = S.players[pid]; if (!p) return '';
      return `<div class="r">${F.avatarHTML(p, 70)}${S.run.ready[pid] ? '<span class="ok pop">✅</span>' : ''}<span>${F.esc(p.name)}</span></div>`;
    }).join('');
  }
  function tutReady(pid) {
    if (S.phase !== 'tutorial' || !S.run.pids.includes(pid)) return;
    S.run.ready[pid] = true; F.sfx('ready');
    renderTutReady();
    if (S.run.pids.every((x) => S.run.ready[x] || !S.conn[x])) setTimeout(tutDone, 600);
  }
  function tutDone() { if (S.phase === 'tutorial') launch(); }

  // ----- jogo -----
  async function launch() {
    const R = S.run;
    const item = R.playlist[R.idx];
    const g = F.games[item.id];
    S.phase = 'countdown';
    show('game');
    const gameEl = $('#game'); gameEl.innerHTML = '';
    for (const pid of R.pids) sendScreen(pid, null, 'wait', { emoji: g.emoji, title: g.name, msg: 'Prepare-se…' });
    broadcastLobby();
    await countdown();
    if (S.run !== R) return;
    S.phase = 'game';
    const ctx = makeCtx(R, g, item.opts, gameEl);
    R.ctx = ctx;
    try { R.inst = g.create(ctx); R.inst.start(); } catch (e) { console.error(e); toast('Erro no jogo: ' + e.message); }
  }

  function countdown() {
    return new Promise((res) => {
      const el = $('#countdown'); el.classList.remove('hidden');
      let n = 3;
      const tick = () => {
        if (n === 0) { el.innerHTML = '<span class="pop" style="color:var(--acc)">JÁ!</span>'; F.sfx('go'); setTimeout(() => { el.classList.add('hidden'); res(); }, 600); return; }
        el.innerHTML = `<span class="pop">${n}</span>`; F.sfx('tick'); n--; setTimeout(tick, 800);
      };
      tick();
    });
  }

  function makeCtx(R, g, opts, root) {
    const timers = new Set();
    let rafId = null;
    const ctx = {
      game: g, opts, root, battle: R.mode === 'battle',
      players: R.pids.map((pid) => S.players[pid]).filter(Boolean),
      get hostPid() { return S.hostPid; },
      connected: (pid) => !!S.conn[pid],
      p: (pid) => S.players[pid],
      col: (pid) => F.colorHex((S.players[pid] || {}).color),
      avatar: (pid, size, extra) => F.avatarHTML(S.players[pid], size, extra),
      mon: (pid) => (S.players[pid] || {}).mon,
      monHTML: (pid, size, face, extra) => F.monHTML((S.players[pid] || {}).mon, size, face, extra),
      send: (pid, screen, data, own = true) => sendScreen(pid, own ? g.id : null, screen, data || {}),
      sendAll: (screen, data, own = true) => R.pids.forEach((pid) => sendScreen(pid, own ? g.id : null, screen, data || {})),
      wait: (pid, title, msg, emoji) => sendScreen(pid, null, 'wait', { title, msg, emoji }),
      fx: (pid, k, extra) => {
        const d = { t: 'fx', k, ...(extra || {}) };
        if (pid === 'all') R.pids.forEach((x) => send(x, d)); else send(pid, d);
      },
      sfx: F.sfx,
      after: (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (S.run === R && R.ctx === ctx) fn(); }, ms); timers.add(id); return id; },
      every: (ms, fn) => { const id = setInterval(() => { if (S.run === R && R.ctx === ctx) fn(); }, ms); timers.add(id); return id; },
      clear: (id) => { clearTimeout(id); clearInterval(id); timers.delete(id); },
      loop: (fn) => {
        let last = performance.now();
        const step = (t) => { if (S.run !== R || R.ctx !== ctx) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t); rafId = requestAnimationFrame(step); };
        rafId = requestAnimationFrame(step);
      },
      stopLoop: () => { if (rafId) cancelAnimationFrame(rafId); rafId = null; },
      banner, toast, confetti, shake, floaty,
      chips: (opts2 = {}) => R.pids.map((pid) => {
        const p = S.players[pid]; if (!p) return '';
        const v = opts2.value ? opts2.value(pid) : '';
        const cls = ['chip']; if (opts2.turn === pid) cls.push('turn'); if (opts2.out && opts2.out(pid)) cls.push('out');
        return `<div class="${cls.join(' ')}" style="--c:${F.colorHex(p.color)}">${F.avatarHTML(p, 36)}<span>${F.esc(p.name)}</span>${v !== '' ? `<b style="margin-left:6px">${v}</b>` : ''}</div>`;
      }).join(''),
      end: (scores, info) => {
        if (R.ctx !== ctx || ctx.ended) return;
        ctx.ended = true;
        ctx.dispose();
        gameResults(scores, info || {});
      },
      dispose: () => {
        for (const id of timers) { clearTimeout(id); clearInterval(id); }
        timers.clear();
        ctx.stopLoop();
        try { R.inst && R.inst.destroy && R.inst.destroy(); } catch (e) {}
      },
    };
    return ctx;
  }

  function sendScreen(pid, g, s, d) {
    const msg = { t: 'screen', g, s, d, k: Math.random().toString(36).slice(2) };
    if (S.run) S.run.last[pid] = msg;
    send(pid, msg);
  }
  function resendScreen(pid) { if (S.run && S.run.last[pid]) send(pid, S.run.last[pid]); }
  function sendWaitLate(pid) { send(pid, { t: 'screen', g: null, s: 'wait', d: { emoji: '⏳', title: 'Partida em andamento', msg: 'Você entra na próxima! Fica de olho na TV.' } }); }

  // ----- resultado de um jogo -----
  function rankOf(scores, pids) {
    const sorted = pids.slice().sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
    const pos = {}; let lastV = null, lastP = 0;
    sorted.forEach((pid, i) => { const v = scores[pid] || 0; if (v !== lastV) { lastP = i + 1; lastV = v; } pos[pid] = lastP; });
    return { sorted, pos };
  }
  const BATTLE_PTS = { 2: [3, 0], 3: [4, 2, 0], 4: [5, 3, 1, 0] };

  function gameResults(scores, info) {
    const R = S.run;
    const g = F.games[R.playlist[R.idx].id];
    S.phase = 'scores';
    const { sorted, pos } = rankOf(scores, R.pids);
    const earned = {};
    if (R.mode === 'battle') {
      const tbl = BATTLE_PTS[R.pids.length] || BATTLE_PTS[4];
      for (const pid of R.pids) { earned[pid] = tbl[pos[pid] - 1] || 0; R.total[pid] += earned[pid]; }
    }
    const winner = sorted.filter((pid) => pos[pid] === 1);
    F.sfx('win'); confetti();
    const el = $('#scores');
    const maxV = Math.max(1, ...R.pids.map((p) => Math.abs(scores[p] || 0)));
    el.innerHTML = `<h1>${g.emoji} ${winner.map((p) => F.esc(S.players[p] ? S.players[p].name : '?')).join(' e ')} ${winner.length > 1 ? 'empataram!' : 'venceu!'}</h1>
      <div class="sub">${F.esc(g.name)}${R.mode === 'battle' ? ` · jogo ${R.idx + 1} de ${R.playlist.length}` : ''}</div>
      <div class="rank-list">${sorted.map((pid, i) => {
        const p = S.players[pid]; if (!p) return '';
        const lbl = info.labels && info.labels[pid] != null ? info.labels[pid] : `${scores[pid] || 0} pts`;
        return `<div class="rank-row" style="--c:${F.colorHex(p.color)};animation-delay:${i * 0.12}s"><div class="pos">${['🥇', '🥈', '🥉', '4º'][pos[pid] - 1]}</div>${F.avatarHTML(p, 56)}<div class="nm">${F.esc(p.name)}</div>
        <div class="barwrap"><div class="bar" style="width:${Math.max(4, (Math.abs(scores[pid] || 0) / maxV) * 100)}%"></div></div><div class="pts">${F.esc(lbl)}${R.mode === 'battle' ? `<span class="plus">+${earned[pid]}</span>` : ''}</div></div>`;
      }).join('')}</div>
      <div class="next-hint">${R.mode === 'battle' ? (R.idx + 1 < R.playlist.length ? 'O host aperta <b>Próximo</b> para ver o placar geral' : 'O host aperta <b>Próximo</b> para o resultado final') : 'O host escolhe: <b>jogar de novo</b> ou <b>voltar ao menu</b>'}</div>`;
    show('scores');
    for (const pid of R.pids) {
      const mine = pos[pid];
      sendScreen(pid, null, 'result', {
        emoji: mine === 1 ? '🏆' : ['', '', '🥈', '🥉', '🙂'][mine] || '🙂',
        title: mine === 1 ? 'Você venceu!' : `Você ficou em ${mine}º`,
        msg: R.mode === 'battle' ? `+${earned[pid]} pontos na batalha` : '',
        isHost: pid === S.hostPid,
        actions: R.mode === 'battle' ? [{ t: 'next', label: 'Próximo ▶' }] : [{ t: 'again', label: '🔁 Jogar de novo' }, { t: 'menu', label: '🏠 Menu' }],
      });
    }
    if (R.mode === 'single') S.phase = 'done';
    R.stage = 'gameResult';
    broadcastLobby();
  }

  function nextAfterScores() {
    const R = S.run; if (!R) return;
    if (R.mode !== 'battle') return;
    if (R.stage === 'gameResult') {
      if (R.idx + 1 >= R.playlist.length) return finalScreen();
      return battleBoard();
    }
    if (R.stage === 'board') return nextGame();
    if (R.stage === 'final') return toLobby();
  }

  function battleBoard() {
    const R = S.run;
    R.stage = 'board';
    const { sorted, pos } = rankOf(R.total, R.pids);
    const maxV = Math.max(1, ...Object.values(R.total));
    const nextG = F.games[R.playlist[R.idx + 1].id];
    $('#scores').innerHTML = `<h1>⚔️ Placar da batalha</h1><div class="sub">Próximo: ${nextG.emoji} <b>${F.esc(nextG.name)}</b> · faltam ${R.playlist.length - R.idx - 1} jogo(s)</div>
      <div class="rank-list">${sorted.map((pid, i) => { const p = S.players[pid]; if (!p) return ''; return `<div class="rank-row" style="--c:${F.colorHex(p.color)};animation-delay:${i * 0.1}s"><div class="pos">${pos[pid]}º</div>${F.avatarHTML(p, 56)}<div class="nm">${F.esc(p.name)}</div><div class="barwrap"><div class="bar" style="width:${Math.max(4, (R.total[pid] / maxV) * 100)}%"></div></div><div class="pts">${R.total[pid]} pts</div></div>`; }).join('')}</div>
      <div class="next-hint">O host aperta <b>Próximo</b> no celular</div>`;
    show('scores');
    for (const pid of R.pids) sendScreen(pid, null, 'result', { emoji: '⚔️', title: `Você está em ${pos[pid]}º`, msg: `${R.total[pid]} pontos`, isHost: pid === S.hostPid, actions: [{ t: 'next', label: `Próximo: ${nextG.name} ▶` }] });
  }

  function finalScreen() {
    const R = S.run;
    if (R.mode !== 'battle') return toLobby();
    R.stage = 'final'; S.phase = 'done';
    const { sorted, pos } = rankOf(R.total, R.pids);
    const order = [sorted[1], sorted[0], sorted[2], sorted[3]].filter(Boolean);
    const h = { 1: 300, 2: 210, 3: 150, 4: 100 };
    const colors = { 1: '#ffc93d', 2: '#d9e1ff', 3: '#ff9d5c', 4: '#6b7bbd' };
    $('#scores').innerHTML = `<h1>🏆 Campeão da batalha!</h1><div class="sub">${R.playlist.map((x) => F.games[x.id].emoji).join(' ')}</div>
      <div class="podium">${order.map((pid, i) => { const p = S.players[pid]; if (!p) return ''; const ps = pos[pid]; return `<div class="pod" style="animation-delay:${0.3 + i * 0.25}s">${ps === 1 ? '<div style="font-size:50px">👑</div>' : ''}${F.avatarHTML(p, ps === 1 ? 110 : 80)}<div class="nm">${F.esc(p.name)}</div><div class="pt">${R.total[pid]} pts</div><div class="blk" style="height:${h[ps]}px;background:${colors[ps]}">${ps}º</div></div>`; }).join('')}</div>`;
    show('scores');
    F.sfx('win'); confetti(); setTimeout(confetti, 900); setTimeout(confetti, 1800);
    for (const pid of R.pids) sendScreen(pid, null, 'result', { emoji: pos[pid] === 1 ? '👑' : '🎉', title: pos[pid] === 1 ? 'CAMPEÃO!' : `${pos[pid]}º lugar`, msg: `${R.total[pid]} pontos na batalha`, isHost: pid === S.hostPid, actions: [{ t: 'menu', label: '🏠 Voltar ao menu' }] });
  }

  function toLobby() {
    if (S.run && S.run.ctx && !S.run.ctx.ended) S.run.ctx.dispose();
    S.run = null; S.phase = 'lobby';
    $('#countdown').classList.add('hidden');
    show('lobby');
    renderLobby();
    broadcastLobby();
  }

  function show(id) {
    for (const s of ['lobby', 'tutorial', 'game', 'scores']) $('#' + s).classList.toggle('hidden', s !== id);
    if (id !== 'game') $('#game').innerHTML = '';
  }

  // ---------- efeitos ----------
  let bannerT = null;
  function banner(html, color, ms = 1800) {
    const b = $('#banner');
    b.innerHTML = html; b.style.color = color || '#fff';
    b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }
  function toast(txt) {
    const t = F.el(`<div class="toast">${F.esc(txt)}</div>`);
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3200);
  }
  function shake() { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
  function floaty(x, y, txt, color) {
    const f = F.el(`<div class="floaty" style="left:${x}px;top:${y}px;color:${color || '#fff'}">${F.esc(txt)}</div>`);
    stage.appendChild(f); setTimeout(() => f.remove(), 1400);
  }
  const cvs = $('#confetti'), cx = cvs.getContext('2d');
  let parts = [], confRunning = false;
  function confetti(x = 640, y = 260, n = 140) {
    const cols = ['#ffc93d', '#ff4d5e', '#3d8bff', '#2fd27a', '#ff6fcf', '#a66bff'];
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: F.rand(-9, 9), vy: F.rand(-14, -3), r: F.rand(5, 10), c: F.pick(cols), a: F.rand(0, 6), va: F.rand(-0.3, 0.3), life: F.rand(80, 140) });
    if (!confRunning) { confRunning = true; requestAnimationFrame(confStep); }
  }
  function confStep() {
    cx.clearRect(0, 0, 1280, 720);
    parts = parts.filter((p) => p.life-- > 0 && p.y < 760);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore();
    }
    if (parts.length) requestAnimationFrame(confStep); else { confRunning = false; cx.clearRect(0, 0, 1280, 720); }
  }

  F.tv = { S, toast, banner };
  renderLobby();
})();
