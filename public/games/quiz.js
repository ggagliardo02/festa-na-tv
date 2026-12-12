// Quiz Relâmpago — perguntas com 4 alternativas, quanto mais rápido mais pontos
(function () {
  // [pergunta, certa, errada, errada, errada, tema]
  const Q = [
    ['Qual é o maior planeta do Sistema Solar?', 'Júpiter', 'Saturno', 'Netuno', 'Terra', 'Ciência'],
    ['Quantas patas tem uma aranha?', '8', '6', '10', '12', 'Natureza'],
    ['Qual é a capital do Brasil?', 'Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador', 'Brasil'],
    ['Qual país tem mais títulos de Copa do Mundo masculina?', 'Brasil', 'Alemanha', 'Itália', 'Argentina', 'Esportes'],
    ['Quantos jogadores de cada time ficam em quadra no basquete?', '5', '6', '7', '4', 'Esportes'],
    ['Qual é o gás que as plantas absorvem do ar para fazer fotossíntese?', 'Gás carbônico', 'Oxigênio', 'Hélio', 'Nitrogênio', 'Ciência'],
    ['Quantos lados tem um hexágono?', '6', '5', '7', '8', 'Matemática'],
    ['Qual é o maior oceano do mundo?', 'Pacífico', 'Atlântico', 'Índico', 'Ártico', 'Geografia'],
    ['Em que continente fica o Egito?', 'África', 'Ásia', 'Europa', 'Oceania', 'Geografia'],
    ['Quem pintou a Mona Lisa?', 'Leonardo da Vinci', 'Michelangelo', 'Van Gogh', 'Picasso', 'Arte'],
    ['Qual animal é conhecido como o "rei da selva"?', 'Leão', 'Tigre', 'Elefante', 'Gorila', 'Natureza'],
    ['Qual é o resultado de 7 × 8?', '56', '54', '48', '64', 'Matemática'],
    ['Qual é o maior mamífero do mundo?', 'Baleia-azul', 'Elefante-africano', 'Girafa', 'Tubarão-baleia', 'Natureza'],
    ['Qual é o idioma oficial do México?', 'Espanhol', 'Português', 'Inglês', 'Francês', 'Geografia'],
    ['Quantos minutos tem uma hora?', '60', '100', '30', '90', 'Geral'],
    ['Qual destes NÃO é um mamífero?', 'Tubarão', 'Golfinho', 'Morcego', 'Baleia', 'Natureza'],
    ['Em que ano o Brasil foi descoberto pelos portugueses (chegada de Cabral)?', '1500', '1492', '1822', '1550', 'Brasil'],
    ['Em que ano foi a Independência do Brasil?', '1822', '1889', '1500', '1888', 'Brasil'],
    ['Qual é o planeta conhecido como "planeta vermelho"?', 'Marte', 'Vênus', 'Mercúrio', 'Júpiter', 'Ciência'],
    ['Qual é o símbolo químico da água?', 'H₂O', 'CO₂', 'O₂', 'NaCl', 'Ciência'],
    ['Qual é o rio mais volumoso do mundo?', 'Amazonas', 'Nilo', 'Mississípi', 'Yangtzé', 'Geografia'],
    ['Quantos estados tem o Brasil (sem contar o Distrito Federal)?', '26', '27', '25', '24', 'Brasil'],
    ['Qual é o personagem principal da série de jogos "The Legend of Zelda"?', 'Link', 'Zelda', 'Ganon', 'Mario', 'Games'],
    ['Em Minecraft, qual criatura verde explode quando chega perto?', 'Creeper', 'Zumbi', 'Enderman', 'Esqueleto', 'Games'],
    ['Qual empresa criou o PlayStation?', 'Sony', 'Nintendo', 'Microsoft', 'Sega', 'Games'],
    ['Qual empresa criou o Xbox?', 'Microsoft', 'Sony', 'Nintendo', 'Apple', 'Games'],
    ['Qual é o nome do encanador mais famoso dos games?', 'Mario', 'Sonic', 'Kirby', 'Crash', 'Games'],
    ['Em qual jogo os jogadores constroem estruturas durante a batalha e dançam "emotes"?', 'Fortnite', 'FIFA', 'Tetris', 'Pac-Man', 'Games'],
    ['No xadrez, qual peça só anda na diagonal?', 'Bispo', 'Torre', 'Cavalo', 'Rei', 'Jogos'],
    ['Quantas casas tem um tabuleiro de xadrez?', '64', '81', '100', '49', 'Jogos'],
    ['Quanto vale uma cesta feita de fora da linha dos três pontos no basquete?', '3 pontos', '2 pontos', '4 pontos', '1 ponto', 'Esportes'],
    ['Qual esporte usa um "shuttlecock" (peteca)?', 'Badminton', 'Tênis', 'Squash', 'Vôlei', 'Esportes'],
    ['Quantos anéis tem a bandeira olímpica?', '5', '4', '6', '7', 'Esportes'],
    ['Qual é a cor que se forma misturando azul e amarelo?', 'Verde', 'Roxo', 'Laranja', 'Marrom', 'Arte'],
    ['Qual é o osso mais longo do corpo humano?', 'Fêmur', 'Úmero', 'Tíbia', 'Coluna', 'Ciência'],
    ['Quantos dentes tem um adulto normalmente (com sisos)?', '32', '28', '36', '24', 'Ciência'],
    ['Qual destes é um instrumento de corda?', 'Violino', 'Flauta', 'Trompete', 'Tambor', 'Música'],
    ['Quantas notas musicais principais existem (dó, ré, mi…)?', '7', '8', '5', '12', 'Música'],
    ['Qual é a moeda oficial do Japão?', 'Iene', 'Yuan', 'Won', 'Rupia', 'Geografia'],
    ['Qual país tem o formato parecido com uma bota?', 'Itália', 'Espanha', 'Grécia', 'Portugal', 'Geografia'],
    ['Qual é a montanha mais alta do mundo?', 'Monte Everest', 'K2', 'Aconcágua', 'Kilimanjaro', 'Geografia'],
    ['Qual é o menor país do mundo?', 'Vaticano', 'Mônaco', 'San Marino', 'Malta', 'Geografia'],
    ['De onde vem o chocolate?', 'Cacau', 'Café', 'Baunilha', 'Amendoim', 'Comida'],
    ['Qual fruta é usada para fazer guacamole?', 'Abacate', 'Limão', 'Manga', 'Kiwi', 'Comida'],
    ['Qual é o prato típico feito com feijão-preto e carnes de porco?', 'Feijoada', 'Moqueca', 'Acarajé', 'Vatapá', 'Comida'],
    ['Pão de queijo é um quitute típico de qual estado?', 'Minas Gerais', 'Bahia', 'Pará', 'Rio Grande do Sul', 'Comida'],
    ['Qual destes é o maior bioma do Brasil?', 'Amazônia', 'Cerrado', 'Caatinga', 'Pampa', 'Brasil'],
    ['Qual cidade brasileira é famosa pelo Cristo Redentor?', 'Rio de Janeiro', 'Salvador', 'Belo Horizonte', 'Curitiba', 'Brasil'],
    ['Quantas horas tem um dia?', '24', '12', '48', '20', 'Geral'],
    ['Quantos dias tem um ano bissexto?', '366', '365', '360', '364', 'Geral'],
    ['Qual é o metal mais usado em fios elétricos de casa?', 'Cobre', 'Ouro', 'Ferro', 'Alumínio', 'Ciência'],
    ['O que a abelha produz?', 'Mel', 'Leite', 'Seda', 'Cera de carro', 'Natureza'],
    ['Qual inseto passa pela fase de lagarta antes de virar adulto?', 'Borboleta', 'Formiga-soldado', 'Aranha', 'Escorpião', 'Natureza'],
    ['Qual é o animal terrestre mais rápido?', 'Guepardo', 'Leão', 'Cavalo', 'Avestruz', 'Natureza'],
    ['Quanto é 15 + 27?', '42', '32', '43', '52', 'Matemática'],
    ['Quanto é metade de 150?', '75', '50', '70', '85', 'Matemática'],
    ['Qual destes números é primo?', '13', '15', '21', '27', 'Matemática'],
    ['Quanto é 9 ao quadrado?', '81', '18', '72', '99', 'Matemática'],
    ['Qual é a estrela mais próxima da Terra?', 'Sol', 'Lua', 'Sírius', 'Alfa Centauri', 'Ciência'],
    ['O que a Lua faz em volta da Terra?', 'Gira em órbita', 'Fica parada', 'Pisca', 'Esquenta a Terra', 'Ciência'],
    ['Quem é conhecido como "Rei do Futebol"?', 'Pelé', 'Maradona', 'Zico', 'Ronaldo', 'Esportes'],
    ['Qual time da NBA Michael Jordan levou a seis títulos?', 'Chicago Bulls', 'Los Angeles Lakers', 'Boston Celtics', 'Miami Heat', 'Esportes'],
    ['Qual é o nome do campeonato nacional de basquete masculino no Brasil?', 'NBB', 'Brasileirão', 'Superliga', 'Copa do Brasil', 'Esportes'],
    ['Quantos pontos vale um lance livre no basquete?', '1', '2', '3', '0,5', 'Esportes'],
    ['Em qual esporte existe o "ace"?', 'Tênis', 'Basquete', 'Futebol', 'Natação', 'Esportes'],
    ['Qual destes jogos é de cartas?', 'Truco', 'Damas', 'Xadrez', 'Ludo', 'Jogos'],
    ['Quantas cores tem o arco-íris (tradicionalmente)?', '7', '5', '6', '8', 'Ciência'],
    ['Qual é o órgão que bombeia o sangue no corpo?', 'Coração', 'Pulmão', 'Fígado', 'Rim', 'Ciência'],
    ['O que significa a sigla "Wi-Fi" na prática?', 'Internet sem fio', 'Cabo de rede', 'Bateria extra', 'Tela touch', 'Tecnologia'],
    ['Qual destes é um sistema operacional de celular?', 'Android', 'Excel', 'Chrome', 'YouTube', 'Tecnologia'],
    ['Qual tecla do computador apaga o caractere antes do cursor?', 'Backspace', 'Shift', 'Tab', 'Esc', 'Tecnologia'],
    ['Em que país fica a Torre Eiffel?', 'França', 'Itália', 'Inglaterra', 'Alemanha', 'Geografia'],
    ['A Estátua da Liberdade fica em qual cidade?', 'Nova York', 'Washington', 'Paris', 'Londres', 'Geografia'],
    ['Qual é o animal símbolo da Austrália, que pula e tem bolsa?', 'Canguru', 'Coala', 'Ornitorrinco', 'Emu', 'Natureza'],
    ['O que o termômetro mede?', 'Temperatura', 'Peso', 'Altura', 'Velocidade', 'Ciência'],
    ['Água ferve a quantos graus Celsius ao nível do mar?', '100 °C', '90 °C', '50 °C', '120 °C', 'Ciência'],
    ['Água congela a quantos graus Celsius?', '0 °C', '10 °C', '-10 °C', '4 °C', 'Ciência'],
    ['Qual destes é um réptil?', 'Jacaré', 'Sapo', 'Salamandra', 'Pinguim', 'Natureza'],
  ];
  const SHAPES = ['▲', '◆', '●', '■'];
  const COLS = ['#ff4d5e', '#3d8bff', '#ffc93d', '#2fd27a'];

  Festa.register({
    id: 'quiz', name: 'Quiz Relâmpago', emoji: '🧠', cat: 'conhecimento', min: 2, max: 4, time: '~5 min',
    desc: 'Perguntas de tudo um pouco: games, esportes, Brasil, ciência. Acertou rápido = mais pontos.',
    howTo: [
      'A pergunta aparece na TV com 4 respostas, cada uma com uma <b>cor e símbolo</b>.',
      'Toque no celular o botão da resposta certa.',
      'Acertar vale pontos. <b>Quanto mais rápido, mais pontos</b>.',
      'Não dá pra mudar depois de tocar, então pensa rápido mas com calma 😄',
    ],
    controls: 'quatro botões coloridos com a resposta escrita.',
    options: [
      { key: 'n', label: 'Perguntas', choices: [{ v: 8, label: '8' }, { v: 12, label: '12' }, { v: 16, label: '16' }], def: 12, battle: 6 },
      { key: 't', label: 'Tempo por pergunta', choices: [{ v: 12, label: 'Rápido (12s)' }, { v: 20, label: 'Normal (20s)' }, { v: 30, label: 'Com calma (30s)' }], def: 20, battle: 15 },
    ],

    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const score = Object.fromEntries(pids.map((p) => [p, 0]));
      const deck = Festa.shuffle(Q).slice(0, ctx.opts.n);
      const T = ctx.opts.t || 15;
      let qi = -1, cur = null, answers = {}, t0 = 0, live = false, tick = null, endT = null;
      const root = ctx.root;
      root.innerHTML = `<div class="hud"><div class="title" id="qNum">🧠 Quiz</div><div id="qChips" style="display:flex;gap:10px"></div><div id="qTime" class="timer"></div></div>
        <div id="qTheme" style="position:absolute;left:0;right:0;top:92px;text-align:center;font-size:22px;color:var(--mut)"></div>
        <div id="qText" style="position:absolute;left:80px;right:80px;top:130px;height:190px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:48px;font-weight:700;line-height:1.15"></div>
        <div id="qOpts" style="position:absolute;left:80px;right:80px;top:350px;display:grid;grid-template-columns:1fr 1fr;gap:18px"></div>`;
      const $ = (s) => root.querySelector(s);
      function chips() { $('#qChips').innerHTML = ctx.chips({ value: (p) => score[p] + (live && answers[p] ? ' ✓' : '') }); }
      function next() {
        qi++;
        if (qi >= deck.length) return ctx.end(score);
        const q = deck[qi];
        const opts = Festa.shuffle([q[1], q[2], q[3], q[4]]);
        cur = { text: q[0], opts, right: opts.indexOf(q[1]), theme: q[5] };
        answers = {}; live = true; t0 = performance.now();
        $('#qNum').textContent = `🧠 Pergunta ${qi + 1}/${deck.length}`;
        $('#qTheme').textContent = cur.theme;
        $('#qText').textContent = cur.text;
        $('#qOpts').innerHTML = opts.map((o, i) => `<div id="qo${i}" style="background:${COLS[i]};border-radius:22px;padding:18px 22px;font-size:34px;font-weight:700;display:flex;align-items:center;gap:16px;min-height:110px;transition:opacity .3s,transform .3s;color:${i === 2 ? '#1b1b1b' : '#fff'}"><span style="font-size:40px">${SHAPES[i]}</span><span>${Festa.esc(o)}</span><span id="qv${i}" style="margin-left:auto;display:flex;gap:4px"></span></div>`).join('');
        chips();
        ctx.sfx('whoosh');
        ctx.sendAll('ans', { opts: opts.map((o, i) => ({ label: o, shape: SHAPES[i], color: COLS[i] })), timer: T });
        let left = T;
        $('#qTime').textContent = left; $('#qTime').classList.remove('low');
        tick = ctx.every(1000, () => { left--; $('#qTime').textContent = Math.max(0, left); if (left <= 5) { $('#qTime').classList.add('low'); ctx.sfx('tick'); } });
        endT = ctx.after(T * 1000, reveal);
      }
      function reveal() {
        if (!live) return;
        live = false; ctx.clear(tick); ctx.clear(endT);
        for (let i = 0; i < 4; i++) { const el = $('#qo' + i); if (i !== cur.right) { el.style.opacity = '.25'; } else el.style.transform = 'scale(1.04)'; }
        for (const p of pids) {
          const a = answers[p];
          if (a != null) $('#qv' + a.i).insertAdjacentHTML('beforeend', ctx.avatar(p, 44));
          const ok = a && a.i === cur.right;
          const pts = ok ? Math.round(500 + 500 * Math.max(0, 1 - a.ms / (T * 1000))) : 0;
          score[p] += pts;
          ctx.send(p, 'reveal', { ok, pts, right: cur.opts[cur.right], none: !a });
          if (ok) ctx.fx(p, 'flash', { color: '#2fd27a' }); else ctx.fx(p, 'vibrate', { ms: 200 });
        }
        ctx.sfx(pids.some((p) => answers[p] && answers[p].i === cur.right) ? 'good' : 'bad');
        chips();
        ctx.after(3800, next);
      }
      return {
        start() { next(); },
        input(pid, d) {
          if (!live || answers[pid] || d.v == null) return;
          answers[pid] = { i: +d.v, ms: performance.now() - t0 };
          ctx.sfx('click'); chips();
          if (pids.every((p) => answers[p] || !ctx.connected(p))) ctx.after(500, reveal);
        },
      };
    },
    phone: {
      ans(root, d, api) {
        root.innerHTML = `<div class="scr-title">Qual é a certa?</div><div class="scr-sub">Olha a pergunta na TV</div>${api.timerBar(d.timer)}<div class="choices"></div>`;
        const box = root.querySelector('.choices');
        d.opts.forEach((o, i) => {
          const b = Festa.el(`<button class="choice" style="background:${o.color};${i === 2 ? 'color:#1b1b1b;' : ''}flex-direction:row;justify-content:flex-start;gap:14px;font-size:22px;min-height:80px"><span style="font-size:30px">${o.shape}</span><span>${api.esc(o.label)}</span></button>`);
          b.onclick = () => { api.send({ v: i }); api.vibrate(25); box.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.disabled = false; b.classList.add('picked'); root.querySelector('.scr-sub').textContent = 'Resposta enviada! 🤞'; };
          box.appendChild(b);
        });
      },
      reveal(root, d) {
        root.innerHTML = `<div class="result"><div class="e pop">${d.ok ? '✅' : d.none ? '⏰' : '❌'}</div><h2>${d.ok ? `+${d.pts} pontos!` : d.none ? 'Não respondeu' : 'Errou!'}</h2><p class="mut">Resposta certa: <b>${Festa.esc(d.right)}</b></p></div>`;
      },
    },
  });
})();
