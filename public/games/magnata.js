// Magnata — tabuleiro de compra e venda de cidades (estilo Banco Imobiliário)
(function () {
  const GROUPS = {
    marrom: { c: '#8b5a2b', house: 50 }, azulc: { c: '#7fd3ff', house: 50 }, rosa: { c: '#ff6fcf', house: 100 }, laranja: { c: '#ff8a3d', house: 100 },
    vermelho: { c: '#ff4d5e', house: 150 }, amarelo: { c: '#ffd23d', house: 150 }, verde: { c: '#2fd27a', house: 200 }, azule: { c: '#3d5bff', house: 200 },
  };
  const P = (n, g, price, rent) => ({ k: 'prop', n, g, price, rent });
  const SQ = [
    { k: 'go', n: 'Início' }, P('Itu', 'marrom', 60, [2, 10, 30, 90, 160, 250]), { k: 'card', n: 'Sorte ou Revés' }, P('Votorantim', 'marrom', 60, [4, 20, 60, 180, 320, 450]),
    { k: 'tax', n: 'Imposto de Renda', v: 200 }, { k: 'rail', n: 'Rodoviária', price: 200 },
    P('Sorocaba', 'azulc', 100, [6, 30, 90, 270, 400, 550]), { k: 'card', n: 'Sorte ou Revés' }, P('Piracicaba', 'azulc', 100, [6, 30, 90, 270, 400, 550]), P('Jundiaí', 'azulc', 120, [8, 40, 100, 300, 450, 600]),
    { k: 'jail', n: 'Prisão' }, P('Ribeirão Preto', 'rosa', 140, [10, 50, 150, 450, 625, 750]), { k: 'util', n: 'Usina Solar', price: 150 }, P('Campinas', 'rosa', 140, [10, 50, 150, 450, 625, 750]), P('Santos', 'rosa', 160, [12, 60, 180, 500, 700, 900]),
    { k: 'rail', n: 'Metrô', price: 200 }, P('Belo Horizonte', 'laranja', 180, [14, 70, 200, 550, 750, 950]), { k: 'card', n: 'Sorte ou Revés' }, P('Goiânia', 'laranja', 180, [14, 70, 200, 550, 750, 950]), P('Vitória', 'laranja', 200, [16, 80, 220, 600, 800, 1000]),
    { k: 'free', n: 'Férias' }, P('Recife', 'vermelho', 220, [18, 90, 250, 700, 875, 1050]), { k: 'card', n: 'Sorte ou Revés' }, P('Fortaleza', 'vermelho', 220, [18, 90, 250, 700, 875, 1050]), P('Salvador', 'vermelho', 240, [20, 100, 300, 750, 925, 1100]),
    { k: 'rail', n: 'Aeroporto', price: 200 }, P('Curitiba', 'amarelo', 260, [22, 110, 330, 800, 975, 1150]), P('Porto Alegre', 'amarelo', 260, [22, 110, 330, 800, 975, 1150]), { k: 'util', n: 'Cia. de Água', price: 150 }, P('Florianópolis', 'amarelo', 280, [24, 120, 360, 850, 1025, 1200]),
    { k: 'gojail', n: 'Vá para a Prisão' }, P('Manaus', 'verde', 300, [26, 130, 390, 900, 1100, 1275]), P('Belém', 'verde', 300, [26, 130, 390, 900, 1100, 1275]), { k: 'card', n: 'Sorte ou Revés' }, P('Brasília', 'verde', 320, [28, 150, 450, 1000, 1200, 1400]),
    { k: 'rail', n: 'Porto', price: 200 }, { k: 'card', n: 'Sorte ou Revés' }, P('Rio de Janeiro', 'azule', 350, [35, 175, 500, 1100, 1300, 1500]), { k: 'tax', n: 'Taxa de Luxo', v: 100 }, P('São Paulo', 'azule', 400, [50, 200, 600, 1400, 1700, 2000]),
  ];
  const ICON = { go: '➡️', card: '❓', tax: '💸', rail: '🚌', util: '⚡', jail: '🚔', free: '🏖️', gojail: '👮' };
  ICON.railIcons = { 'Rodoviária': '🚌', 'Metrô': '🚇', 'Aeroporto': '✈️', 'Porto': '🚢' };
  const CARDS = [
    { t: 'Avance até o Início e receba $200.', f: 'go' },
    { t: 'Seu time ganhou o campeonato de basquete! Receba $150.', f: ['money', 150] },
    { t: 'Achou dinheiro no bolso da calça. Receba $50.', f: ['money', 50] },
    { t: 'Restituição do imposto. Receba $100.', f: ['money', 100] },
    { t: 'É seu aniversário! Cada jogador te dá $30.', f: ['each', 30] },
    { t: 'Você vendeu um aplicativo! Receba $200.', f: ['money', 200] },
    { t: 'Viralizou na internet e ganhou um patrocínio. Receba $120.', f: ['money', 120] },
    { t: 'Multa por excesso de velocidade. Pague $50.', f: ['money', -50] },
    { t: 'Conta do dentista. Pague $100.', f: ['money', -100] },
    { t: 'Seu celular caiu na privada. Pague $80.', f: ['money', -80] },
    { t: 'Reforma geral: pague $25 por casa e $100 por hotel.', f: 'repairs' },
    { t: 'Pego no flagra! Vá direto para a Prisão.', f: 'jail' },
    { t: 'Cartão "Saia da Prisão". Guarde para quando precisar!', f: 'free' },
    { t: 'Esqueceu a carteira. Volte 3 casas.', f: ['back', 3] },
    { t: 'Viagem de negócios! Avance até o Aeroporto.', f: ['goto', 25] },
    { t: 'Passeio na capital paulista! Avance até São Paulo.', f: ['goto', 39] },
    { t: 'Visita a Sorocaba! Avance até lá.', f: ['goto', 6] },
    { t: 'Rifa solidária: pague $20 para cada jogador.', f: ['each', -20] },
    { t: 'Tirou férias! Vá para as Férias e pegue o pote.', f: ['goto', 20] },
    { t: 'Ganhou um concurso de dança. Receba $75.', f: ['money', 75] },
  ];

  // ---------- carta "Título de Posse" (igual às do jogo de tabuleiro) ----------
  const DARK_HEAD = ['azulc', 'amarelo', 'laranja', 'verde'];
  function titleCard(i, o = {}) {
    const q = SQ[i], money = Festa.money, w = o.w || 300;
    const head = q.k === 'prop' ? GROUPS[q.g].c : '#2b2f45';
    const hc = q.k === 'prop' && DARK_HEAD.includes(q.g) ? '#1b1530' : '#fff';
    const row = (l, v, on) => `<div style="display:flex;justify-content:space-between;padding:3px 8px;border-radius:6px;${on ? 'background:#ffe27a;font-weight:700' : ''}"><span>${l}</span><b>${v}</b></div>`;
    let body = '', foot = '';
    if (q.k === 'prop') {
      const L = ['Aluguel', 'Com 1 casa', 'Com 2 casas', 'Com 3 casas', 'Com 4 casas', 'Com HOTEL'];
      body = q.rent.map((v, k) => row(L[k], money(v), o.owned && !o.m && (o.h || 0) === k)).join('');
      const hp = GROUPS[q.g].house;
      foot = `<div>Com todas da cor e sem casas, o aluguel <b>dobra</b> (${money(q.rent[0] * 2)})</div><div>Cada casa custa <b>${money(hp)}</b> · Hotel: <b>${money(hp)}</b> + 4 casas</div>`;
    } else if (q.k === 'rail') {
      body = [1, 2, 3, 4].map((n) => row(`Com ${n} transporte${n > 1 ? 's' : ''}`, money(25 * Math.pow(2, n - 1)), o.owned && !o.m && o.cnt === n)).join('');
    } else {
      body = row('Com 1 empresa', '4 × dados', o.owned && !o.m && o.cnt === 1) + row('Com as 2 empresas', '10 × dados', o.owned && !o.m && o.cnt === 2);
    }
    foot += `<div>Hipoteca: <b>${money(q.price / 2)}</b> · Preço: <b>${money(q.price)}</b></div>`;
    const icon = q.k === 'rail' ? ICON.railIcons[q.n] : q.k === 'util' ? ICON.util : '';
    return `<div style="width:${w}px;background:#fffdf5;color:#1b1530;border-radius:14px;overflow:hidden;border:3px solid #1b1530;box-shadow:0 14px 40px rgba(0,0,0,.45);text-align:left;position:relative;font-size:${w > 260 ? 16 : 14}px">
      <div style="background:${head};color:${hc};padding:8px 10px;text-align:center;border-bottom:3px solid #1b1530"><div style="font-size:11px;letter-spacing:3px;font-weight:700">TÍTULO DE POSSE</div><div style="font-size:${w > 260 ? 24 : 20}px;font-weight:700">${icon} ${Festa.esc(q.n)}</div></div>
      <div style="padding:8px 8px 4px">${body}</div>
      <div style="padding:2px 12px 10px;font-size:12.5px;line-height:1.35;color:#444">${foot}</div>
      ${o.ownerName ? `<div style="padding:6px 12px;background:${o.ownerColor};color:#fff;font-weight:700;font-size:13px">Dono: ${Festa.esc(o.ownerName)}${o.h ? ` · ${o.h === 5 ? '🏨 hotel' : '🏠'.repeat(o.h)}` : ''}</div>` : '<div style="padding:6px 12px;background:#e8e4d6;font-weight:700;font-size:13px">Sem dono · à venda</div>'}
      ${o.m ? '<div style="position:absolute;top:44%;left:-10%;right:-10%;transform:rotate(-18deg);text-align:center;font-size:30px;font-weight:700;color:#d32f2f;border:4px solid #d32f2f;background:rgba(255,255,255,.75)">HIPOTECADA</div>' : ''}
      ${o.now != null ? `<div style="background:#1b1530;color:#ffe27a;text-align:center;font-weight:700;padding:8px;font-size:${w > 260 ? 22 : 18}px">${o.nowLabel || 'Aluguel agora'}: ${money(o.now)}</div>` : ''}
    </div>`;
  }
  Festa.mgTitleCard = titleCard;

  // tamanho do tabuleiro
  const B = 700, C = 92, S = (B - 2 * C) / 9;
  function rect(i) {
    if (i === 0) return [B - C, B - C, C, C];
    if (i < 10) return [B - C - i * S, B - C, S, C];
    if (i === 10) return [0, B - C, C, C];
    if (i < 20) return [0, B - C - (i - 10) * S, C, S];
    if (i === 20) return [0, 0, C, C];
    if (i < 30) return [C + (i - 21) * S, 0, S, C];
    if (i === 30) return [B - C, 0, C, C];
    return [B - C, C + (i - 31) * S, C, S];
  }
  const side = (i) => (i % 10 === 0 ? 'corner' : i < 10 ? 'bottom' : i < 20 ? 'left' : i < 30 ? 'top' : 'right');

  Festa.register({
    id: 'magnata', name: 'Magnata', emoji: '🏙️', cat: 'tabuleiro', min: 2, max: 4, time: '30-90 min', battle: false,
    desc: 'Compre cidades do Brasil, construa casas e hotéis e cobre aluguel de quem cair nelas. Quem quebrar sai. O mais rico vence!',
    howTo: [
      'Na sua vez, toque <b>🎲 Rolar dados</b>. Seu peão anda na TV.',
      'Caiu numa cidade sem dono? Pode <b>comprar</b>. Se cair na cidade de alguém, paga <b>aluguel</b>.',
      'Tenha <b>todas as cidades da mesma cor</b> para construir 🏠 casas e 🏨 hotel. O aluguel sobe muito!',
      '❓ Sorte ou Revés, 🚔 prisão, 💸 impostos (vão pro pote das 🏖️ Férias). Sem dinheiro? Hipoteque ou venda casas. Quem falir sai!',
    ],
    controls: 'botões de ação no seu turno, e abas pra construir, hipotecar e negociar. Seu dinheiro e suas cidades sempre aparecem no celular.',
    options: [
      { key: 'rounds', label: 'Fim do jogo', choices: [{ v: 0, label: 'Sem limite (até sobrar 1)' }, { v: -1, label: 'Até o 1º falir' }, { v: 15, label: '15 rodadas' }, { v: 30, label: '30 rodadas' }], def: 0 },
      { key: 'tut', label: 'Primeira rodada com tutorial', choices: [{ v: 1, label: 'Sim' }, { v: 0, label: 'Não' }], def: 1 },
      { key: 'turbo', label: 'Início turbo (2 cidades grátis)', choices: [{ v: 1, label: 'Sim' }, { v: 0, label: 'Não' }], def: 1 },
      { key: 'cash', label: 'Dinheiro inicial', choices: [{ v: 1500, label: '$1.500' }, { v: 2000, label: '$2.000' }], def: 1500 },
    ],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const st = {};
      pids.forEach((p) => (st[p] = { cash: ctx.opts.cash, pos: 0, jail: 0, jailCards: 0, out: false, doubles: 0 }));
      const own = {}, houses = {}, mort = {};
      let deck = Festa.shuffle(CARDS.map((_, i) => i)), turnIdx = 0, turn = pids[0], phase = 'idle', round = 1, pot = 0, lastDice = [1, 1], debt = null, idleT = null, offer = null;
      const logLines = [];
      const tipsSeen = {}; let curTip = null, tipT = null;
      function tip(key, text) {
        if (!ctx.opts.tut || tipsSeen[key] || round > 2) return;
        tipsSeen[key] = true; curTip = text;
        const el = $('#mTip'); if (el) { el.innerHTML = '💡 ' + text; el.style.display = 'block'; }
        ctx.clear(tipT); tipT = ctx.after(9000, () => { const e2 = $('#mTip'); if (e2) e2.style.display = 'none'; });
      }
      function ownerInfo(i) {
        const o = own[i]; const q = SQ[i];
        const cnt = o ? SQ.filter((x, j) => x.k === q.k && own[j] === o).length : 0;
        return { owned: !!o, ownerName: o ? ctx.p(o).name : null, ownerColor: o ? ctx.col(o) : null, h: houses[i] || 0, m: !!mort[i], cnt };
      }
      function showTitle(i, extra, ms) {
        const card = $('#mCard');
        card.style.display = 'flex';
        card.innerHTML = `<div class="pop">${titleCard(i, { ...ownerInfo(i), w: 320, ...(extra || {}) })}</div>`;
        if (ms) ctx.after(ms, () => { if (card.innerHTML.includes('TÍTULO DE POSSE')) card.style.display = 'none'; });
      }
      function hideCard() { const c = $('#mCard'); if (c) c.style.display = 'none'; }
      const root = ctx.root;
      const $ = (s) => root.querySelector(s);
      root.innerHTML = `<div id="mb" style="position:absolute;left:10px;top:10px;width:${B}px;height:${B}px;background:#cfe8d0;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.5)"></div>
        <div id="mr" style="position:absolute;left:726px;top:10px;right:12px;bottom:10px;display:flex;flex-direction:column;gap:10px"></div>`;
      const mb = $('#mb');

      // ---------- desenho ----------
      function buildBoard() {
        let h = `<div style="position:absolute;left:${C}px;top:${C}px;width:${B - 2 * C}px;height:${B - 2 * C}px;background:radial-gradient(circle,#e8f6e8,#bfe0c0);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
          <div style="font-size:58px;font-weight:700;color:#1b5e20;letter-spacing:2px;transform:rotate(-8deg);text-shadow:3px 3px 0 #fff">🏙️ MAGNATA</div>
          <div id="mDice" style="display:flex;gap:18px;margin-top:10px"></div>
          <div id="mMsg" style="font-size:22px;color:#1b1530;font-weight:600;text-align:center;padding:0 30px;min-height:60px"></div>
          <div id="mPot" style="font-size:18px;color:#1b5e20;font-weight:600"></div>
          <div id="mCard" style="position:absolute;inset:20px;display:none;align-items:center;justify-content:center;z-index:6"></div>
          <div id="mTip" style="position:absolute;left:14px;right:14px;bottom:14px;display:none;background:#fff3b0;color:#1b1530;border:3px solid #ffc93d;border-radius:14px;padding:10px 14px;font-size:18px;font-weight:600;z-index:7"></div></div>`;
        for (let i = 0; i < 40; i++) {
          const [x, y, w, hh] = rect(i), q = SQ[i], sd = side(i);
          const band = q.k === 'prop' ? GROUPS[q.g].c : null;
          const bandCss = !band ? '' : sd === 'bottom' ? `border-top:14px solid ${band}` : sd === 'top' ? `border-bottom:14px solid ${band}` : sd === 'left' ? `border-right:14px solid ${band}` : `border-left:14px solid ${band}`;
          const icon = q.k === 'rail' ? ICON.railIcons[q.n] : ICON[q.k] || '';
          h += `<div id="sq${i}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${hh}px;box-sizing:border-box;border:1px solid #8aa;background:#f7fbf4;${bandCss};color:#1b1530;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:10.5px;line-height:1.05;padding:2px;overflow:hidden">
            ${i % 10 === 0 ? `<div style="font-size:30px">${icon}</div><div style="font-weight:700;font-size:13px">${q.n}</div>` : `${icon ? `<div style="font-size:18px">${icon}</div>` : ''}<div style="font-weight:600">${q.n}</div>${q.price ? `<div style="opacity:.75">$${q.price}</div>` : q.v ? `<div>-$${q.v}</div>` : ''}`}
            <div class="own" style="position:absolute;inset:0;pointer-events:none"></div><div class="hs" style="position:absolute;display:flex;gap:1px"></div></div>`;
        }
        h += '<div id="tokens"></div>';
        mb.innerHTML = h;
        $('#tokens').innerHTML = pids.map((p) => `<div id="tk-${p}" style="position:absolute;transition:left .16s, top .16s;z-index:5;filter:drop-shadow(0 0 3px ${ctx.col(p)}) drop-shadow(0 3px 3px rgba(0,0,0,.6))">${ctx.monHTML(p, 42) || ctx.avatar(p, 30)}</div>`).join('');
      }
      function drawSquare(i) {
        const el = $('#sq' + i); if (!el) return;
        const o = own[i], sd = side(i);
        el.querySelector('.own').style.boxShadow = o ? `inset 0 0 0 4px ${ctx.col(o)}` : 'none';
        el.querySelector('.own').style.background = mort[i] ? 'repeating-linear-gradient(45deg,rgba(0,0,0,.18) 0 6px,transparent 6px 12px)' : 'none';
        const hs = el.querySelector('.hs');
        const n = houses[i] || 0;
        hs.innerHTML = n === 5 ? '<div style="width:22px;height:11px;background:#e53935;border:1px solid #600;border-radius:2px"></div>' : Array.from({ length: n }, () => '<div style="width:9px;height:9px;background:#2e7d32;border:1px solid #0b3"></div>').join('');
        const pos = { bottom: 'top:1px;left:0;right:0;justify-content:center', top: 'bottom:1px;left:0;right:0;justify-content:center', left: 'right:1px;top:0;bottom:0;flex-direction:column;justify-content:center', right: 'left:1px;top:0;bottom:0;flex-direction:column;justify-content:center' }[sd] || '';
        hs.style.cssText = `position:absolute;display:flex;gap:1px;${pos}`;
      }
      function placeToken(p) {
        const i = st[p].pos, [x, y, w, h] = rect(i), k = pids.indexOf(p);
        const el = $('#tk-' + p); if (!el) return;
        el.style.left = x + w / 2 - 21 + ((k % 2) - 0.5) * 20 + 'px';
        el.style.top = y + h / 2 - 24 + (Math.floor(k / 2) - 0.5) * 16 + 'px';
        el.style.opacity = st[p].out ? 0 : 1;
      }
      function dieHTML(n) {
        const pip = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n];
        return `<div style="width:64px;height:64px;background:#fff;border-radius:14px;box-shadow:0 5px 0 #aaa;display:grid;grid-template-columns:repeat(3,1fr);padding:8px;gap:2px">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<div style="display:flex;align-items:center;justify-content:center">${pip.includes(k) ? '<div style="width:12px;height:12px;border-radius:50%;background:#1b1530"></div>' : ''}</div>`).join('')}</div>`;
      }
      function msg(t) { $('#mMsg').innerHTML = t; }
      function log(t) { logLines.unshift(t); logLines.length = Math.min(logLines.length, 6); side_(); }
      function worth(p) {
        let w = st[p].cash;
        for (let i = 0; i < 40; i++) if (own[i] === p) { w += mort[i] ? SQ[i].price / 2 : SQ[i].price; if (houses[i]) w += houses[i] * GROUPS[SQ[i].g].house; }
        return w;
      }
      function side_() {
        const mr = $('#mr');
        mr.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:26px;font-weight:700">🏙️ Magnata</div><div class="timer" style="font-size:20px">Rodada ${round}${ctx.opts.rounds > 0 ? '/' + ctx.opts.rounds : ''}</div></div>` +
          pids.map((p) => {
            const s = st[p]; const props = Object.keys(own).filter((i) => own[i] === p).map(Number);
            return `<div style="display:flex;align-items:center;gap:10px;background:${p === turn ? '#2b356f' : 'var(--card)'};border:3px solid ${p === turn ? ctx.col(p) : 'transparent'};border-radius:16px;padding:6px 12px;opacity:${s.out ? 0.35 : 1}">
              ${ctx.avatar(p, 46)}${ctx.monHTML(p, 50, 1, 'margin-left:-14px')}<div style="flex:1;min-width:0"><div style="font-size:21px;font-weight:700">${Festa.esc(ctx.p(p).name)} ${s.jail ? '🚔' : ''}${s.jailCards ? '🎫' : ''}${s.out ? ' 💀 faliu' : ''}</div>
              <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px">${props.map((i) => `<div title="${SQ[i].n}" style="width:14px;height:14px;border-radius:3px;background:${SQ[i].k === 'prop' ? GROUPS[SQ[i].g].c : '#ddd'};${mort[i] ? 'opacity:.35' : ''}"></div>`).join('')}</div></div>
              <div style="font-size:26px;font-weight:700;color:${s.cash < 0 ? 'var(--bad)' : '#fff'}">${Festa.money(s.cash)}</div></div>`;
          }).join('') +
          `<div style="background:rgba(0,0,0,.25);border-radius:14px;padding:10px 14px;font-size:17px;line-height:1.5;flex:1;overflow:hidden">${logLines.map((l, i) => `<div style="opacity:${1 - i * 0.13}">${l}</div>`).join('')}</div>`;
        const pe = $('#mPot'); if (pe) pe.textContent = pot ? `🏖️ Pote das Férias: ${Festa.money(pot)}` : '';
      }
      const nm = (p) => `<b style="color:${ctx.col(p)}">${Festa.esc(ctx.p(p).name)}</b>`;

      // ---------- regras ----------
      const groupIdx = (g) => SQ.map((q, i) => (q.g === g ? i : -1)).filter((i) => i >= 0);
      const hasMonopoly = (p, g) => groupIdx(g).every((i) => own[i] === p);
      function rentOf(i, dice) {
        const q = SQ[i], o = own[i];
        if (!o || mort[i]) return 0;
        if (q.k === 'prop') { const h = houses[i] || 0; return h ? q.rent[h] : q.rent[0] * (hasMonopoly(o, q.g) ? 2 : 1); }
        if (q.k === 'rail') { const n = SQ.filter((x, j) => x.k === 'rail' && own[j] === o).length; return 25 * Math.pow(2, n - 1); }
        if (q.k === 'util') { const n = SQ.filter((x, j) => x.k === 'util' && own[j] === o).length; return (dice || 7) * (n === 2 ? 10 : 4); }
        return 0;
      }
      function canBuild(p, i) {
        const q = SQ[i]; if (q.k !== 'prop' || own[i] !== p || !hasMonopoly(p, q.g)) return false;
        const gi = groupIdx(q.g); if (gi.some((j) => mort[j])) return false;
        const h = houses[i] || 0; if (h >= 5) return false;
        return h <= Math.min(...gi.map((j) => houses[j] || 0)) && st[p].cash >= GROUPS[q.g].house;
      }
      function canSellHouse(p, i) {
        const q = SQ[i]; if (q.k !== 'prop' || own[i] !== p || !(houses[i] > 0)) return false;
        const gi = groupIdx(q.g); return houses[i] >= Math.max(...gi.map((j) => houses[j] || 0));
      }
      function canMortgage(p, i) { const q = SQ[i]; return own[i] === p && !mort[i] && (q.k !== 'prop' || groupIdx(q.g).every((j) => !houses[j])); }
      function canUnmortgage(p, i) { return own[i] === p && mort[i] && st[p].cash >= Math.ceil(SQ[i].price * 0.55); }
      function liquid(p) {
        let v = st[p].cash;
        for (let i = 0; i < 40; i++) if (own[i] === p) { v += (houses[i] || 0) * GROUPS[SQ[i].g || 'marrom'].house / 2; if (!mort[i]) v += SQ[i].price / 2; }
        return v;
      }
      function pay(p, amount, to, why) {
        st[p].cash -= amount;
        if (to && to !== 'pot') st[to].cash += amount;
        if (to === 'pot') pot += amount;
        ctx.fx(p, 'vibrate', { ms: 120 });
        const [x, y] = rect(st[p].pos);
        ctx.floaty(x + 10, y + 10, `-${Festa.money(amount)}`, '#ff6b7a');
        ctx.sfx('pay');
        log(`${nm(p)} pagou ${Festa.money(amount)}${to && to !== 'pot' ? ' para ' + nm(to) : ''}${why ? ' (' + why + ')' : ''}`);
      }
      function gain(p, amount, why) {
        st[p].cash += amount; ctx.sfx('coin');
        const [x, y] = rect(st[p].pos);
        ctx.floaty(x + 10, y + 10, `+${Festa.money(amount)}`, '#2fd27a');
        log(`${nm(p)} recebeu ${Festa.money(amount)}${why ? ' (' + why + ')' : ''}`);
      }

      // ---------- telas do celular ----------
      function propList(p) {
        const out = [];
        for (let i = 0; i < 40; i++) if (own[i] === p) {
          const q = SQ[i];
          out.push({ i, n: q.n, c: q.k === 'prop' ? GROUPS[q.g].c : '#cfd6e6', k: q.k, h: houses[i] || 0, m: !!mort[i], rent: rentOf(i, 7), hc: q.k === 'prop' ? GROUPS[q.g].house : 0,
            mono: q.k === 'prop' && hasMonopoly(p, q.g), cb: canBuild(p, i), cs: canSellHouse(p, i), cm: canMortgage(p, i), cu: canUnmortgage(p, i), sb: canSellBank(p, i), mv: Math.floor(q.price / 2), uv: Math.ceil(q.price * 0.55) });
        }
        return out;
      }
      function others(p) { return pids.filter((q) => q !== p && !st[q].out).map((q) => ({ pid: q, name: ctx.p(q).name, color: ctx.col(q), cash: st[q].cash, props: propList(q).filter((x) => !x.h && !groupHasHouses(x.i)).map((x) => ({ i: x.i, n: x.n, c: x.c, price: SQ[x.i].price, m: x.m })) })); }
      function groupHasHouses(i) { const q = SQ[i]; return q.k === 'prop' && groupIdx(q.g).some((j) => houses[j]); }
      function panel(p, extra) {
        const s = st[p];
        const isTurn = p === turn && !s.out;
        const d = { cash: s.cash, pos: SQ[s.pos].n, posI: s.pos, jail: s.jail, jcards: s.jailCards, props: propList(p), turn: isTurn, phase: isTurn ? phase : 'watch', turnName: ctx.p(turn) ? ctx.p(turn).name : '', out: s.out, round, ...extra };
        d.board = SQ.map((q, i) => (q.price ? { i, ...ownerInfo(i), mine: own[i] === p } : null)).filter(Boolean);
        if (isTurn && curTip && ctx.opts.tut && round <= 2) d.tip = curTip;
        if (isTurn && phase === 'buy') d.buyI = s.pos, d.buyPrice = SQ[s.pos].price, d.canAfford = s.cash >= SQ[s.pos].price;
        if (isTurn && phase === 'post') d.others = others(p), d.mine = propList(p).filter((x) => !x.h && !groupHasHouses(x.i)).map((x) => ({ i: x.i, n: x.n, c: x.c, price: SQ[x.i].price, m: x.m }));
        if (debt && debt.p === p) { d.phase = 'debt'; d.owe = -s.cash; d.canPay = s.cash >= 0; }
        if (offer && offer.to === p) { d.phase = 'offer'; d.offer = offer.view; }
        ctx.send(p, 'mg', d);
      }
      function panels() { pids.forEach((p) => panel(p)); side_(); }

      // ---------- fluxo do turno ----------
      function startTurn() {
        if (gameOver()) return;
        const s = st[turn];
        curTip = null; hideCard();
        if (round === 1 && turnIdx === 0) tip('start', 'Rodada tutorial! Na sua vez, toque em 🎲 Rolar dados no celular. O peão anda sozinho na TV.');
        phase = s.jail ? 'jail' : 'pre';
        s.doubles = 0;
        msg(`Vez de ${nm(turn)} ${s.jail ? '🚔 (na prisão)' : ''}`);
        ctx.sfx('ready');
        panels();
        armIdle();
      }
      function armIdle() {
        ctx.clear(idleT);
        const away = !ctx.connected(turn);
        idleT = ctx.after(away ? 3000 : 90000, autoPlay);
      }
      function autoPlay() {
        if (st[turn].out) return;
        if (debt && debt.p === turn) return autoDebt(turn);
        if (phase === 'pre' || phase === 'jail') { if (phase === 'jail' && st[turn].cash >= 50 && st[turn].jail >= 3) return act(turn, { a: 'payjail' }); return act(turn, { a: 'roll' }); }
        if (phase === 'buy') return act(turn, { a: 'skip' });
        if (phase === 'post') return act(turn, { a: 'end' });
      }
      function roll(p) {
        phase = 'rolling'; panels();
        const d1 = Festa.randi(1, 6), d2 = Festa.randi(1, 6);
        lastDice = [d1, d2];
        ctx.sfx('dice');
        let k = 0;
        const iv = ctx.every(80, () => { $('#mDice').innerHTML = dieHTML(Festa.randi(1, 6)) + dieHTML(Festa.randi(1, 6)); if (++k > 9) { ctx.clear(iv); $('#mDice').innerHTML = dieHTML(d1) + dieHTML(d2); afterRoll(p, d1, d2); } });
      }
      function afterRoll(p, d1, d2) {
        const s = st[p], dbl = d1 === d2;
        msg(`${nm(p)} tirou ${d1} + ${d2} = <b>${d1 + d2}</b>${dbl ? ' · DUPLA!' : ''}`);
        if (s.jail) {
          if (dbl) { s.jail = 0; log(`${nm(p)} tirou dupla e saiu da prisão!`); ctx.sfx('good'); return ctx.after(700, () => move(p, d1 + d2, false)); }
          s.jail++;
          if (s.jail > 3) { log(`${nm(p)} pagou $50 depois de 3 tentativas`); pay(p, 50, 'pot', 'fiança'); s.jail = 0; return ctx.after(700, () => { if (checkDebt(p, () => move(p, d1 + d2, false))) move(p, d1 + d2, false); }); }
          log(`${nm(p)} não tirou dupla e continua preso`);
          phase = 'post'; panels(); armIdle(); return;
        }
        if (dbl) { s.doubles++; if (s.doubles >= 3) { log(`${nm(p)} tirou 3 duplas seguidas… prisão!`); return ctx.after(700, () => sendJail(p)); } }
        ctx.after(500, () => move(p, d1 + d2, dbl));
      }
      function move(p, n, again, then) {
        const s = st[p];
        let left = Math.abs(n); const dir = n < 0 ? -1 : 1;
        phase = 'moving';
        const iv = ctx.every(170, () => {
          s.pos = (s.pos + dir + 40) % 40;
          if (s.pos === 0 && dir > 0) { gain(p, 200, 'passou pelo Início'); tip('go', 'Passou pelo Início: ganha $200 de salário toda volta!'); }
          placeToken(p); ctx.sfx('step');
          if (--left <= 0) { ctx.clear(iv); ctx.after(250, () => land(p, again, then)); }
        });
      }
      function moveTo(p, target, again) {
        const n = (target - st[p].pos + 40) % 40;
        if (n === 0) return land(p, again);
        move(p, n, again);
      }
      function sendJail(p) {
        const s = st[p]; s.pos = 10; s.jail = 1; s.doubles = 0; placeToken(p);
        ctx.sfx('bad'); ctx.shake(); ctx.banner(`🚔 ${Festa.esc(ctx.p(p).name)} foi preso!`, '#ff6b7a', 1600);
        tip('jail', 'Na prisão: na próxima vez tente tirar dupla nos dados, pague $50 de fiança ou use o cartão Saia da Prisão.');
        ctx.fx(p, 'vibrate', { ms: 400 });
        finishLanding(p, false);
      }
      function land(p, again) {
        const s = st[p], i = s.pos, q = SQ[i];
        side_();
        if (q.k === 'prop' || q.k === 'rail' || q.k === 'util') {
          const o = own[i];
          if (!o) {
            phase = 'buy'; msg(`${nm(p)} caiu em <b>${q.n}</b> (${Festa.money(q.price)}). Vai comprar?`);
            showTitle(i, { now: q.price, nowLabel: 'À venda por' });
            tip('buy', 'Cidade sem dono! Se comprar, quem cair aqui te paga o aluguel que está na carta. Compre ou toque em "Agora não".');
            s.again = again; panels(); armIdle(); return;
          }
          if (o !== p && !mort[i] && !st[o].out) {
            const r = rentOf(i, lastDice[0] + lastDice[1]);
            msg(`${nm(p)} caiu em <b>${q.n}</b> de ${nm(o)}: aluguel ${Festa.money(r)}`);
            showTitle(i, { now: r, nowLabel: 'Aluguel a pagar' });
            tip('rent', 'Caiu na cidade de outro jogador: paga o aluguel da linha amarela da carta. Mais casas = aluguel maior.');
            phase = 'paying'; panels();
            ctx.after(2600, () => {
              hideCard();
              pay(p, r, o, `aluguel de ${q.n}`);
              ctx.fx(o, 'vibrate', { ms: 80 }); ctx.fx(o, 'toast', { text: `+${Festa.money(r)} de aluguel 🤑` });
              if (r >= 300) { ctx.shake(); ctx.banner(`💸 ${Festa.money(r)}!`, '#ffc93d', 1300); }
              checkDebt(p, () => finishLanding(p, again), o);
            });
            return;
          }
          msg(o === p ? `${nm(p)} está em casa: <b>${q.n}</b>` : `<b>${q.n}</b> está hipotecada. Sem aluguel!`);
          return finishLanding(p, again);
        }
        if (q.k === 'tax') { tip('tax', 'Impostos vão pro pote das Férias 🏖️. Quem parar nas Férias leva o pote inteiro!'); msg(`${nm(p)} caiu em ${q.n}`); pay(p, q.v, 'pot', q.n); return checkDebt(p, () => finishLanding(p, again)); }
        if (q.k === 'gojail') return sendJail(p);
        if (q.k === 'free') {
          if (pot) { gain(p, pot, 'pote das Férias'); ctx.banner(`🏖️ ${Festa.esc(ctx.p(p).name)} pegou o pote: ${Festa.money(pot)}!`, '#ffc93d', 1800); ctx.confetti(); pot = 0; }
          else msg(`${nm(p)} está de férias 🏖️`);
          return finishLanding(p, again);
        }
        if (q.k === 'card') { tip('card', 'Sorte ou Revés: uma carta surpresa. Pode ser bônus, multa, prisão ou um passeio pelo tabuleiro.'); return drawCard(p, again); }
        msg(`${nm(p)} está em ${q.n}`);
        finishLanding(p, again);
      }
      function drawCard(p, again) {
        if (!deck.length) deck = Festa.shuffle(CARDS.map((_, i) => i));
        let ci = deck.pop();
        const c = CARDS[ci];
        const card = $('#mCard');
        card.style.display = 'flex';
        card.innerHTML = `<div class="pop" style="width:380px;background:#fffbe9;color:#1b1530;border-radius:22px;border:6px solid #ff8a3d;padding:24px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)"><div style="font-size:22px;font-weight:700;color:#ff8a3d">❓ SORTE OU REVÉS</div><div style="font-size:26px;font-weight:600;margin-top:14px">${c.t}</div></div>`;
        ctx.sfx('whoosh');
        ctx.fx(p, 'toast', { text: '❓ ' + c.t });
        log(`${nm(p)}: ${c.t}`);
        ctx.after(2600, () => {
          card.style.display = 'none';
          const f = c.f, s = st[p];
          if (f === 'go') return moveTo(p, 0, again);
          if (f === 'jail') return sendJail(p);
          if (f === 'free') { s.jailCards++; return finishLanding(p, again); }
          if (f === 'repairs') {
            let cost = 0; for (let i = 0; i < 40; i++) if (own[i] === p && houses[i]) cost += houses[i] === 5 ? 100 : houses[i] * 25;
            if (cost) { pay(p, cost, 'pot', 'reformas'); return checkDebt(p, () => finishLanding(p, again)); }
            return finishLanding(p, again);
          }
          if (f[0] === 'money') { if (f[1] > 0) { gain(p, f[1]); return finishLanding(p, again); } pay(p, -f[1], 'pot'); return checkDebt(p, () => finishLanding(p, again)); }
          if (f[0] === 'each') {
            const os = pids.filter((q) => q !== p && !st[q].out);
            if (f[1] > 0) { os.forEach((q) => pay(q, f[1], p, 'carta')); const chain = os.slice(); const nextQ = () => { const q = chain.shift(); if (!q) return finishLanding(p, again); if (!checkDebt(q, nextQ, p)) return; nextQ(); }; return nextQ(); }
            os.forEach((q) => { st[p].cash -= -f[1]; st[q].cash += -f[1]; });
            log(`${nm(p)} pagou ${Festa.money(-f[1] * os.length)} no total`); ctx.sfx('pay');
            return checkDebt(p, () => finishLanding(p, again));
          }
          if (f[0] === 'back') { st[p].pos = (st[p].pos - f[1] + 40) % 40; placeToken(p); return ctx.after(300, () => land(p, again)); }
          if (f[0] === 'goto') return moveTo(p, f[1], again);
          finishLanding(p, again);
        });
      }
      // dívida: true = pode seguir já; false = esperando o jogador levantar dinheiro
      function checkDebt(p, cont, creditor) {
        side_();
        if (st[p].cash >= 0) { if (cont) cont(); return false; }
        debt = { p, cont, creditor };
        tip('debt', 'Sem dinheiro! Venda casas, hipoteque ou venda cidades pro banco pelo celular até ficar positivo. Se não der, é falência.');
        msg(`${nm(p)} está devendo ${Festa.money(-st[p].cash)}! Precisa vender ou hipotecar.`);
        ctx.fx(p, 'vibrate', { ms: 500 });
        if (liquid(p) < 0) { ctx.after(1200, () => bankrupt(p, creditor)); return false; }
        panels();
        ctx.clear(idleT); idleT = ctx.after(ctx.connected(p) ? 120000 : 2500, () => autoDebt(p));
        return false;
      }
      function autoDebt(p) {
        if (!debt || debt.p !== p) return;
        for (let pass = 0; pass < 50 && st[p].cash < 0; pass++) {
          const sell = propList(p).find((x) => x.cs); if (sell) { act(p, { a: 'sell', i: sell.i }, true); continue; }
          const m = propList(p).find((x) => x.cm); if (m) { act(p, { a: 'mort', i: m.i }, true); continue; }
          break;
        }
        if (st[p].cash < 0) bankrupt(p, debt.creditor); else resolveDebt();
      }
      function resolveDebt() {
        if (!debt || st[debt.p].cash < 0) return;
        const d = debt; debt = null; ctx.clear(idleT);
        log(`${nm(d.p)} quitou a dívida`);
        d.cont && d.cont();
      }
      function bankrupt(p, creditor) {
        const s = st[p];
        s.out = true;
        ctx.sfx('boom'); ctx.shake();
        ctx.banner(`💀 ${Festa.esc(ctx.p(p).name)} faliu!`, '#ff6b7a', 2200);
        log(`${nm(p)} FALIU${creditor && creditor !== 'pot' && st[creditor] ? ' — tudo vai para ' + nm(creditor) : ''}`);
        for (let i = 0; i < 40; i++) if (own[i] === p) {
          if (creditor && st[creditor] && !st[creditor].out) { own[i] = creditor; if (houses[i]) { st[creditor].cash += houses[i] * GROUPS[SQ[i].g].house / 2; houses[i] = 0; } }
          else { delete own[i]; delete mort[i]; houses[i] = 0; }
          drawSquare(i);
        }
        if (creditor && st[creditor] && s.cash > 0) st[creditor].cash += s.cash;
        s.cash = 0;
        placeToken(p);
        const d = debt; debt = null;
        ctx.wait(p, 'Você faliu 💀', 'Mas pode continuar assistindo e zoando os outros!', '💀');
        if (ctx.opts.rounds === -1) return finishGame(`${ctx.p(p).name} faliu! Fim de jogo`);
        if (gameOver()) return;
        if (p === turn) ctx.after(1500, nextTurn); else if (d && d.cont) d.cont();
      }
      function finishLanding(p, again) {
        if (st[p].out) return;
        side_();
        if (again && !st[p].jail && p === turn) {
          tip('double', 'Tirou números iguais (dupla): joga de novo! Mas 3 duplas seguidas mandam pra prisão.');
          phase = 'pre'; msg(`${nm(p)} tirou dupla: <b>joga de novo!</b> 🎲`); panels(); armIdle(); return;
        }
        phase = 'post'; curTip = null;
        tip('post', 'Antes de passar a vez você pode olhar as cartas, construir, hipotecar ou negociar no celular. Depois toque em ✅ Encerrar minha vez.');
        panels(); armIdle();
      }
      function nextTurn() {
        if (gameOver()) return;
        let k = 0;
        do { turnIdx = (turnIdx + 1) % pids.length; if (turnIdx === 0) round++; k++; } while (st[pids[turnIdx]].out && k < 10);
        turn = pids[turnIdx];
        if (ctx.opts.rounds > 0 && round > ctx.opts.rounds) return finishGame('Acabaram as rodadas!');
        startTurn();
      }
      function gameOver() {
        const alive = pids.filter((p) => !st[p].out);
        if (alive.length <= 1) { finishGame(alive[0] ? `${ctx.p(alive[0]).name} é o último de pé!` : 'Fim!'); return true; }
        return false;
      }
      let finished = false;
      function finishGame(why) {
        if (finished) return; finished = true;
        ctx.clear(idleT);
        const sc = {}; pids.forEach((p) => (sc[p] = st[p].out ? -1 : Math.round(worth(p))));
        ctx.banner(`🏆 ${Festa.esc(why)}`, '#ffc93d', 2500);
        ctx.after(2800, () => ctx.end(sc, { labels: Object.fromEntries(pids.map((p) => [p, st[p].out ? 'Faliu 💀' : `Patrimônio ${Festa.money(worth(p))}`])) }));
      }

      // ---------- ações do celular ----------
      function act(p, d, silent) {
        const s = st[p];
        if (s.out || finished) return;
        // proposta recebida (pode ser fora da vez)
        if (d.a === 'offerReply' && offer && offer.to === p) {
          const o = offer; offer = null;
          if (d.ok && own[o.prop] === o.seller && st[o.buyer].cash >= o.price) {
            st[o.buyer].cash -= o.price; st[o.seller].cash += o.price; own[o.prop] = o.buyer; drawSquare(o.prop);
            log(`🤝 ${nm(o.buyer)} comprou ${SQ[o.prop].n} de ${nm(o.seller)} por ${Festa.money(o.price)}`); ctx.sfx('coin');
            ctx.banner(`🤝 Negócio fechado! <small>${SQ[o.prop].n} · ${Festa.money(o.price)}</small>`, '#2fd27a', 1800);
          } else { log(`❌ ${nm(p)} recusou a proposta`); ctx.sfx('bad'); }
          ctx.fx(o.from, 'toast', { text: d.ok ? 'Proposta aceita! 🤝' : 'Proposta recusada ❌' });
          panels(); return;
        }
        // dívida (só quem deve)
        if (debt && debt.p === p) {
          if (d.a === 'sell') sellHouse(p, d.i);
          else if (d.a === 'mort') mortgage(p, d.i);
          else if (d.a === 'sellbank') sellBank(p, d.i);
          else if (d.a === 'bankrupt') return bankrupt(p, debt.creditor);
          if (!silent) panels();
          if (st[p].cash >= 0 && !silent) resolveDebt();
          return;
        }
        if (p !== turn) return;
        armIdle();
        if (d.a === 'roll' && (phase === 'pre' || phase === 'jail')) return roll(p);
        if (d.a === 'payjail' && phase === 'jail' && s.cash >= 50) { pay(p, 50, 'pot', 'fiança'); s.jail = 0; phase = 'pre'; msg(`${nm(p)} pagou a fiança. Pode rolar!`); return panels(); }
        if (d.a === 'cardjail' && phase === 'jail' && s.jailCards) { s.jailCards--; s.jail = 0; phase = 'pre'; log(`${nm(p)} usou o cartão Saia da Prisão 🎫`); return panels(); }
        if (d.a === 'buy' && phase === 'buy') {
          const i = s.pos, q = SQ[i];
          if (own[i] || s.cash < q.price) return;
          s.cash -= q.price; own[i] = p; drawSquare(i); hideCard();
          ctx.sfx('coin'); ctx.confetti(rect(i)[0] + 20, rect(i)[1] + 20, 40);
          log(`🏠 ${nm(p)} comprou <b>${q.n}</b> por ${Festa.money(q.price)}`);
          if (q.k === 'prop' && hasMonopoly(p, q.g)) { tip('mono', 'Completou uma cor! O aluguel sem casa dobra e agora dá pra construir casas e hotel na aba 🏠 Construir.'); ctx.banner(`🎉 ${Festa.esc(ctx.p(p).name)} completou a cor!`, GROUPS[q.g].c, 1800); ctx.sfx('win'); }
          return finishLanding(p, s.again);
        }
        if (d.a === 'skip' && phase === 'buy') { hideCard(); log(`${nm(p)} não comprou ${SQ[s.pos].n}`); return finishLanding(p, s.again); }
        if (phase === 'post' || phase === 'pre' || phase === 'jail') {
          if (d.a === 'build' && canBuild(p, d.i)) { const q = SQ[d.i]; s.cash -= GROUPS[q.g].house; houses[d.i] = (houses[d.i] || 0) + 1; drawSquare(d.i); ctx.sfx('build'); log(`${houses[d.i] === 5 ? '🏨' : '🏠'} ${nm(p)} construiu em ${q.n}`); if (houses[d.i] === 5) ctx.banner(`🏨 Hotel em ${q.n}!`, GROUPS[q.g].c, 1500); return panels(); }
          if (d.a === 'sell') { sellHouse(p, d.i); return panels(); }
          if (d.a === 'mort') { mortgage(p, d.i); return panels(); }
          if (d.a === 'sellbank') { sellBank(p, d.i); return panels(); }
          if (d.a === 'unmort' && canUnmortgage(p, d.i)) { const v = Math.ceil(SQ[d.i].price * 0.55); s.cash -= v; delete mort[d.i]; drawSquare(d.i); log(`${nm(p)} recuperou ${SQ[d.i].n}`); ctx.sfx('coin'); return panels(); }
          if (d.a === 'offer' && !offer) return makeOffer(p, d);
        }
        if (d.a === 'end' && phase === 'post') { ctx.clear(idleT); return nextTurn(); }
      }
      function sellHouse(p, i) { if (!canSellHouse(p, i)) return; const q = SQ[i]; houses[i]--; st[p].cash += GROUPS[q.g].house / 2; drawSquare(i); log(`${nm(p)} vendeu uma casa em ${q.n}`); ctx.sfx('coin'); }
      function canSellBank(p, i) { return own[i] === p && !mort[i] && !groupHasHouses(i); }
      function sellBank(p, i) { if (!canSellBank(p, i)) return; const v = Math.floor(SQ[i].price / 2); delete own[i]; st[p].cash += v; drawSquare(i); log(`${nm(p)} vendeu ${SQ[i].n} pro banco (+${Festa.money(v)})`); ctx.sfx('coin'); }
      function mortgage(p, i) { if (!canMortgage(p, i)) return; mort[i] = true; st[p].cash += Math.floor(SQ[i].price / 2); drawSquare(i); log(`${nm(p)} hipotecou ${SQ[i].n} (+${Festa.money(SQ[i].price / 2)})`); ctx.sfx('coin'); }
      function makeOffer(p, d) {
        const other = d.to, i = d.i, price = Math.max(0, Math.min(5000, Math.round(+d.price || 0)));
        if (!st[other] || st[other].out || other === p) return;
        const buying = own[i] === other, selling = own[i] === p;
        if ((!buying && !selling) || groupHasHouses(i)) return;
        const buyer = buying ? p : other, seller = buying ? other : p;
        if (st[buyer].cash < price) return ctx.fx(p, 'toast', { text: 'Dinheiro insuficiente pra esse negócio' });
        offer = { from: p, to: other, buyer, seller, prop: i, price, view: { from: ctx.p(p).name, fromColor: ctx.col(p), prop: SQ[i].n, c: SQ[i].k === 'prop' ? GROUPS[SQ[i].g].c : '#cfd6e6', price, buying: buying, m: !!mort[i] } };
        log(`🤝 ${nm(p)} propôs ${buying ? 'comprar' : 'vender'} ${SQ[i].n} ${buying ? 'de' : 'para'} ${nm(other)} por ${Festa.money(price)}`);
        ctx.fx(other, 'vibrate', { ms: 200 });
        panels();
        ctx.after(45000, () => { if (offer && offer.to === other) act(other, { a: 'offerReply', ok: false }); });
      }

      return {
        start() {
          buildBoard();
          pids.forEach(placeToken);
          if (ctx.opts.turbo) {
            const pool = Festa.shuffle(SQ.map((q, i) => (q.k === 'prop' && q.price <= 260 ? i : -1)).filter((i) => i >= 0));
            pids.forEach((p) => { for (let k = 0; k < 2; k++) { const i = pool.pop(); own[i] = p; drawSquare(i); } });
            log('⚡ Início turbo: todo mundo ganhou 2 cidades!');
          }
          $('#mDice').innerHTML = dieHTML(1) + dieHTML(1);
          log('Boa sorte, magnatas! 🏙️');
          startTurn();
        },
        input(pid, d) { try { act(pid, d); } catch (e) { console.error(e); } },
        connection(pid, on) { if (!on && pid === turn) armIdle(); if (on) panel(pid); },
      };
    },

    // ---------- celular ----------
    phone: {
      mg(root, d, api) {
        const tab = (Festa._mgTab = Festa._mgTab || { t: 'acoes', w: 'minhas' });
        const money = Festa.money;
        const rerender = () => Festa.games.magnata.phone.mg(root, d, api);
        const boardInfo = (i) => (d.board || []).find((b) => b.i === i) || {};
        const openCard = (i) => {
          const mb = document.getElementById('modalBody'), m = document.getElementById('modal');
          if (!mb || !m) return;
          const w = Math.min(330, window.innerWidth - 50);
          mb.innerHTML = `<div style="display:flex;justify-content:center">${titleCard(i, { ...boardInfo(i), w })}</div>`;
          m.classList.remove('hidden');
        };
        const head = `<div style="display:flex;align-items:center;justify-content:space-between;background:var(--card);border-radius:18px;padding:12px 16px">
          <div><div class="mut" style="font-size:13px">Seu dinheiro</div><div style="font-size:34px;font-weight:700;color:${d.cash < 0 ? 'var(--bad)' : 'var(--good)'}">${money(d.cash)}</div></div>
          <div style="text-align:right"><div class="mut" style="font-size:13px">Você está em</div><div style="font-weight:700">${api.esc(d.pos)} ${d.jail ? '🚔' : ''}</div>${d.jcards ? '<div style="font-size:13px">🎫 Saia da Prisão</div>' : ''}</div></div>
          ${d.tip ? `<div style="margin-top:10px;background:#fff3b0;color:#1b1530;border-radius:14px;padding:10px 12px;font-weight:600;font-size:16px">💡 ${api.esc(d.tip)}</div>` : ''}`;
        const propRow = (x, right) => `<div style="display:flex;align-items:center;gap:10px;background:var(--card);border-radius:14px;padding:8px 10px;border-left:10px solid ${x.c};${x.m ? 'opacity:.55' : ''}"><div style="flex:1" data-card="${x.i}"><b>${api.esc(x.n)}</b>${x.mono ? ' ⭐' : ''} <span style="font-size:13px">🃏</span><div class="mut" style="font-size:13px">${x.m ? 'Hipotecada' : `Aluguel ${money(x.rent)}`}${x.h ? ` · ${x.h === 5 ? '🏨' : '🏠'.repeat(x.h)}` : ''} · toque pra ver a carta</div></div>${right || ''}</div>`;
        const allCards = () => {
          let h = '<div class="mut" style="font-size:14px;margin-bottom:6px">Toque numa carta pra ver o aluguel completo.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">';
          for (const b of d.board || []) {
            const q = SQ[b.i];
            const c = q.k === 'prop' ? GROUPS[q.g].c : '#cfd6e6';
            h += `<button data-card="${b.i}" style="text-align:left;font:inherit;color:#1b1530;background:#fffdf5;border:0;border-top:12px solid ${c};border-radius:10px;padding:6px 8px;${b.m ? 'opacity:.55' : ''}"><b style="font-size:14px">${api.esc(q.n)}</b><div style="font-size:12px">${money(q.price)}${b.h ? ' · ' + (b.h === 5 ? '🏨' : '🏠'.repeat(b.h)) : ''}</div><div style="font-size:12px;font-weight:700;color:${b.ownerColor || '#777'}">${b.ownerName ? (b.mine ? 'Sua' : api.esc(b.ownerName)) : 'à venda'}</div></button>`;
          }
          return h + '</div>';
        };
        const bind = () => {
          root.querySelectorAll('[data-card]').forEach((el) => (el.onclick = (e) => { e.stopPropagation(); openCard(+el.dataset.card); }));
          root.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
            const a = b.dataset.a;
            if (a === 'sellbank' && !confirm('Vender essa cidade pro banco pela metade do preço? Ela volta a ficar à venda.')) return;
            api.send({ a, i: b.dataset.i != null ? +b.dataset.i : undefined }); api.vibrate(25);
            if (['roll', 'buy', 'skip', 'end'].includes(a)) root.querySelectorAll('[data-a]').forEach((x) => (x.disabled = true));
          }));
          root.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab.t = b.dataset.tab; tab.sel = null; rerender(); }));
          root.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { tab.w = b.dataset.w; rerender(); }));
          root.querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => { tab.sel = { i: +b.dataset.sel, to: b.dataset.to, price: 100 }; rerender(); }));
          root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { tab.sel.price = Math.max(0, (tab.sel.price != null ? tab.sel.price : 100) + +b.dataset.p); rerender(); }));
          const so = root.querySelector('#sendOffer');
          if (so) so.onclick = () => { api.send({ a: 'offer', i: tab.sel.i, to: tab.sel.to, price: tab.sel.price }); tab.sel = null; api.toast('Proposta enviada!'); rerender(); };
          const oy = root.querySelector('#oY'), on = root.querySelector('#oN');
          if (oy) oy.onclick = () => api.send({ a: 'offerReply', ok: true });
          if (on) on.onclick = () => api.send({ a: 'offerReply', ok: false });
          const bk = root.querySelector('#bk');
          if (bk) bk.onclick = () => { if (confirm('Declarar falência? Você sai do jogo.')) api.send({ a: 'bankrupt' }); };
        };
        let html = head;
        const ph = d.phase;
        if (d.out) { root.innerHTML = head + '<div class="result"><div class="e">💀</div><h2>Você faliu</h2><p class="mut">Assista e zoe os outros!</p></div>'; return; }
        if (ph === 'offer') {
          const o = d.offer;
          html += `<div class="opts" style="border:3px solid ${o.fromColor};margin-top:12px"><div class="scr-title">🤝 Proposta de ${api.esc(o.from)}</div>
            <p style="font-size:20px;text-align:center">${o.buying ? 'Quer <b>comprar</b> sua cidade' : 'Quer te <b>vender</b>'} <b style="color:${o.c}">${api.esc(o.prop)}</b>${o.m ? ' (hipotecada)' : ''} por <b>${money(o.price)}</b></p>
            <div class="choices c2"><button class="choice" style="background:var(--good);color:#062b16" id="oY">✅ Aceitar</button><button class="choice" style="background:var(--bad)" id="oN">❌ Recusar</button></div></div>`;
          root.innerHTML = html; bind(); return;
        }
        if (ph === 'debt') {
          html += `<div class="opts" style="border:3px solid var(--bad);margin-top:12px"><div class="scr-title">😰 Você está devendo ${money(d.owe)}</div><div class="scr-sub">Venda casas, hipoteque ou venda cidades pro banco até ficar positivo.</div></div><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">`;
          for (const x of d.props) {
            let b = '';
            if (x.cs) b = `<button class="btn small" data-a="sell" data-i="${x.i}">Vender casa +${money(x.hc / 2)}</button>`;
            else if (x.cm) b = `<div style="display:flex;flex-direction:column;gap:4px"><button class="btn small" data-a="mort" data-i="${x.i}">Hipotecar +${money(x.mv)}</button><button class="btn ghost small" data-a="sellbank" data-i="${x.i}">Vender pro banco +${money(x.mv)}</button></div>`;
            html += propRow(x, b);
          }
          html += `</div><button class="btn bad" style="width:100%;margin-top:16px" id="bk">💀 Declarar falência</button>`;
          root.innerHTML = html; bind(); return;
        }
        if (!d.turn) {
          html += `<div class="waitbox" style="padding:14px 0"><div class="e" style="font-size:46px">🎲</div><h2 style="font-size:22px">Vez de ${api.esc(d.turnName)}</h2><p>Rodada ${d.round}</p></div>`;
          html += `<div class="seg"><button data-w="minhas" class="${tab.w !== 'todas' ? 'on' : ''}">🏘️ Minhas (${d.props.length})</button><button data-w="todas" class="${tab.w === 'todas' ? 'on' : ''}">🃏 Todas as cartas</button></div><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">`;
          html += tab.w === 'todas' ? allCards() : d.props.map((x) => propRow(x)).join('') || '<p class="mut">Nenhuma ainda.</p>';
          root.innerHTML = html + '</div>'; bind(); return;
        }
        // é a vez
        const actions = [];
        if (ph === 'pre') actions.push('<button class="btn big good" data-a="roll">🎲 Rolar dados</button>');
        if (ph === 'jail') {
          actions.push('<button class="btn big good" data-a="roll">🎲 Tentar tirar dupla</button>');
          if (d.cash >= 50) actions.push('<button class="btn big" data-a="payjail">💵 Pagar $50 de fiança</button>');
          if (d.jcards) actions.push('<button class="btn big blue" data-a="cardjail">🎫 Usar cartão</button>');
        }
        if (ph === 'buy') {
          const w = Math.min(330, window.innerWidth - 40);
          actions.push(`<div style="display:flex;justify-content:center;margin-top:4px">${titleCard(d.buyI, { ...boardInfo(d.buyI), w })}</div>
            <div class="choices c2"><button class="choice" style="background:var(--good);color:#062b16" data-a="buy" ${d.canAfford ? '' : 'disabled'}>💰 Comprar ${money(d.buyPrice)}</button><button class="choice" data-a="skip">Agora não</button></div>
            ${d.canAfford ? '' : '<p class="mut center">Dinheiro insuficiente pra comprar.</p>'}`);
        }
        if (ph === 'rolling' || ph === 'moving' || ph === 'paying') actions.push(`<div class="waitbox" style="padding:10px"><div class="e" style="font-size:50px">${ph === 'paying' ? '💸' : '🎲'}</div><p>${ph === 'paying' ? 'Pagando aluguel… olha a carta na TV' : 'Olha a TV!'}</p></div>`);
        if (ph === 'post') actions.push('<button class="btn big good" data-a="end">✅ Encerrar minha vez</button>');
        html += `<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${actions.join('')}</div>`;
        const canManage = ph === 'pre' || ph === 'post' || ph === 'jail';
        if (canManage) {
          html += `<div class="seg" style="grid-template-columns:repeat(4,1fr);margin-top:16px">${[['acoes', '🏘️ Minhas'], ['construir', '🏠 Construir'], ['negociar', '🤝 Negociar'], ['cartas', '🃏 Cartas']].map(([k, l]) => `<button data-tab="${k}" class="${tab.t === k ? 'on' : ''}" style="font-size:13px;padding:12px 4px">${l}</button>`).join('')}</div><div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">`;
          if (tab.t === 'acoes') {
            html += d.props.map((x) => propRow(x, x.cu ? `<button class="btn small" data-a="unmort" data-i="${x.i}">Recuperar -${money(x.uv)}</button>` : x.cm ? `<div style="display:flex;flex-direction:column;gap:4px"><button class="btn ghost small" data-a="mort" data-i="${x.i}">Hipotecar +${money(x.mv)}</button>${x.sb ? `<button class="btn ghost small" data-a="sellbank" data-i="${x.i}">Vender pro banco</button>` : ''}</div>` : '')).join('') || '<p class="mut">Você ainda não tem cidades.</p>';
          } else if (tab.t === 'construir') {
            const mono = d.props.filter((x) => x.mono);
            html += mono.length ? mono.map((x) => propRow(x, `<div style="display:flex;flex-direction:column;gap:4px">${x.cb ? `<button class="btn small good" data-a="build" data-i="${x.i}">+${x.h === 4 ? '🏨' : '🏠'} ${money(x.hc)}</button>` : ''}${x.cs ? `<button class="btn ghost small" data-a="sell" data-i="${x.i}">Vender +${money(x.hc / 2)}</button>` : ''}</div>`)).join('') : '<p class="mut">Pra construir, junte <b>todas as cidades de uma mesma cor</b> ⭐. Toque numa cidade pra ver na carta quanto custa cada casa.</p>';
          } else if (tab.t === 'cartas') {
            html += allCards();
          } else if (tab.t === 'negociar') {
            if (ph !== 'post') html += '<p class="mut">Dá pra negociar depois de rolar os dados.</p>';
            else {
              const sel = tab.sel || {};
              html += '<div class="mut" style="font-size:14px">1. Escolha a cidade (sua pra vender, ou de outro pra comprar)</div>';
              for (const o of d.others) {
                html += `<div style="font-weight:700;margin-top:6px;color:${o.color}">De ${api.esc(o.name)} (${money(o.cash)}):</div>`;
                html += o.props.map((x) => `<button class="gitem ${sel.i === x.i ? 'on' : ''}" data-sel="${x.i}" data-to="${o.pid}" style="padding:8px;border-left:10px solid ${x.c}"><div>${api.esc(x.n)}<div class="m">vale ${money(x.price)}${x.m ? ' · hipotecada' : ''}</div></div></button>`).join('') || '<div class="mut" style="font-size:13px">nada negociável</div>';
              }
              html += '<div style="font-weight:700;margin-top:6px">Suas (pra vender):</div>';
              html += d.mine.map((x) => d.others.map((o) => `<button class="gitem ${sel.i === x.i && sel.to === o.pid ? 'on' : ''}" data-sel="${x.i}" data-to="${o.pid}" style="padding:8px;border-left:10px solid ${x.c}"><div>${api.esc(x.n)} → ${api.esc(o.name)}<div class="m">vale ${money(x.price)}</div></div></button>`).join('')).join('') || '<div class="mut" style="font-size:13px">nada negociável</div>';
              if (sel.i != null) {
                const price = sel.price != null ? sel.price : 100;
                html += `<div class="opts"><div class="mut">2. Valor</div><div style="display:flex;align-items:center;gap:8px;justify-content:center;margin:8px 0"><button class="btn ghost small" data-p="-50">-50</button><b style="font-size:28px;min-width:110px;text-align:center">${money(price)}</b><button class="btn ghost small" data-p="50">+50</button></div>
                  <button class="btn good" style="width:100%" id="sendOffer">📨 Enviar proposta</button></div>`;
              }
            }
          }
          html += '</div>';
        } else if (ph !== 'buy') {
          html += `<div class="sec">Suas cidades (${d.props.length})</div><div style="display:flex;flex-direction:column;gap:8px">${d.props.map((x) => propRow(x)).join('')}</div>`;
        }
        root.innerHTML = html;
        bind();
      },
    },
  });
})();
