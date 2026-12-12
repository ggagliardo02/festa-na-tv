// Quem é Mais Provável? — votação social
(function () {
  const P = [
    'dormir no meio de um filme', 'virar famoso na internet', 'esquecer o próprio aniversário', 'chorar num filme de animação',
    'comer a última fatia sem perguntar', 'ganhar uma discussão só no grito', 'se perder usando o GPS', 'rir na hora errada',
    'adotar 10 gatos', 'virar youtuber', 'ganhar na loteria e perder o bilhete', 'mandar mensagem pra pessoa errada',
    'ser o primeiro a sair da festa', 'acordar atrasado no dia mais importante', 'falar com as plantas', 'comer pizza no café da manhã',
    'ficar viciado num jogo novo em 1 dia', 'virar presidente', 'abrir um restaurante', 'sobreviver num apocalipse zumbi',
    'ser o primeiro a morrer num filme de terror', 'cantar alto no chuveiro', 'dançar sozinho na cozinha', 'esquecer onde deixou o celular… com ele na mão',
    'tropeçar no nada', 'fazer uma tatuagem engraçada', 'chorar cortando cebola e dizer que é emoção', 'dar spoiler sem querer',
    'pedir comida e se arrepender na hora', 'virar treinador de time', 'montar uma banda', 'gastar tudo num tênis',
    'trapacear no jogo de tabuleiro', 'ganhar uma maratona de séries', 'conversar com o cachorro como se fosse gente', 'viajar o mundo de mochila',
    'ficar 1 hora escolhendo o que assistir', 'ligar ao invés de mandar áudio', 'mandar áudio de 5 minutos', 'rir da própria piada antes de terminar',
    'virar astronauta', 'ter uma ideia milionária às 3 da manhã', 'colecionar coisas estranhas', 'responder mensagem 3 dias depois',
    'ser preso na sala do escape room', 'ganhar o reality show', 'cozinhar algo e queimar a cozinha', 'comer comida que caiu no chão',
  ];
  Festa.register({
    id: 'provavel', name: 'Quem é Mais Provável?', emoji: '🫵', cat: 'festa', min: 3, max: 4, time: '~4 min',
    desc: 'Aparece uma situação e todo mundo vota em quem tem mais cara de fazer aquilo. Ganha ponto quem votar com a maioria.',
    howTo: [
      'Aparece na TV: <b>"Quem é mais provável de…"</b> e uma situação engraçada.',
      'Vote no celular em quem combina mais (pode votar em você mesmo!).',
      'Ganha <b>1 ponto</b> quem votou na pessoa mais votada.',
      'O mais votado ganha um "título" da rodada. É só zoeira 😄',
    ],
    controls: 'botões com os nomes de todo mundo.',
    options: [{ key: 'n', label: 'Rodadas', choices: [{ v: 6, label: '6' }, { v: 10, label: '10' }, { v: 14, label: '14' }], def: 10, battle: 5 }],
    create(ctx) {
      const pids = ctx.players.map((p) => p.pid);
      const score = Object.fromEntries(pids.map((p) => [p, 0]));
      const titles = Object.fromEntries(pids.map((p) => [p, 0]));
      const deck = Festa.shuffle(P).slice(0, ctx.opts.n);
      let i = -1, votes = {}, live = false, endT = null;
      const root = ctx.root;
      root.innerHTML = `<div class="hud"><div class="title" id="vNum"></div><div id="vChips" style="display:flex;gap:10px"></div></div>
        <div style="position:absolute;left:0;right:0;top:120px;text-align:center;font-size:36px;color:var(--mut)">Quem é mais provável de…</div>
        <div id="vText" style="position:absolute;left:80px;right:80px;top:170px;text-align:center;font-size:62px;font-weight:700;line-height:1.1"></div>
        <div id="vRow" style="position:absolute;left:0;right:0;top:360px;display:flex;justify-content:center;gap:40px"></div>`;
      const $ = (s) => root.querySelector(s);
      const chips = () => ($('#vChips').innerHTML = ctx.chips({ value: (p) => score[p] }));
      function row(showVotes) {
        $('#vRow').innerHTML = pids.map((p) => {
          const got = pids.filter((v) => votes[v] === p);
          return `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:220px">${ctx.avatar(p, 110)}<div style="font-size:26px;font-weight:700">${Festa.esc(ctx.p(p).name)}</div>
            <div style="font-size:22px;color:var(--mut)">${!showVotes ? (votes[p] ? '✅ votou' : '🤔 pensando…') : ''}</div>
            ${showVotes ? `<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center">${got.map((v, k) => `<span class="pop" style="animation-delay:${k * 0.2}s">${ctx.avatar(v, 46)}</span>`).join('')}</div><div style="font-size:30px;font-weight:700">${got.length} voto${got.length === 1 ? '' : 's'}</div>` : ''}</div>`;
        }).join('');
      }
      function next() {
        i++;
        if (i >= deck.length) return ctx.end(score, { labels: Object.fromEntries(pids.map((p) => [p, `${score[p]} pts · ${titles[p]} título(s)`])) });
        votes = {}; live = true;
        $('#vNum').textContent = `🫵 Rodada ${i + 1}/${deck.length}`;
        $('#vText').textContent = deck[i] + '?';
        row(false); chips(); ctx.sfx('whoosh');
        ctx.sendAll('choice', { title: 'Quem é mais provável de…', sub: deck[i] + '?', options: pids.map((p) => ({ v: p, label: Festa.esc(ctx.p(p).name), color: ctx.col(p) })), after: 'Voto enviado! Olha a TV' }, false);
        endT = ctx.after(30000, reveal);
      }
      function reveal() {
        if (!live) return; live = false; ctx.clear(endT);
        const count = {}; for (const v of Object.values(votes)) count[v] = (count[v] || 0) + 1;
        const max = Math.max(0, ...Object.values(count));
        const top = Object.keys(count).filter((p) => count[p] === max);
        for (const v of pids) if (votes[v] && top.includes(votes[v])) { score[v]++; ctx.fx(v, 'flash', { color: '#2fd27a' }); }
        top.forEach((p) => titles[p]++);
        row(true); chips(); ctx.sfx('good');
        if (top.length) ctx.banner(`${top.map((p) => Festa.esc(ctx.p(p).name)).join(' e ')}! 😂`, top.length === 1 ? ctx.col(top[0]) : '#fff', 2600);
        pids.forEach((p) => ctx.wait(p, top.includes(votes[p]) ? '+1 ponto!' : 'Sem ponto dessa vez', top.length ? `O mais votado: ${top.map((x) => ctx.p(x).name).join(' e ')}` : '', top.includes(votes[p]) ? '✅' : '🙃'));
        ctx.after(4500, next);
      }
      return {
        start() { next(); },
        input(pid, d) {
          if (!live || votes[pid] || !pids.includes(d.v)) return;
          votes[pid] = d.v; ctx.sfx('click'); row(false);
          if (pids.every((p) => votes[p] || !ctx.connected(p))) ctx.after(600, reveal);
        },
      };
    },
  });
})();
