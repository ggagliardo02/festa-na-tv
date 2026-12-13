# 🎉 Festa na TV

Jogos de festa para 2 a 4 pessoas. A **TV mostra o jogo** e o **celular de cada um vira o controle** (entra pelo QR code, sem instalar app).

## Jogos (13)

| Jogo | Categoria | Jogadores | Duração |
|---|---|---|---|
| 🏙️ Magnata (estilo Banco Imobiliário, com cidades do Brasil) | Tabuleiro | 2-4 | 30-90 min |
| ✋ Stop! (adedonha) | Palavras | 2-4 | ~6 min |
| 🐉 Arena Monstrix (batalha de monstrinhos 2D por turnos) | Batalha | 2-4 | ~6 min |
| ⛳ Golfe Turbo (minigolfe com poderes) | Esporte | 2-4 | ~6 min |
| 🧠 Quiz Relâmpago | Conhecimento | 2-4 | ~5 min |
| 🎨 Rabisco (um desenha, os outros adivinham) | Desenho | 2-4 | ~5 min |
| 🫵 Quem é Mais Provável? | Festa | 3-4 | ~4 min |
| 🥔 Batata Quente | Festa | 2-4 | ~3 min |
| 🤠 Duelo de Reflexo | Reflexo | 2-4 | ~2 min |
| 🧩 Memória Colorida | Reflexo | 2-4 | ~3 min |
| 🚦 Corrida Sinal Verde | Ação | 2-4 | ~1 min |
| 🫧 Sumô Bolha | Ação | 2-4 | ~2 min |
| 🪙 Pega-Moeda | Ação | 2-4 | 1 min |

- **Host:** o primeiro celular que entra vira o host 👑. Ele escolhe modo, categorias, jogo, opções e começa. Se o host sair, o próximo vira host.
- **Perfil:** cada um escolhe nome, cor, foto (opcional) e um **mascote** (um dos 8 monstrinhos). O mascote é o seu personagem no Sumô, Pega-Moeda, Corrida, Duelo, Batata Quente e nos peões do Magnata.
- **Modos:** *Jogo único* (um jogo) ou *Batalha* (2 jogadores = 3 jogos, 3 = 4 jogos, 4 = 5 jogos, sorteados entre as categorias escolhidas; quem somar mais pontos vence). O Magnata fica fora da batalha porque é longo.
- **Tutorial:** liga/desliga no lobby. Quando ligado, aparece antes de cada jogo na TV e no celular. O botão ❓ mostra as regras a qualquer momento.
- Caiu a internet ou fechou o navegador? É só abrir de novo: a pessoa volta pro mesmo lugar.

## Como rodar em casa (mais fácil)

Precisa do **Node.js 18 ou mais novo** no PC (nodejs.org).

1. Descompacte a pasta e abra um terminal dentro dela.
2. Rode `npm install` (só na primeira vez).
3. Rode `npm start`. O terminal mostra os endereços, por exemplo `http://192.168.0.10:3000/tv`.
4. **Na TV:** abra o navegador da TV nesse endereço `.../tv` (ou ligue o PC na TV com HDMI e abra `http://localhost:3000/tv`). Aperte **Começar a festa** (isso libera o som).
5. **Nos celulares:** escaneie o QR code da TV. Todo mundo precisa estar **no mesmo Wi-Fi** do PC.

Se o celular não abrir: confira se o Windows liberou o Node no firewall (rede privada) quando perguntou.

## Como colocar online (Render, grátis)

Assim funciona sem o PC ligado e até com o celular no 4G.

1. Suba esta pasta num repositório do GitHub (sem a pasta `node_modules`).
2. No Render: **New → Web Service** → escolha o repositório.
3. Build Command: `npm install` · Start Command: `npm start` · Plano: Free.
4. Abra `https://SEU-APP.onrender.com/tv` na TV.

O serviço está ligado ao GitHub: cada commit novo no `main` faz o Render atualizar o site sozinho (uns 3 minutos).

No plano grátis o Render "dorme" depois de um tempo parado: a primeira abertura pode levar uns 30-60 segundos.

## Estrutura

- `server.js`: cria as salas e repassa as mensagens (a TV é quem roda as regras).
- `public/tv.html` + `public/js/tv.js`: tela da TV (lobby, tutorial, placar, batalha).
- `public/index.html` + `public/js/phone.js`: controle no celular.
- `public/games/*.js`: um arquivo por jogo (lógica da TV + telas do celular). Pra criar um jogo novo, copie um desses e registre com `Festa.register({...})`, depois adicione o `<script>` em `tv.html` e `index.html`.
