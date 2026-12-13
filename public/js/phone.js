// Celular = controle. Mostra o que a TV manda e devolve os toques.
(function () {
  const F = window.Festa;
  const $ = (s) => document.querySelector(s);
  const view = $('#view');

  const st = {
    profile: JSON.parse(localStorage.getItem('festa-profile') || 'null') || { name: '', color: F.pick(F.COLORS).id, photo: null },
    code: null, pid: null, token: null, isHost: false,
    lobby: null, screen: null, cleanup: [], inGame: false,
  };
  const socket = io({ transports: ['websocket', 'polling'], autoConnect: true });

  document.addEventListener('touchstart', () => F.unlockAudio(), { once: true });

  // ---------- tela de entrada ----------
  const params = new URLSearchParams(location.search);
  $('#jCode').value = (params.get('r') || localStorage.getItem('festa-last-code') || '').toUpperCase();
  $('#jName').value = st.profile.name || '';
  function renderJoinColors(taken = []) {
    const box = $('#jColors'); box.innerHTML = '';
    for (const c of F.COLORS) {
      const b = F.el(`<button style="background:${c.hex}" class="${st.profile.color === c.id ? 'on' : ''} ${taken.includes(c.id) ? 'taken' : ''}">${st.profile.color === c.id ? '✓' : ''}</button>`);
      b.onclick = () => { st.profile.color = c.id; renderJoinColors(taken); renderJoinAvatar(); };
      box.appendChild(b);
    }
  }
  function renderJoinAvatar() {
    $('#jAvatar').innerHTML = F.avatarHTML({ ...st.profile, name: $('#jName').value || '?' }, 64);
    $('#jNoPhoto').classList.toggle('hidden', !st.profile.photo);
  }
  $('#jName').addEventListener('input', renderJoinAvatar);
  $('#jPhoto').addEventListener('change', (e) => loadPhoto(e.target.files[0], () => renderJoinAvatar()));
  $('#jNoPhoto').onclick = () => { st.profile.photo = null; renderJoinAvatar(); };
  if (!F.MASCOT_IDS.includes(st.profile.mon)) st.profile.mon = F.pick(F.MASCOT_IDS);
  function monPicker(box, cur, onPick, taken = []) {
    box.innerHTML = '';
    for (const m of F.MONS) {
      const tk = taken.includes(m.id);
      const b = F.el(`<button class="${cur === m.id ? 'on' : ''}" ${tk ? 'disabled' : ''} style="background:${F.MON_TYPES[m.t].c}33;border:3px solid ${cur === m.id ? '#fff' : 'transparent'};border-radius:14px;padding:4px;color:#fff;font:inherit;font-size:12px;${tk ? 'opacity:.25' : ''}">${F.monHTML(m.id, 60, 1, 'margin:0 auto')}${m.n}</button>`);
      b.onclick = () => onPick(m.id);
      box.appendChild(b);
    }
  }
  const renderJoinMons = () => monPicker($('#jMons'), st.profile.mon, (id) => { st.profile.mon = id; renderJoinMons(); });
  renderJoinColors(); renderJoinAvatar(); renderJoinMons();

  function loadPhoto(file, done) {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
      st.profile.photo = c.toDataURL('image/jpeg', 0.8);
      URL.revokeObjectURL(url); done && done();
    };
    img.src = url;
  }

  $('#jGo').onclick = () => {
    F.unlockAudio();
    const code = $('#jCode').value.toUpperCase().trim();
    const name = $('#jName').value.trim();
    if (code.length !== 4) return ($('#jErr').textContent = 'Digite o código de 4 letras que aparece na TV');
    if (!name) return ($('#jErr').textContent = 'Coloca seu nome 🙂');
    st.profile.name = name;
    saveProfile();
    join(code);
  };
  function saveProfile() { try { localStorage.setItem('festa-profile', JSON.stringify(st.profile)); } catch (e) {} }

  function join(code) {
    $('#jErr').textContent = '';
    const token = localStorage.getItem('festa-token-' + code);
    socket.emit('p:join', { code, token, profile: st.profile }, (res) => {
      if (res.error) { $('#jErr').textContent = res.error; showPage('join'); return; }
      st.code = res.code; st.pid = res.pid; st.token = res.token;
      localStorage.setItem('festa-token-' + code, res.token);
      localStorage.setItem('festa-last-code', code);
      st.isHost = res.state.hostPid === st.pid;
      showPage('app'); renderTop();
      if (!res.tvOnline) toast('A TV está desconectada…');
      if (!st.inGame) renderLobby();
    });
  }
  socket.on('connect', () => { $('#offline').classList.add('hidden'); if (st.code) join(st.code); });
  socket.on('disconnect', () => $('#offline').classList.remove('hidden'));
  socket.on('p:kicked', (m) => { toast(m); st.code = null; showPage('join'); });
  socket.on('room:tvgone', () => toast('📺 A TV desconectou… esperando voltar'));
  socket.on('room:tvback', () => toast('📺 TV de volta!'));
  socket.on('room:state', (s) => { const was = st.isHost; st.isHost = s.hostPid === st.pid; if (was !== st.isHost) { renderTop(); if (st.isHost) toast('👑 Agora você é o host'); if (!st.inGame) renderLobby(); } });

  function showPage(id) { for (const p of ['join', 'app']) $('#' + p).classList.toggle('hidden', p !== id); }
  const tx = (data) => socket.emit('p:msg', data);
  const sendIn = (d) => tx({ t: 'in', d });

  function renderTop() {
    $('#tAvatar').innerHTML = `<div style="display:flex;align-items:center">${F.avatarHTML(st.profile, 42)}${F.monHTML(st.profile.mon, 44, 1, 'margin-left:-8px')}</div>`;
    $('#tName').textContent = st.profile.name;
    $('#tRole').textContent = (st.isHost ? '👑 Host · ' : '') + 'Sala ' + (st.code || '');
    $('#tEdit').classList.toggle('hidden', st.inGame);
    $('#tHome').classList.toggle('hidden', !(st.isHost && st.inGame));
  }

  // ---------- mensagens da TV ----------
  socket.on('p:msg', (m) => {
    if (!m || !m.t) return;
    if (m.t === 'lobby') {
      st.lobby = m;
      const inGame = m.phase !== 'lobby';
      if (st.inGame && !inGame) { st.inGame = false; st.screen = null; cleanup(); renderTop(); }
      if (!inGame) renderLobby();
    } else if (m.t === 'screen') {
      st.inGame = true; renderTop();
      renderScreen(m);
    } else if (m.t === 'profileFix') {
      if (m.color) { st.profile.color = m.color; toast('Essa cor já era de alguém, trocamos a sua'); }
      if (m.mon) { st.profile.mon = m.mon; toast('Esse mascote já era de alguém, trocamos o seu'); }
      saveProfile(); renderTop();
    } else if (m.t === 'fx') {
      if (m.k === 'vibrate') vibrate(m.ms || 80);
      if (m.k === 'flash') flash(m.color || '#fff');
      if (m.k === 'toast') toast(m.text);
      if (m.k === 'sfx') F.sfx(m.name);
    }
  });

  function vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
  function flash(color) { const f = $('#flash'); f.style.background = color; f.style.opacity = '.55'; setTimeout(() => (f.style.opacity = '0'), 160); }
  let toastT;
  function toast(t) { const el = $('#ptoast'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 2600); }

  // ---------- lobby ----------
  function renderLobby() {
    if (st.inGame) return;
    cleanup();
    const L = st.lobby;
    if (!L) { view.innerHTML = '<div class="waitbox"><div class="e">📺</div><h2>Conectando…</h2></div>'; return; }
    const lob = L.lobby;
    const players = L.players.filter((p) => p.connected);
    const playersHTML = `<div class="plist">${players.map((p) => `<div class="pitem">${F.avatarHTML(p.pid === st.pid ? st.profile : p, 34)}<span>${F.esc(p.name)}${p.pid === L.hostPid ? ' 👑' : ''}</span></div>`).join('')}</div>`;
    if (!st.isHost) {
      const g = lob.game && F.games[lob.game];
      view.innerHTML = `<div class="waitbox"><div class="e">${g ? g.emoji : '🎮'}</div><h2>${lob.mode === 'battle' ? 'Modo batalha ⚔️' : g ? F.esc(g.name) : 'Aguardando o host'}</h2>
        <p>${lob.mode === 'battle' ? 'Vários jogos seguidos. Quem somar mais pontos vence!' : g ? F.esc(g.desc) : 'O host 👑 está escolhendo o jogo.'}</p></div>
        <div class="sec">Na sala</div>${playersHTML}
        ${g || lob.mode === 'battle' ? '<p class="mut center" style="margin-top:22px">Toque em ❓ para ver como jogar.</p>' : ''}`;
      return;
    }
    // host
    const n = L.count;
    const cats = lob.cats || [];
    let html = `<div class="sec">Modo de jogo</div>
      <div class="seg"><button data-mode="single" class="${lob.mode === 'single' ? 'on' : ''}">🎮 Jogo único</button><button data-mode="battle" class="${lob.mode === 'battle' ? 'on' : ''}">⚔️ Batalha</button></div>
      <div class="sec">Categorias ${cats.length ? '' : '(todas)'}</div>
      <div class="chips">${F.CATEGORIES.map((c) => `<button data-cat="${c.id}" class="${cats.includes(c.id) ? 'on' : ''}">${c.emoji} ${c.name}</button>`).join('')}</div>
      <div class="toggle"><div><b>Tutorial antes de cada jogo</b><div class="mut" style="font-size:14px">Bom pra quem nunca jogou</div></div><button class="sw ${lob.tutorial ? 'on' : ''}" id="swTut"></button></div>`;
    if (lob.mode === 'single') {
      html += `<div class="sec">Escolha o jogo · ${n} jogador${n === 1 ? '' : 'es'}</div><div class="glist">`;
      for (const id of F.order) {
        const g = F.games[id];
        if (cats.length && !cats.includes(g.cat)) continue;
        const fits = n >= g.min && n <= g.max;
        const k = F.CATEGORIES.find((x) => x.id === g.cat);
        html += `<button class="gitem ${lob.game === id ? 'on' : ''} ${fits ? '' : 'off'}" data-game="${id}"><div class="e">${g.emoji}</div><div><div class="n">${F.esc(g.name)}</div><div class="m">${k.emoji} ${k.name} · ${g.min}-${g.max} jogadores · ${g.time}</div></div></button>`;
        if (lob.game === id && (g.options || []).length) {
          html += `<div class="opts">${g.options.map((o) => `<div class="opt-row"><div class="l">${F.esc(o.label)}</div><div class="chips">${o.choices.map((c) => `<button data-opt="${o.key}" data-v="${c.v}" class="${lob.opts[o.key] === c.v ? 'on' : ''}">${F.esc(c.label)}</button>`).join('')}</div></div>`).join('')}</div>`;
        }
      }
      html += '</div>';
      const g = lob.game && F.games[lob.game];
      const ok = g && n >= g.min && n <= g.max;
      html += `<div class="sticky-go"><button id="goBtn" class="btn big good" ${ok ? '' : 'disabled'}>${!g ? 'Escolha um jogo' : !ok ? `Precisa de ${g.min}-${g.max} jogadores` : `▶ Começar ${F.esc(g.name)}`}</button></div>`;
    } else {
      const pool = L.battlePool || [];
      const auto = n <= 2 ? 3 : n === 3 ? 4 : 5;
      const cnt = lob.battleN || auto;
      html += `<div class="sec">Quantos jogos na batalha?</div><div class="chips">${[0, 2, 3, 4, 5, 6, 8, 10, 13].map((v) => `<button data-bn="${v}" class="${(lob.battleN || 0) === v ? 'on' : ''}">${v ? v : `Automático (${auto})`}</button>`).join('')}</div>
        ${pool.length && cnt > pool.length ? `<p class="mut" style="font-size:14px;margin:6px 2px">Só tem ${pool.length} jogo(s) nessas categorias, então alguns vão repetir.</p>` : ''}`;
      html += `<div class="sec">Jogos que podem cair (${pool.length})</div><div class="glist">${pool.map((id) => { const g = F.games[id]; return `<div class="gitem"><div class="e">${g.emoji}</div><div><div class="n">${F.esc(g.name)}</div><div class="m">${g.time}</div></div></div>`; }).join('') || '<p class="mut">Nenhum jogo nessas categorias para esse número de jogadores.</p>'}</div>
        <div class="sticky-go"><button id="goBtn" class="btn big good" ${n >= 2 && cnt && pool.length ? '' : 'disabled'}>${n < 2 ? 'Precisa de 2+ jogadores' : `⚔️ Começar batalha (${cnt} jogos)`}</button></div>`;
    }
    html += `<div class="sec">Na sala</div>${playersHTML}`;
    view.innerHTML = html;
    const patch = (p) => tx({ t: 'lobby', patch: p });
    view.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => patch({ mode: b.dataset.mode })));
    view.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => {
      const c = b.dataset.cat; const set = new Set(cats);
      set.has(c) ? set.delete(c) : set.add(c);
      patch({ cats: [...set] });
    }));
    view.querySelectorAll('[data-game]').forEach((b) => (b.onclick = () => patch({ game: b.dataset.game })));
    view.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => {
      const o = F.games[lob.game].options.find((x) => x.key === b.dataset.opt);
      const c = o.choices.find((x) => String(x.v) === b.dataset.v);
      patch({ opt: { key: o.key, v: c.v } });
    }));
    $('#swTut').onclick = () => patch({ tutorial: !lob.tutorial });
    view.querySelectorAll('[data-bn]').forEach((b) => (b.onclick = () => patch({ battleN: +b.dataset.bn })));
    const go = $('#goBtn'); if (go) go.onclick = () => { F.unlockAudio(); tx({ t: 'start' }); vibrate(40); };
  }

  // ---------- telas de jogo ----------
  function cleanup() { for (const fn of st.cleanup) try { fn(); } catch (e) {} st.cleanup = []; }

  function timerBar(sec) {
    if (!sec) return '';
    const id = 'tb' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => { const el = document.getElementById(id); if (el) { el.style.transition = `width ${sec}s linear`; el.style.width = '0%'; } }, 50);
    return `<div class="timerbar"><div id="${id}" style="width:100%"></div></div>`;
  }

  const api = {
    send: sendIn,
    vibrate, toast, flash, timerBar,
    sfx: (n) => F.sfx(n),
    get me() { return st.profile; },
    get pid() { return st.pid; },
    get isHost() { return st.isHost; },
    onCleanup: (fn) => st.cleanup.push(fn),
    esc: F.esc,
  };

  function renderScreen(m) {
    if (st.screen && st.screen.k === m.k) return;
    cleanup();
    st.screen = m;
    view.innerHTML = '';
    const d = m.d || {};
    const fn = m.g ? (F.games[m.g] && F.games[m.g].phone[m.s]) : GENERIC[m.s];
    if (!fn) { view.innerHTML = `<div class="waitbox"><div class="e">👀</div><h2>Olha a TV!</h2></div>`; return; }
    try { fn(view, d, api); } catch (e) { console.error(e); view.innerHTML = `<div class="waitbox"><div class="e">⚠️</div><p>${F.esc(e.message)}</p></div>`; }
  }

  const GENERIC = {
    wait(root, d) {
      root.innerHTML = `<div class="waitbox"><div class="e">${d.emoji || '📺'}</div><h2>${F.esc(d.title || 'Olha a TV!')}</h2><p>${F.esc(d.msg || '')}</p></div>`;
    },
    tutorial(root, d) {
      const g = F.games[d.game];
      root.innerHTML = `<div class="scr-title">${g.emoji} ${F.esc(g.name)}</div><div class="scr-sub">Como jogar</div>
        <ol style="font-size:19px;line-height:1.45;padding-left:24px">${g.howTo.map((s) => `<li style="margin-bottom:8px">${s}</li>`).join('')}</ol>
        ${g.controls ? `<div class="opts"><b>No celular:</b> ${g.controls}</div>` : ''}
        <button class="btn big good" id="okTut">Entendi ✓</button>
        ${d.isHost ? '<button class="btn ghost" id="skipTut" style="width:100%;margin-top:12px">⏩ Começar sem esperar</button>' : ''}`;
      $('#okTut').onclick = (e) => { tx({ t: 'tutReady' }); e.target.disabled = true; e.target.textContent = 'Esperando os outros…'; vibrate(30); };
      if (d.isHost) $('#skipTut').onclick = () => tx({ t: 'skipTut' });
    },
    result(root, d) {
      root.innerHTML = `<div class="result"><div class="e pop">${d.emoji || '🎉'}</div><h2>${F.esc(d.title || '')}</h2><p class="mut">${F.esc(d.msg || '')}</p></div>`;
      if (d.isHost) {
        for (const a of d.actions || []) {
          const b = F.el(`<button class="btn big ${a.t === 'menu' ? 'ghost' : 'good'}">${F.esc(a.label)}</button>`);
          b.onclick = () => { tx({ t: a.t }); vibrate(30); };
          root.appendChild(b);
        }
      } else root.appendChild(F.el('<p class="mut center">O host 👑 decide o próximo passo.</p>'));
    },
    choice(root, d) {
      root.innerHTML = `${d.title ? `<div class="scr-title">${d.title}</div>` : ''}${d.sub ? `<div class="scr-sub">${d.sub}</div>` : ''}${timerBar(d.timer)}<div class="choices ${d.cols === 2 ? 'c2' : ''}"></div>`;
      const box = root.querySelector('.choices');
      for (const o of d.options || []) {
        const b = F.el(`<button class="choice" ${o.disabled ? 'disabled' : ''} style="${o.color ? `background:${o.color};` : ''}${o.dark ? 'color:#1b1b1b;' : ''}">${o.emoji ? `<span class="ce">${o.emoji}</span>` : ''}<span>${o.label}</span>${o.sub ? `<small>${o.sub}</small>` : ''}</button>`);
        b.onclick = () => {
          vibrate(25); sendIn({ v: o.v });
          if (d.once !== false) {
            box.querySelectorAll('button').forEach((x) => (x.disabled = true)); b.disabled = false; b.classList.add('picked');
            if (d.after) root.appendChild(F.el(`<p class="mut center" style="margin-top:16px">${F.esc(d.after)}</p>`));
          }
        };
        box.appendChild(b);
      }
    },
    text(root, d) {
      root.innerHTML = `${d.title ? `<div class="scr-title">${d.title}</div>` : ''}${d.sub ? `<div class="scr-sub">${d.sub}</div>` : ''}${timerBar(d.timer)}
        <input class="inp" id="txIn" maxlength="${d.max || 40}" placeholder="${F.esc(d.placeholder || 'Digite aqui')}" autocomplete="off">
        <button class="btn big" id="txGo">${F.esc(d.button || 'Enviar')}</button><div id="txLog" class="mut center" style="margin-top:10px"></div>`;
      const inp = $('#txIn');
      const go = () => {
        const v = inp.value.trim(); if (!v) return;
        sendIn({ text: v }); vibrate(25);
        if (d.keep) { inp.value = ''; inp.focus(); $('#txLog').textContent = 'Enviado: ' + v; }
        else { inp.disabled = true; $('#txGo').disabled = true; $('#txGo').textContent = 'Enviado ✓'; }
      };
      $('#txGo').onclick = go;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      setTimeout(() => inp.focus(), 100);
    },
    tap(root, d) {
      root.innerHTML = `${d.title ? `<div class="scr-title">${d.title}</div>` : ''}${d.sub ? `<div class="scr-sub">${d.sub}</div>` : ''}<button class="bigtap" style="background:${d.color || 'var(--blue)'}">${d.label || 'TOCA!'}</button>`;
      const b = root.querySelector('.bigtap');
      const h = (e) => { e.preventDefault(); sendIn({ tap: 1 }); if (d.vib !== false) vibrate(15); };
      b.addEventListener('touchstart', h, { passive: false });
      b.addEventListener('mousedown', h);
    },
    joystick(root, d) {
      root.innerHTML = `${d.title ? `<div class="scr-title">${d.title}</div>` : ''}${d.sub ? `<div class="scr-sub">${d.sub}</div>` : ''}
        <div class="joy-wrap"><div class="joy"><div class="knob" style="background:${d.color || 'var(--acc)'}"></div></div>
        <div class="joy-btns">${(d.buttons || []).map((b) => `<button class="btn ${b.cls || ''}" data-b="${b.v}">${b.label}</button>`).join('')}</div></div>`;
      const joy = root.querySelector('.joy'), knob = root.querySelector('.knob');
      let vx = 0, vy = 0, active = null, lastSent = '';
      const R = 130, K = 50;
      const setFrom = (cx, cy) => {
        const r = joy.getBoundingClientRect();
        let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
        const len = Math.hypot(dx, dy), max = R - K;
        if (len > max) { dx *= max / len; dy *= max / len; }
        knob.style.left = 80 + dx + 'px'; knob.style.top = 80 + dy + 'px';
        vx = dx / max; vy = dy / max;
      };
      const reset = () => { vx = vy = 0; knob.style.left = knob.style.top = '80px'; };
      joy.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; active = t.identifier; setFrom(t.clientX, t.clientY); }, { passive: false });
      joy.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === active) setFrom(t.clientX, t.clientY); }, { passive: false });
      const end = (e) => { for (const t of e.changedTouches) if (t.identifier === active) { active = null; reset(); } };
      joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
      let mdown = false;
      joy.addEventListener('mousedown', (e) => { mdown = true; setFrom(e.clientX, e.clientY); });
      window.addEventListener('mousemove', (e) => mdown && setFrom(e.clientX, e.clientY));
      const mup = () => { if (mdown) { mdown = false; reset(); } };
      window.addEventListener('mouseup', mup);
      const iv = setInterval(() => {
        const k = vx.toFixed(2) + ',' + vy.toFixed(2);
        if (k !== lastSent || (vx || vy)) { sendIn({ x: +vx.toFixed(2), y: +vy.toFixed(2) }); lastSent = k; }
      }, 60);
      root.querySelectorAll('[data-b]').forEach((b) => {
        const h = (e) => { e.preventDefault(); sendIn({ b: b.dataset.b }); vibrate(30); };
        b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', h);
      });
      api.onCleanup(() => { clearInterval(iv); window.removeEventListener('mouseup', mup); });
    },
  };
  F.GENERIC = GENERIC;

  // ---------- botões do topo ----------
  function openModal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
  $('#modalClose').onclick = () => $('#modal').classList.add('hidden');
  $('#modal').onclick = (e) => { if (e.target.id === 'modal') $('#modal').classList.add('hidden'); };

  $('#tHelp').onclick = () => {
    let gid = st.screen && st.screen.g;
    if (!gid && st.screen && st.screen.s === 'tutorial') gid = st.screen.d.game;
    if (!gid && st.lobby && st.lobby.lobby.game) gid = st.lobby.lobby.game;
    if (st.inGame && st.lobby && st.lobby.phase !== 'lobby' && !gid) gid = null;
    const g = gid && F.games[gid];
    if (g) openModal(`<h2>${g.emoji} ${F.esc(g.name)}</h2><ol>${g.howTo.map((s) => `<li>${s}</li>`).join('')}</ol>${g.controls ? `<p><b>No celular:</b> ${g.controls}</p>` : ''}`);
    else openModal(`<h2>Como funciona</h2><ol><li>A <b>TV</b> mostra o jogo. O <b>celular</b> é o seu controle.</li><li>O primeiro a entrar é o <b>host 👑</b>: ele escolhe o modo, o jogo e começa.</li><li><b>Jogo único</b>: um jogo só. <b>Batalha</b>: vários jogos seguidos, quem somar mais pontos vence.</li><li>Em qualquer jogo, toque em ❓ para ver as regras.</li></ol>`);
  };

  $('#tEdit').onclick = () => {
    openModal(`<h2>Seu perfil</h2><input class="inp" id="eName" maxlength="14" value="${F.esc(st.profile.name)}"><div class="colors" id="eColors"></div>
      <div class="photo-row"><div id="eAv"></div><label class="btn ghost small">📷 Foto<input id="ePhoto" type="file" accept="image/*" capture="user" hidden></label><button class="btn ghost small" id="eNoPhoto">Sem foto</button></div>
      <div class="mut" style="font-size:14px">Mascote (seu personagem nos jogos)</div><div class="mons" id="eMons"></div>
      <button class="btn good" id="eSave">Salvar</button>`);
    const taken = (st.lobby ? st.lobby.players : []).filter((p) => p.pid !== st.pid).map((p) => p.color);
    const draft = { ...st.profile };
    const rc = () => {
      const box = $('#eColors'); box.innerHTML = '';
      for (const c of F.COLORS) {
        const b = F.el(`<button style="background:${c.hex}" class="${draft.color === c.id ? 'on' : ''} ${taken.includes(c.id) ? 'taken' : ''}" ${taken.includes(c.id) ? 'disabled' : ''}>${draft.color === c.id ? '✓' : ''}</button>`);
        b.onclick = () => { draft.color = c.id; rc(); ra(); }; box.appendChild(b);
      }
    };
    const ra = () => ($('#eAv').innerHTML = F.avatarHTML({ ...draft, name: $('#eName').value || '?' }, 60));
    const takenM = (st.lobby ? st.lobby.players : []).filter((p) => p.pid !== st.pid).map((p) => p.mon);
    const rm = () => monPicker($('#eMons'), draft.mon, (id) => { draft.mon = id; rm(); }, takenM);
    rc(); ra(); rm();
    $('#eName').oninput = ra;
    $('#ePhoto').onchange = (e) => { const keep = st.profile.photo; loadPhoto(e.target.files[0], () => { draft.photo = st.profile.photo; st.profile.photo = keep; ra(); }); };
    $('#eNoPhoto').onclick = () => { draft.photo = null; ra(); };
    $('#eSave').onclick = () => {
      draft.name = $('#eName').value.trim() || st.profile.name;
      st.profile = draft; saveProfile();
      tx({ t: 'profile', ...st.profile });
      renderTop(); $('#modal').classList.add('hidden'); renderLobby();
    };
  };

  $('#tHome').onclick = () => {
    if (confirm('Voltar todo mundo pra sala e escolher outro jogo? A partida atual acaba.')) { tx({ t: 'quit' }); vibrate(40); }
  };

  $('#tMenu').onclick = () => {
    let html = '<h2>Menu</h2>';
    if (st.isHost && st.inGame) html += '<button class="btn bad" id="mQuit">⛔ Encerrar partida e voltar ao menu</button>';
    html += `<button class="btn ghost" id="mSound">${F.audioOn ? '🔇 Desligar sons do celular' : '🔊 Ligar sons do celular'}</button>`;
    html += '<button class="btn ghost" id="mLeave">🚪 Sair da sala</button>';
    openModal(html);
    const q = $('#mQuit'); if (q) q.onclick = () => { if (confirm('Encerrar a partida para todo mundo?')) { tx({ t: 'quit' }); $('#modal').classList.add('hidden'); } };
    $('#mSound').onclick = () => { F.audioOn = !F.audioOn; $('#modal').classList.add('hidden'); };
    $('#mLeave').onclick = () => { if (!confirm('Sair da sala?')) return; socket.emit('p:leave'); localStorage.removeItem('festa-token-' + st.code); st.code = null; st.inGame = false; cleanup(); $('#modal').classList.add('hidden'); showPage('join'); };
  };

  // entra direto se já tem perfil e veio pelo QR
  if (params.get('r') && st.profile.name) { /* deixa a pessoa confirmar nome/cor na primeira tela */ }
})();
