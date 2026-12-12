// Arena Monstrix — batalha 2D de monstrinhos por turnos (todos contra todos)
(function () {
  const TYPES = {
    fogo: { n: 'Fogo', e: '🔥', c: '#ff7a2f' }, agua: { n: 'Água', e: '💧', c: '#3d9bff' }, planta: { n: 'Planta', e: '🌿', c: '#3fc45a' },
    eletrico: { n: 'Elétrico', e: '⚡', c: '#ffd23d' }, pedra: { n: 'Pedra', e: '🪨', c: '#a08b6c' }, vento: { n: 'Vento', e: '🌪️', c: '#9fe6dd' },
    gelo: { n: 'Gelo', e: '❄️', c: '#a8e4ff' }, sombra: { n: 'Sombra', e: '🌑', c: '#9b6bff' }, neutro: { n: 'Normal', e: '⭐', c: '#d8d8e8' },
  };
  const STRONG = { fogo: ['planta', 'gelo'], agua: ['fogo', 'pedra'], planta: ['agua', 'pedra'], eletrico: ['agua', 'vento'], pedra: ['fogo', 'eletrico'], vento: ['planta', 'sombra'], gelo: ['planta', 'vento'], sombra: ['gelo', 'eletrico'] };
  const mult = (a, d) => (a === 'neutro' ? 1 : (STRONG[a] || []).includes(d) ? 1.5 : (STRONG[d] || []).includes(a) ? 0.67 : 1);

  // golpes: k = atk | heal | guard | buff ; cd = recarga em turnos
  const MONS = [
    { id: 'fagulho', n: 'Fagulho', t: 'fogo', body: '#ff8a3d', belly: '#ffe3b8', dark: '#c4521a', hp: 105, atk: 62, def: 48, spd: 70, look: 'fox',
      moves: [{ n: 'Mordida', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Brasa', t: 'fogo', p: 60, a: 95, k: 'atk' }, { n: 'Cauda Vulcão', t: 'fogo', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Chama Interior', t: 'fogo', k: 'buff', cd: 3 }] },
    { id: 'pingua', n: 'Pinguá', t: 'agua', body: '#3d7bff', belly: '#ffffff', dark: '#1d3f99', hp: 120, atk: 52, def: 58, spd: 55, look: 'penguin',
      moves: [{ n: 'Bicada', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Jato d\'Água', t: 'agua', p: 60, a: 95, k: 'atk' }, { n: 'Tsunami', t: 'agua', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Bolha Escudo', t: 'agua', k: 'guard', cd: 2 }] },
    { id: 'brotinho', n: 'Brotinho', t: 'planta', body: '#4ccf6a', belly: '#d8ffc9', dark: '#22823a', hp: 125, atk: 50, def: 60, spd: 50, look: 'frog',
      moves: [{ n: 'Cabeçada', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Folha Navalha', t: 'planta', p: 60, a: 95, k: 'atk' }, { n: 'Raiz Gigante', t: 'planta', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Fotossíntese', t: 'planta', k: 'heal', cd: 3 }] },
    { id: 'zapurico', n: 'Zapuriço', t: 'eletrico', body: '#ffd23d', belly: '#fff6c8', dark: '#b88a00', hp: 95, atk: 64, def: 44, spd: 85, look: 'hedgehog',
      moves: [{ n: 'Arranhão', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Choquinho', t: 'eletrico', p: 60, a: 95, k: 'atk' }, { n: 'Raio Trovão', t: 'eletrico', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Turbo', t: 'eletrico', k: 'buff', cd: 3 }] },
    { id: 'pedrugo', n: 'Pedrugo', t: 'pedra', body: '#9c8f80', belly: '#d9cfc2', dark: '#5e544a', hp: 135, atk: 56, def: 70, spd: 35, look: 'rock',
      moves: [{ n: 'Pancada', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Pedrada', t: 'pedra', p: 60, a: 95, k: 'atk' }, { n: 'Avalanche', t: 'pedra', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Casca Dura', t: 'pedra', k: 'guard', cd: 2 }] },
    { id: 'ventania', n: 'Ventania', t: 'vento', body: '#8fdccf', belly: '#f0fffb', dark: '#3f9a8c', hp: 100, atk: 58, def: 50, spd: 80, look: 'owl',
      moves: [{ n: 'Asa Rápida', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Rajada', t: 'vento', p: 60, a: 95, k: 'atk' }, { n: 'Furacão', t: 'vento', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Pena Curativa', t: 'vento', k: 'heal', cd: 3 }] },
    { id: 'gelinho', n: 'Gelinho', t: 'gelo', body: '#bfe9ff', belly: '#ffffff', dark: '#5aa8d6', hp: 115, atk: 56, def: 56, spd: 58, look: 'seal',
      moves: [{ n: 'Barrigada', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Floco Cortante', t: 'gelo', p: 60, a: 95, k: 'atk' }, { n: 'Nevasca', t: 'gelo', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Iglu', t: 'gelo', k: 'guard', cd: 2 }] },
    { id: 'sombrio', n: 'Sombrio', t: 'sombra', body: '#6b4bd6', belly: '#b9a3ff', dark: '#3a2483', hp: 100, atk: 66, def: 46, spd: 72, look: 'ghostcat',
      moves: [{ n: 'Susto', t: 'neutro', p: 40, a: 100, k: 'atk' }, { n: 'Bola Sombria', t: 'sombra', p: 60, a: 95, k: 'atk' }, { n: 'Pesadelo', t: 'sombra', p: 95, a: 80, k: 'atk', cd: 2 }, { n: 'Sumir', t: 'sombra', k: 'guard', cd: 2 }] },
  ];
  const MON = Object.fromEntries(MONS.map((m) => [m.id, m]));
  const KIND_TXT = { heal: 'Cura 35% da vida', guard: 'Defende quase tudo nesse turno', buff: 'Ataque +50% por 2 turnos' };

  // ---------- desenho dos monstrinhos (vetorial, funciona na TV e no celular) ----------
  function drawMon(g, id, x, y, size, t, o = {}) {
    const m = MON[id]; if (!m) return;
    const face = o.face || 1, u = size / 100;
    const bob = Math.sin(t * 3 + (o.seed || 0)) * 2.5;
    const blink = (Math.sin(t * 0.9 + (o.seed || 0) * 3) > 0.985);
    const OL = '#1b1530';
    g.save();
    g.translate(x, y); g.scale(face * u, u);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 0, 40, 9, 0, 0, 7); g.fill();
    g.translate(0, -42 + bob + (o.dy || 0));
    if (o.squash) g.scale(1 + o.squash, 1 - o.squash);
    g.lineWidth = 3.5; g.strokeStyle = OL; g.lineJoin = 'round';
    const fs = (fill) => { g.fillStyle = fill; g.fill(); g.stroke(); };
    const L = m.look;
    // atrás do corpo
    if (L === 'fox') { // cauda de fogo
      const fl = Math.sin(t * 10) * 3;
      g.beginPath(); g.moveTo(-24, 10); g.quadraticCurveTo(-60, 8, -58 + fl, -30); g.quadraticCurveTo(-48, -14, -44, -36 - fl); g.quadraticCurveTo(-36, -10, -18, -4); g.closePath(); fs('#ffb13d');
      g.beginPath(); g.moveTo(-26, 6); g.quadraticCurveTo(-48, 2, -48 + fl, -18); g.quadraticCurveTo(-36, -8, -22, -2); g.closePath(); g.fillStyle = '#fff07a'; g.fill();
    }
    if (L === 'hedgehog') { // espinhos
      for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42; g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a - 0.05) * 50, Math.sin(a - 0.05) * 50); g.lineTo(Math.cos(a + 0.3) * 30, Math.sin(a + 0.3) * 30); g.closePath(); fs(m.dark); }
      g.beginPath(); g.moveTo(-32, 8); g.lineTo(-52, -6); g.lineTo(-44, 0); g.lineTo(-60, -18); g.lineTo(-38, -6); g.lineTo(-44, -12); g.lineTo(-28, 0); g.closePath(); fs('#fff07a');
    }
    if (L === 'rock') for (let i = 0; i < 4; i++) { const xx = -26 + i * 15; g.beginPath(); g.moveTo(xx - 9, -22 + Math.abs(i - 1.5) * 4); g.lineTo(xx, -44 + Math.abs(i - 1.5) * 6); g.lineTo(xx + 9, -22 + Math.abs(i - 1.5) * 4); g.closePath(); fs(m.dark); }
    if (L === 'owl' || L === 'penguin') { const fl = Math.sin(t * (L === 'owl' ? 8 : 4)) * 8; g.save(); g.translate(-22, 2); g.rotate(-0.5 + fl * 0.03); g.beginPath(); g.ellipse(-12, 0, 20, 11, 0, 0, 7); fs(m.dark); g.restore(); }
    // corpo
    g.beginPath();
    if (L === 'ghostcat') { g.moveTo(-34, 4); g.bezierCurveTo(-34, -46, 34, -46, 34, 4); g.lineTo(34, 26); for (let i = 0; i < 4; i++) g.quadraticCurveTo(34 - i * 17 - 8.5, 42 + Math.sin(t * 5 + i) * 4, 34 - (i + 1) * 17, 26); g.closePath(); }
    else if (L === 'penguin') g.ellipse(0, 2, 30, 38, 0, 0, 7);
    else if (L === 'rock') g.ellipse(0, 6, 40, 30, 0, 0, 7);
    else if (L === 'seal') g.ellipse(0, 8, 40, 28, 0, 0, 7);
    else g.ellipse(0, 2, 36, 33, 0, 0, 7);
    fs(m.body);
    // barriga
    g.beginPath();
    if (L === 'penguin') g.ellipse(8, 8, 20, 28, 0, 0, 7); else if (L === 'ghostcat') g.ellipse(6, 4, 16, 16, 0, 0, 7); else g.ellipse(8, 12, 22, 17, 0, 0, 7);
    g.fillStyle = m.belly; g.fill();
    // pés
    if (L !== 'ghostcat') { for (const fx of [-14, 14]) { g.beginPath(); g.ellipse(fx, 32, 11, 6, 0, 0, 7); fs(m.dark); } }
    // orelhas / topo
    if (L === 'fox' || L === 'ghostcat') { for (const ex of [-6, 20]) { g.beginPath(); g.moveTo(ex - 12, -24); g.lineTo(ex - 2, -54); g.lineTo(ex + 10, -22); g.closePath(); fs(m.body); g.beginPath(); g.moveTo(ex - 6, -27); g.lineTo(ex - 1, -44); g.lineTo(ex + 5, -26); g.closePath(); g.fillStyle = L === 'fox' ? '#3a2018' : m.belly; g.fill(); } }
    if (L === 'hedgehog') { g.beginPath(); g.moveTo(4, -28); g.lineTo(14, -38); g.lineTo(10, -30); g.lineTo(22, -36); g.lineTo(14, -24); g.closePath(); fs('#3a2a00'); }
    if (L === 'frog') { g.beginPath(); g.moveTo(4, -30); g.quadraticCurveTo(0, -48, 8, -56); g.stroke(); g.beginPath(); g.ellipse(-6, -56, 14, 7, -0.5, 0, 7); fs('#7be36a'); g.beginPath(); g.ellipse(20, -58, 13, 6, 0.5, 0, 7); fs('#7be36a'); }
    if (L === 'owl') { for (const ex of [-4, 24]) { g.beginPath(); g.moveTo(ex - 8, -26); g.lineTo(ex, -46); g.lineTo(ex + 8, -26); g.closePath(); fs(m.dark); } }
    if (L === 'seal') { g.save(); g.translate(8, -28); for (let i = 0; i < 3; i++) { g.rotate((i - 1) * 0.6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-5, -10); g.lineTo(0, -24); g.lineTo(5, -10); g.closePath(); fs('#eaffff'); g.rotate(-(i - 1) * 0.6); } g.restore(); }
    // olhos
    const eyeY = L === 'rock' ? -2 : L === 'seal' ? -6 : -10;
    for (const ex of [6, 22]) {
      g.save(); g.translate(ex, eyeY);
      if (blink) { g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); }
      else if (o.hurt) { g.beginPath(); g.moveTo(-5, -5); g.lineTo(5, 5); g.moveTo(5, -5); g.lineTo(-5, 5); g.stroke(); }
      else {
        if (L === 'owl') { g.beginPath(); g.arc(0, 0, 9, 0, 7); fs('#fff'); }
        g.beginPath(); g.ellipse(0, 0, L === 'rock' ? 4 : 5.5, L === 'rock' ? 4 : 7.5, 0, 0, 7); g.fillStyle = L === 'ghostcat' ? '#fff27a' : OL; g.fill();
        g.beginPath(); g.arc(1.8, -2.5, 2.2, 0, 7); g.fillStyle = '#fff'; g.fill();
      }
      g.restore();
    }
    // boca / bico
    if (L === 'penguin' || L === 'owl') { g.beginPath(); g.moveTo(10, eyeY + 6); g.lineTo(24, eyeY + 10); g.lineTo(12, eyeY + 14); g.closePath(); fs('#ffb13d'); }
    else { g.beginPath(); g.arc(14, eyeY + 10, 5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    // bochechas
    g.fillStyle = 'rgba(255,90,120,.35)'; g.beginPath(); g.ellipse(-2, eyeY + 9, 5, 3, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(30, eyeY + 9, 4, 3, 0, 0, 7); g.fill();
    if (o.flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,255,255,${o.flash})`; g.fillRect(-80, -100, 160, 160); }
    g.restore();
  }
  Festa.drawMon = drawMon;
  Festa.MONS = MONS; Festa.MON_TYPES = TYPES;

  Festa.register({
    id: 'arena', name: 'Arena Monstrix', emoji: '🐉', cat: 'batalha', min: 2, max: 4, time: '~6 min',
    desc: 'Escolha seu monstrinho e batalhe por turnos, estilo clássico de criaturas. Tipos importam: fogo queima planta, água apaga fogo…',
    howTo: [
      'Cada um escolhe um <b>monstrinho</b>. Cada um tem um tipo: 🔥 💧 🌿 ⚡ 🪨 🌪️ ❄️ 🌑.',
      'Todo turno, escolha um <b>golpe</b> no celular (e em quem bater, se tiver mais gente).',
      'Tipo certo dá <b>dano extra</b> (ex: 🔥 contra 🌿). Golpes fortes erram mais e precisam recarregar.',
      'Também dá pra <b>curar</b>, <b>defender</b> ou <b>ficar mais forte</b>. O último monstrinho de pé vence!',
    ],
    controls: 'botões com os golpes e depois com o alvo.',
    options: [{ key: 'hp', label: 'Duração da luta', choices: [{ v: 0.8, label: 'Rápida' }, { v: 1, label: 'Normal' }, { v: 1.4, label: 'Longa' }], def: 1, battle: 0.85 }],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const root = ctx.root;
      root.innerHTML = `<canvas id="ac" width="1280" height="720" style="position:absolute;inset:0"></canvas><div id="aPanels" style="position:absolute;inset:0;pointer-events:none"></div>
        <div id="aLog" style="position:absolute;left:180px;right:180px;bottom:18px;min-height:70px;background:rgba(10,12,30,.88);border:3px solid #fff;border-radius:18px;padding:12px 22px;font-size:28px;font-weight:600;display:flex;align-items:center"></div>`;
      const g = root.querySelector('#ac').getContext('2d');
      const log = (t) => (root.querySelector('#aLog').innerHTML = `<span>${t}</span>`);
      const POS = { 2: [[340, 520], [940, 380]], 3: [[260, 540], [640, 360], [1020, 540]], 4: [[230, 540], [500, 340], [780, 540], [1050, 340]] }[pids.length];
      const F = {};
      pids.forEach((p, i) => (F[p] = { pid: p, mon: null, hp: 0, max: 0, cd: [0, 0, 0, 0], buff: 0, guard: false, alive: true, x: POS[i][0], y: POS[i][1], face: POS[i][0] < 640 ? 1 : -1, dx: 0, dy: 0, flash: 0, hurt: 0, alpha: 1, seed: i * 1.7 }));
      let phase = 'pick', time = 0, choice = {}, turnN = 0, parts = [], koOrder = [], turnT = null, picked = {};

      function panels() {
        root.querySelector('#aPanels').innerHTML = pids.map((p) => {
          const f = F[p]; const m = f.mon && MON[f.mon]; const pct = f.max ? Math.max(0, f.hp / f.max) : 1;
          const col = pct > 0.5 ? '#2fd27a' : pct > 0.2 ? '#ffc93d' : '#ff4d5e';
          return `<div style="position:absolute;left:${f.x - 130}px;top:${f.y - 250}px;width:260px;background:rgba(250,248,240,.95);color:#1b1530;border-radius:16px;padding:8px 12px;border:4px solid ${ctx.col(p)};opacity:${f.alive ? 1 : 0.4}">
            <div style="display:flex;align-items:center;gap:8px">${ctx.avatar(p, 30)}<b style="font-size:18px">${Festa.esc(ctx.p(p).name)}</b>${choice[p] && phase === 'choose' ? '<span style="margin-left:auto">✅</span>' : ''}</div>
            ${m ? `<div style="font-size:16px;display:flex;justify-content:space-between;margin-top:2px"><span>${TYPES[m.t].e} ${m.n}</span><span>${f.buff > 0 ? '💪' : ''}${f.guard ? '🛡️' : ''}</span></div>
            <div style="height:12px;background:#ddd;border-radius:6px;overflow:hidden;margin-top:4px"><div style="height:100%;width:${pct * 100}%;background:${col};transition:width .6s"></div></div>
            <div style="font-size:14px;text-align:right">${Math.max(0, Math.ceil(f.hp))}/${f.max}</div>` : '<div style="font-size:16px;margin-top:4px">escolhendo…</div>'}</div>`;
        }).join('');
      }
      function frame(dt) {
        time += dt;
        const sky = g.createLinearGradient(0, 0, 0, 720); sky.addColorStop(0, '#7fd0ff'); sky.addColorStop(0.55, '#c9f0ff'); sky.addColorStop(0.56, '#8fd46a'); sky.addColorStop(1, '#4e9a3c');
        g.fillStyle = sky; g.fillRect(0, 0, 1280, 720);
        g.fillStyle = 'rgba(255,255,255,.8)';
        for (let i = 0; i < 5; i++) { const cx = ((i * 300 + time * 12) % 1500) - 100; g.beginPath(); g.ellipse(cx, 80 + (i % 3) * 40, 70, 22, 0, 0, 7); g.ellipse(cx + 40, 70 + (i % 3) * 40, 50, 20, 0, 0, 7); g.fill(); }
        for (const p of pids) { const f = F[p]; g.fillStyle = '#6fbf52'; g.beginPath(); g.ellipse(f.x, f.y + 6, 120, 30, 0, 0, 7); g.fill(); g.fillStyle = '#86d36a'; g.beginPath(); g.ellipse(f.x, f.y, 110, 24, 0, 0, 7); g.fill(); }
        const order = pids.slice().sort((a, b) => F[a].y - F[b].y);
        for (const p of order) {
          const f = F[p]; if (!f.mon) continue;
          f.flash = Math.max(0, f.flash - dt * 3); f.hurt = Math.max(0, f.hurt - dt);
          drawMon(g, f.mon, f.x + f.dx, f.y + f.dy, 170, time, { face: f.face, seed: f.seed, flash: f.flash, hurt: f.hurt > 0, alpha: f.alpha, dy: f.alive ? 0 : 20 * (1 - f.alpha) });
          if (f.guard) { g.strokeStyle = 'rgba(120,200,255,.8)'; g.lineWidth = 6; g.beginPath(); g.arc(f.x, f.y - 70, 95 + Math.sin(time * 6) * 3, 0, 7); g.stroke(); }
        }
        parts = parts.filter((q) => (q.life -= dt) > 0);
        for (const q of parts) {
          q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.grav || 0) * dt; q.rot = (q.rot || 0) + (q.vr || 0) * dt;
          g.save(); g.globalAlpha = Math.min(1, q.life * 2); g.translate(q.x, q.y); g.rotate(q.rot || 0); g.fillStyle = q.c; g.strokeStyle = q.c;
          if (q.s === 'circle') { g.beginPath(); g.arc(0, 0, q.r, 0, 7); g.fill(); }
          else if (q.s === 'leaf') { g.beginPath(); g.ellipse(0, 0, q.r, q.r * 0.45, 0, 0, 7); g.fill(); }
          else if (q.s === 'shard') { g.beginPath(); g.moveTo(0, -q.r); g.lineTo(q.r * 0.4, 0); g.lineTo(0, q.r); g.lineTo(-q.r * 0.4, 0); g.fill(); }
          else if (q.s === 'rock') { g.fillRect(-q.r, -q.r, q.r * 2, q.r * 1.6); }
          else if (q.s === 'ring') { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, q.r * (1.6 - q.life), 0, 7); g.stroke(); }
          else if (q.s === 'bolt') { g.lineWidth = 6; g.beginPath(); g.moveTo(0, -q.r); g.lineTo(q.r * 0.4, -q.r * 0.2); g.lineTo(-q.r * 0.3, q.r * 0.1); g.lineTo(q.r * 0.2, q.r); g.stroke(); }
          else if (q.s === 'star') { g.font = `${q.r * 2}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.txt || '✦', 0, 0); }
          g.restore();
        }
      }
      const SHAPE = { fogo: 'circle', agua: 'circle', planta: 'leaf', eletrico: 'bolt', pedra: 'rock', vento: 'ring', gelo: 'shard', sombra: 'circle', neutro: 'star' };
      function burst(x, y, type, n = 22, spread = 260) {
        const c = TYPES[type].c;
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = Festa.rand(60, spread); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, grav: type === 'pedra' ? 600 : 120, life: Festa.rand(0.4, 0.9), c, r: Festa.rand(6, 14), s: SHAPE[type], vr: Festa.rand(-8, 8) }); }
      }
      function projectile(from, to, type, big) {
        const c = TYPES[type].c, n = big ? 14 : 7;
        for (let i = 0; i < n; i++) {
          const delay = i * 0.03, T = 0.45;
          const sx = from.x + from.face * 50, sy = from.y - 80, tx = to.x, ty = to.y - 70;
          parts.push({ x: sx, y: sy, vx: (tx - sx) / T + Festa.rand(-40, 40), vy: (ty - sy) / T + Festa.rand(-40, 40), life: T - delay + 0.02, c, r: big ? 16 : 11, s: SHAPE[type], vr: 10 });
        }
      }

      function pickPhase() {
        phase = 'pick';
        log('Escolham seus monstrinhos no celular!');
        sendPick();
        panels();
      }
      function sendPick() {
        for (const p of pids) {
          if (F[p].mon) continue;
          ctx.send(p, 'pick', { taken: Object.values(F).filter((f) => f.mon).map((f) => f.mon) });
        }
      }
      function startBattle() {
        phase = 'battle';
        log('Que comece a batalha! ⚔️'); ctx.sfx('go');
        ctx.after(1400, chooseTurn);
      }
      function alive() { return pids.filter((p) => F[p].alive); }
      function chooseTurn() {
        const al = alive();
        if (al.length <= 1) return finish();
        turnN++; phase = 'choose'; choice = {};
        for (const p of al) { F[p].guard = false; }
        log(`Turno ${turnN}: escolham seus golpes!`);
        panels();
        for (const p of al) sendMoves(p);
        pids.filter((p) => !F[p].alive).forEach((p) => ctx.wait(p, 'Seu monstrinho desmaiou 😵', 'Torça pelos outros!', '💫'));
        turnT = ctx.after(30000, () => { for (const p of alive()) if (!choice[p]) autoChoice(p); resolve(); });
      }
      function sendMoves(p) {
        const f = F[p], m = MON[f.mon];
        ctx.send(p, 'moves', {
          mon: f.mon, hp: Math.ceil(f.hp), max: f.max,
          moves: m.moves.map((mv, i) => ({ i, n: mv.n, t: mv.t, te: TYPES[mv.t].e, tc: TYPES[mv.t].c, info: mv.k === 'atk' ? `Força ${mv.p} · ${mv.a}% de acerto` : KIND_TXT[mv.k], cd: f.cd[i], k: mv.k })),
          targets: alive().filter((q) => q !== p).map((q) => ({ pid: q, name: ctx.p(q).name, mon: MON[F[q].mon].n, te: TYPES[MON[F[q].mon].t].e, color: ctx.col(q), hp: Math.ceil(F[q].hp), max: F[q].max })),
          eff: Object.fromEntries(alive().filter((q) => q !== p).map((q) => [q, m.moves.map((mv) => (mv.k === 'atk' ? mult(mv.t, MON[F[q].mon].t) : 1))])),
          timer: 30,
        });
      }
      function autoChoice(p) {
        const opp = alive().filter((q) => q !== p);
        choice[p] = { i: 0, target: Festa.pick(opp) };
      }
      function resolve() {
        if (phase !== 'choose') return;
        ctx.clear(turnT);
        phase = 'resolve';
        const acts = alive().map((p) => ({ p, ...choice[p] }));
        const speed = (p) => MON[F[p].mon].spd * (F[p].buff > 0 && MON[F[p].mon].moves[3].n === 'Turbo' ? 1.5 : 1);
        acts.sort((a, b) => {
          const pa = MON[F[a.p].mon].moves[a.i].k === 'guard' ? 1 : 0, pb = MON[F[b.p].mon].moves[b.i].k === 'guard' ? 1 : 0;
          return pb - pa || speed(b.p) - speed(a.p) || Math.random() - 0.5;
        });
        pids.forEach((p) => { if (F[p].alive) ctx.wait(p, 'Olha a TV!', 'A batalha está acontecendo', '⚔️'); });
        let i = 0;
        const nextAct = () => {
          if (i >= acts.length) return endTurn();
          const a = acts[i++];
          if (!F[a.p].alive) return nextAct();
          doAct(a, () => ctx.after(500, nextAct));
        };
        nextAct();
      }
      function doAct(a, done) {
        const f = F[a.p], m = MON[f.mon], mv = m.moves[a.i];
        if (mv.cd) f.cd[a.i] = mv.cd + 1;
        const who = `<b style="color:${ctx.col(a.p)}">${m.n}</b>`;
        if (mv.k === 'heal') {
          const h = Math.round(f.max * 0.35); f.hp = Math.min(f.max, f.hp + h);
          log(`${who} usou ${mv.n} e recuperou ${h} de vida!`); ctx.sfx('good'); burst(f.x, f.y - 70, mv.t, 18, 160); ctx.floaty(f.x - 20, f.y - 200, `+${h}`, '#2fd27a'); panels();
          return ctx.after(1100, done);
        }
        if (mv.k === 'guard') { f.guard = true; log(`${who} usou ${mv.n} e se protegeu! 🛡️`); ctx.sfx('build'); panels(); return ctx.after(1000, done); }
        if (mv.k === 'buff') { f.buff = 3; log(`${who} usou ${mv.n}! Ataque lá em cima! 💪`); ctx.sfx('build'); burst(f.x, f.y - 70, mv.t, 20, 180); panels(); return ctx.after(1100, done); }
        // ataque
        let tp = a.target;
        if (!tp || !F[tp] || !F[tp].alive) { const o = alive().filter((q) => q !== a.p); if (!o.length) return done(); tp = Festa.pick(o); }
        const tf = F[tp], tm = MON[tf.mon];
        log(`${who} usou <b>${mv.n}</b> em ${Festa.esc(tm.n)}!`);
        // investida
        const lunge = 40 * f.face; f.dx = lunge; ctx.sfx('whoosh');
        ctx.after(160, () => { f.dx = 0; });
        if (mv.t !== 'neutro') projectile(f, tf, mv.t, mv.p >= 90);
        ctx.after(mv.t !== 'neutro' ? 480 : 220, () => {
          if (Math.random() * 100 > mv.a) {
            log(`${who} usou ${mv.n}… e <b>errou!</b> 💨`); ctx.sfx('bad'); ctx.floaty(tf.x - 40, tf.y - 200, 'Errou!', '#fff');
            return ctx.after(1000, done);
          }
          const atk = m.atk * (f.buff > 0 ? 1.5 : 1);
          const mu = mult(mv.t, tm.t);
          let dmg = Math.round(mv.p * 0.5 * (atk / tm.def) * mu * Festa.rand(0.85, 1));
          if (tf.guard) dmg = Math.round(dmg * 0.2);
          dmg = Math.max(1, dmg);
          tf.hp -= dmg; tf.flash = 1; tf.hurt = 0.5; tf.dx = -18 * tf.face;
          ctx.after(120, () => (tf.dx = 0));
          burst(tf.x, tf.y - 70, mv.t, mv.p >= 90 ? 34 : 20);
          ctx.sfx('hit'); if (mv.p >= 90 || mu > 1) ctx.shake();
          ctx.floaty(tf.x - 20, tf.y - 210, `-${dmg}`, mu > 1 ? '#ffc93d' : '#fff');
          ctx.fx(tp, 'vibrate', { ms: 120 + dmg * 3 });
          let extra = '';
          if (tf.guard) extra = ' Mas estava protegido! 🛡️';
          else if (mu > 1) extra = ' <span style="color:#ffc93d">É super eficaz!</span>';
          else if (mu < 1) extra = ' <span style="color:#a8b1d8">Não foi muito eficaz…</span>';
          log(`${who} usou <b>${mv.n}</b>: ${dmg} de dano!${extra}`);
          panels();
          if (tf.hp <= 0) {
            tf.hp = 0;
            ctx.after(900, () => {
              tf.alive = false; koOrder.push(tp);
              log(`<b style="color:${ctx.col(tp)}">${tm.n}</b> desmaiou! 😵`); ctx.sfx('bad');
              const fade = ctx.every(40, () => { tf.alpha = Math.max(0, tf.alpha - 0.05); if (tf.alpha <= 0.2) ctx.clear(fade); });
              ctx.fx(tp, 'flash', { color: '#ff4d5e' });
              panels();
              ctx.after(1300, done);
            });
          } else ctx.after(1300, done);
        });
      }
      function endTurn() {
        for (const p of pids) { const f = F[p]; f.cd = f.cd.map((c) => Math.max(0, c - 1)); if (f.buff > 0) f.buff--; }
        panels();
        if (alive().length <= 1) return finish();
        ctx.after(400, chooseTurn);
      }
      function finish() {
        phase = 'end';
        const al = alive();
        const order = koOrder.concat(al);
        const sc = {}; order.forEach((p, i) => (sc[p] = i));
        if (al[0]) { const f = F[al[0]]; log(`🏆 <b style="color:${ctx.col(al[0])}">${MON[f.mon].n}</b> de ${Festa.esc(ctx.p(al[0]).name)} venceu a batalha!`); ctx.confetti(f.x, f.y - 100, 120); ctx.sfx('win'); f.squash = 0; }
        ctx.after(2500, () => ctx.end(sc, { labels: Object.fromEntries(pids.map((p) => [p, `${MON[F[p].mon] ? MON[F[p].mon].n : '?'}${F[p].alive ? ' 🏆' : ' 😵'}`])) }));
      }
      return {
        start() { ctx.loop(frame); pickPhase(); },
        input(pid, d) {
          const f = F[pid];
          if (phase === 'pick' && d.mon && MON[d.mon] && !f.mon) {
            if (Object.values(F).some((x) => x.mon === d.mon)) { sendPick(); return; }
            f.mon = d.mon; f.max = Math.round(MON[d.mon].hp * (ctx.opts.hp || 1)); f.hp = f.max;
            ctx.sfx('join'); burst(f.x, f.y - 70, MON[d.mon].t, 26, 220);
            ctx.wait(pid, `${MON[d.mon].n} escolhido!`, 'Esperando os outros…', TYPES[MON[d.mon].t].e);
            panels(); sendPick();
            if (pids.every((p) => F[p].mon)) startBattle();
            return;
          }
          if (phase === 'choose' && f.alive && !choice[pid] && d.i != null) {
            const mv = MON[f.mon].moves[d.i]; if (!mv || f.cd[d.i] > 0) return;
            choice[pid] = { i: d.i, target: d.target };
            ctx.sfx('click'); panels();
            ctx.wait(pid, 'Golpe escolhido!', 'Esperando os outros…', '✅');
            if (alive().every((p) => choice[p] || !ctx.connected(p))) { for (const p of alive()) if (!choice[p]) autoChoice(p); ctx.after(400, resolve); }
          }
        },
        connection(pid, on) {
          if (on) return;
          if (phase === 'pick' && !F[pid].mon) { const free = MONS.filter((m) => !Object.values(F).some((x) => x.mon === m.id)); this.input(pid, { mon: Festa.pick(free).id }); }
        },
      };
    },

    phone: {
      pick(root, d, api) {
        root.innerHTML = '<div class="scr-title">Escolha seu monstrinho!</div><div class="scr-sub">Toque para escolher</div><div class="choices c2" id="mons"></div>';
        const box = root.querySelector('#mons');
        for (const m of MONS) {
          const taken = d.taken.includes(m.id);
          const b = Festa.el(`<button class="choice" style="padding:8px;background:${TYPES[m.t].c}33;border:3px solid ${TYPES[m.t].c}" ${taken ? 'disabled' : ''}><canvas width="240" height="190" style="width:120px;height:95px"></canvas><span>${m.n}</span><small>${TYPES[m.t].e} ${TYPES[m.t].n} · ❤️${m.hp} ⚔️${m.atk} 🛡️${m.def} 💨${m.spd}</small></button>`);
          const g = b.querySelector('canvas').getContext('2d');
          drawMon(g, m.id, 120, 180, 190, 0.3, { face: 1 });
          b.onclick = () => { api.send({ mon: m.id }); api.vibrate(30); box.querySelectorAll('button').forEach((x) => (x.disabled = true)); };
          box.appendChild(b);
        }
      },
      moves(root, d, api) {
        const m = MON[d.mon];
        root.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><canvas width="180" height="150" style="width:90px;height:75px"></canvas><div style="flex:1"><b style="font-size:22px">${m.n}</b> ${TYPES[m.t].e}
          <div style="height:12px;background:#333a66;border-radius:6px;overflow:hidden;margin-top:4px"><div style="height:100%;width:${(d.hp / d.max) * 100}%;background:${d.hp / d.max > 0.5 ? '#2fd27a' : d.hp / d.max > 0.2 ? '#ffc93d' : '#ff4d5e'}"></div></div><div class="mut" style="font-size:14px">${d.hp}/${d.max} de vida</div></div></div>
          ${api.timerBar(d.timer)}<div class="choices" id="mv"></div>`;
        drawMon(root.querySelector('canvas').getContext('2d'), d.mon, 90, 145, 150, 0.3, { face: 1 });
        const box = root.querySelector('#mv');
        const pickTarget = (mv) => {
          if (mv.k !== 'atk' || d.targets.length === 1) { api.send({ i: mv.i, target: d.targets[0] && d.targets[0].pid }); box.innerHTML = '<p class="mut center">Enviado!</p>'; return; }
          box.innerHTML = `<div class="scr-sub" style="margin:0">Atacar quem com <b>${api.esc(mv.n)}</b>?</div>`;
          for (const t of d.targets) {
            const e = d.eff[t.pid][mv.i];
            const tag = e > 1 ? '<b style="color:#ffc93d">Super eficaz!</b>' : e < 1 ? '<span>Pouco eficaz</span>' : '';
            const b = Festa.el(`<button class="choice" style="background:${t.color}">${api.esc(t.name)} · ${t.mon} ${t.te}<small>${t.hp}/${t.max} de vida ${tag}</small></button>`);
            b.onclick = () => { api.send({ i: mv.i, target: t.pid }); api.vibrate(30); box.innerHTML = '<p class="mut center">Enviado!</p>'; };
            box.appendChild(b);
          }
          const back = Festa.el('<button class="btn ghost">↩ Voltar</button>'); back.onclick = () => renderMoves(); box.appendChild(back);
        };
        const renderMoves = () => {
          box.innerHTML = '';
          for (const mv of d.moves) {
            const eff1 = d.targets.length === 1 && mv.k === 'atk' ? d.eff[d.targets[0].pid][mv.i] : 1;
            const b = Festa.el(`<button class="choice" style="background:${mv.tc};color:#1b1530;align-items:flex-start;text-align:left" ${mv.cd > 0 ? 'disabled' : ''}><span>${mv.te} ${api.esc(mv.n)}</span><small>${mv.cd > 0 ? `Recarregando (${mv.cd} turno${mv.cd > 1 ? 's' : ''})` : mv.info}${eff1 > 1 ? ' · <b>SUPER EFICAZ!</b>' : eff1 < 1 ? ' · pouco eficaz' : ''}</small></button>`);
            b.onclick = () => { api.vibrate(20); pickTarget(mv); };
            box.appendChild(b);
          }
        };
        renderMoves();
      },
    },
  });
})();
