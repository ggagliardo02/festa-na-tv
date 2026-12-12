// Código compartilhado entre TV e celular
(function () {
  const F = (window.Festa = window.Festa || {});

  F.COLORS = [
    { id: 'vermelho', name: 'Vermelho', hex: '#ff4d5e' },
    { id: 'azul', name: 'Azul', hex: '#3d8bff' },
    { id: 'verde', name: 'Verde', hex: '#2fd27a' },
    { id: 'amarelo', name: 'Amarelo', hex: '#ffc93d' },
    { id: 'roxo', name: 'Roxo', hex: '#a66bff' },
    { id: 'laranja', name: 'Laranja', hex: '#ff8a3d' },
    { id: 'rosa', name: 'Rosa', hex: '#ff6fcf' },
    { id: 'ciano', name: 'Ciano', hex: '#2fd6e0' },
  ];
  F.colorHex = (id) => (F.COLORS.find((c) => c.id === id) || F.COLORS[1]).hex;

  F.CATEGORIES = [
    { id: 'tabuleiro', name: 'Tabuleiro', emoji: '🎲' },
    { id: 'festa', name: 'Festa', emoji: '🎉' },
    { id: 'palavras', name: 'Palavras', emoji: '🔤' },
    { id: 'conhecimento', name: 'Conhecimento', emoji: '🧠' },
    { id: 'desenho', name: 'Desenho', emoji: '🎨' },
    { id: 'reflexo', name: 'Reflexo', emoji: '⚡' },
    { id: 'acao', name: 'Ação', emoji: '🏃' },
    { id: 'esporte', name: 'Esporte', emoji: '⛳' },
    { id: 'batalha', name: 'Batalha', emoji: '⚔️' },
  ];

  // Registro de jogos. Cada arquivo em /games chama Festa.register({...})
  F.games = {};
  F.order = [];
  F.register = (def) => {
    def.phone = def.phone || {};
    F.games[def.id] = def;
    F.order.push(def.id);
  };

  // ---------- utilidades ----------
  F.rand = (a, b) => a + Math.random() * (b - a);
  F.randi = (a, b) => Math.floor(F.rand(a, b + 1));
  F.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  F.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  F.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  F.norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  F.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  F.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  F.money = (n) => '$' + Math.round(n).toLocaleString('pt-BR');

  // Avatar: foto ou inicial na cor do jogador
  F.avatarHTML = (p, size = 64, extra = '') => {
    if (!p) return '';
    const c = F.colorHex(p.color);
    const inner = p.photo
      ? `<img src="${p.photo}" alt="">`
      : `<span style="font-size:${Math.round(size * 0.48)}px">${F.esc((p.name || '?').trim().charAt(0).toUpperCase())}</span>`;
    return `<div class="avatar ${extra}" style="width:${size}px;height:${size}px;--c:${c};border-color:${c};background:${p.photo ? '#000' : c}">${inner}</div>`;
  };

  // Mascote (monstrinho 2D) como imagem pronta, com cache
  F.MASCOT_IDS = ['fagulho', 'pingua', 'brotinho', 'zapurico', 'pedrugo', 'ventania', 'gelinho', 'sombrio'];
  const monCache = {};
  F.monImg = (id, size = 80, face = 1) => {
    if (!id || !F.drawMon) return '';
    const k = id + size + face;
    if (!monCache[k]) {
      const c = document.createElement('canvas'); c.width = c.height = size * 2;
      F.drawMon(c.getContext('2d'), id, size, size * 1.9, size * 1.75, 0.4, { face });
      monCache[k] = c.toDataURL();
    }
    return monCache[k];
  };
  F.monHTML = (id, size = 80, face = 1, extra = '') => (id ? `<img src="${F.monImg(id, size, face)}" width="${size}" height="${size}" style="display:block;${extra}" alt="">` : '');

  // ---------- sons sintetizados (sem arquivos) ----------
  let actx = null;
  F.audioOn = true;
  F.unlockAudio = () => {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) {}
  };
  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slide = 0) {
    if (!actx || !F.audioOn) return;
    const t0 = actx.currentTime + when;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(actx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol = 0.2, when = 0) {
    if (!actx || !F.audioOn) return;
    const len = Math.floor(actx.sampleRate * dur);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = actx.createBufferSource(); s.buffer = buf;
    const g = actx.createGain(); g.gain.value = vol;
    s.connect(g).connect(actx.destination);
    s.start(actx.currentTime + when);
  }
  F.sfx = (name) => {
    if (!actx) return;
    switch (name) {
      case 'click': tone(660, 0.06, 'square', 0.06); break;
      case 'join': tone(523, 0.1, 'triangle', 0.15); tone(784, 0.15, 'triangle', 0.15, 0.08); break;
      case 'coin': tone(988, 0.07, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0.07); break;
      case 'pay': tone(400, 0.12, 'sawtooth', 0.07, 0, -150); break;
      case 'good': tone(660, 0.1, 'triangle', 0.15); tone(880, 0.1, 'triangle', 0.15, 0.09); tone(1175, 0.2, 'triangle', 0.15, 0.18); break;
      case 'bad': tone(300, 0.18, 'sawtooth', 0.1); tone(200, 0.3, 'sawtooth', 0.1, 0.15); break;
      case 'tick': tone(1200, 0.03, 'square', 0.05); break;
      case 'dice': for (let i = 0; i < 6; i++) noise(0.04, 0.12, i * 0.07); break;
      case 'step': tone(500 + Math.random() * 80, 0.05, 'triangle', 0.08); break;
      case 'boom': noise(0.6, 0.45); tone(90, 0.5, 'sine', 0.3, 0, -50); break;
      case 'go': tone(880, 0.25, 'square', 0.12); break;
      case 'ready': tone(440, 0.15, 'square', 0.08); break;
      case 'whoosh': tone(300, 0.25, 'sine', 0.1, 0, 600); break;
      case 'hit': noise(0.08, 0.3); tone(160, 0.12, 'square', 0.12, 0, -80); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.15, i * 0.12)); tone(1319, 0.5, 'triangle', 0.15, 0.5); break;
      case 'build': tone(400, 0.06, 'square', 0.1); tone(600, 0.06, 'square', 0.1, 0.07); tone(800, 0.12, 'square', 0.1, 0.14); break;
      case 'simon0': tone(330, 0.3, 'triangle', 0.18); break;
      case 'simon1': tone(415, 0.3, 'triangle', 0.18); break;
      case 'simon2': tone(494, 0.3, 'triangle', 0.18); break;
      case 'simon3': tone(587, 0.3, 'triangle', 0.18); break;
      case 'putt': tone(220, 0.08, 'triangle', 0.2); noise(0.03, 0.1); break;
      case 'cup': tone(784, 0.1, 'sine', 0.2); tone(1047, 0.1, 'sine', 0.2, 0.1); tone(1568, 0.3, 'sine', 0.2, 0.2); break;
      case 'splash': noise(0.4, 0.25); break;
      default: tone(600, 0.05, 'sine', 0.05);
    }
  };
  F.tone = tone;
})();
