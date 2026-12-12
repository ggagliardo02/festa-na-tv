// Festa na TV — servidor de salas.
// A TV é quem roda o jogo (estado e regras). O servidor só cria salas,
// controla quem é o host e repassa mensagens entre celulares e TV.
const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 4;
const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 2e6, pingTimeout: 20000 });

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('/tv', (req, res) => res.sendFile(path.join(__dirname, 'public', 'tv.html')));

app.get('/qr.svg', async (req, res) => {
  try {
    const svg = await QRCode.toString(String(req.query.d || ''), { type: 'svg', margin: 1, color: { dark: '#0b1020', light: '#ffffff' } });
    res.type('image/svg+xml').send(svg);
  } catch (e) { res.status(400).send('erro'); }
});

// IPs da rede local, para o QR funcionar quando a TV abre "localhost"
app.get('/info', (req, res) => {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
  }
  res.json({ ips, port: PORT });
});

const rooms = new Map(); // code -> room
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function newCode() {
  let c;
  do { c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); } while (rooms.has(c));
  return c;
}
function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function roomState(room) {
  return {
    code: room.code,
    hostPid: room.hostPid,
    players: [...room.players.values()].map(p => ({ pid: p.pid, connected: !!p.socketId })),
  };
}
function broadcastRoom(room) {
  const st = roomState(room);
  if (room.tv) io.to(room.tv).emit('room:state', st);
  for (const p of room.players.values()) if (p.socketId) io.to(p.socketId).emit('room:state', st);
}
function pickHost(room) {
  const cur = room.players.get(room.hostPid);
  if (cur && cur.socketId) return;
  const next = [...room.players.values()].find(p => p.socketId);
  room.hostPid = next ? next.pid : (cur ? cur.pid : null);
}

io.on('connection', (socket) => {
  socket.data = {};

  // ---------- TV ----------
  socket.on('tv:create', (msg, ack) => {
    let room = msg && msg.code ? rooms.get(String(msg.code).toUpperCase()) : null;
    if (room && room.tvToken !== msg.tvToken) room = null;
    if (!room) {
      const code = newCode();
      room = { code, tv: null, tvToken: rid(), players: new Map(), hostPid: null, order: 0, created: Date.now(), tvGoneAt: null };
      rooms.set(code, room);
    }
    room.tv = socket.id; room.tvGoneAt = null;
    socket.data.role = 'tv'; socket.data.code = room.code;
    socket.join('tv:' + room.code);
    ack && ack({ code: room.code, tvToken: room.tvToken, state: roomState(room) });
    for (const p of room.players.values()) if (p.socketId) io.to(p.socketId).emit('room:tvback');
    broadcastRoom(room);
  });

  socket.on('tv:send', ({ to, data }) => {
    const room = rooms.get(socket.data.code);
    if (!room || socket.data.role !== 'tv') return;
    if (to === 'all') {
      for (const p of room.players.values()) if (p.socketId) io.to(p.socketId).emit('p:msg', data);
    } else {
      const p = room.players.get(to);
      if (p && p.socketId) io.to(p.socketId).emit('p:msg', data);
    }
  });

  // ---------- Celular ----------
  socket.on('p:join', (msg, ack) => {
    const code = String((msg && msg.code) || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return ack && ack({ error: 'Sala não encontrada. Confira o código na TV.' });
    let player = null;
    if (msg.token) player = [...room.players.values()].find(p => p.token === msg.token);
    if (!player) {
      if (room.players.size >= MAX_PLAYERS) {
        // reaproveita vaga de quem saiu há muito tempo
        const gone = [...room.players.values()].find(p => !p.socketId && Date.now() - (p.leftAt || 0) > 120000);
        if (gone) room.players.delete(gone.pid);
        else return ack && ack({ error: 'A sala já tem 4 jogadores.' });
      }
      player = { pid: 'p' + (++room.order), token: rid(), socketId: null, leftAt: null };
      room.players.set(player.pid, player);
      if (!room.hostPid) room.hostPid = player.pid;
    }
    if (player.socketId && player.socketId !== socket.id) {
      const old = io.sockets.sockets.get(player.socketId);
      if (old) { old.emit('p:kicked', 'Você entrou em outro aparelho.'); old.disconnect(true); }
    }
    player.socketId = socket.id; player.leftAt = null;
    socket.data.role = 'phone'; socket.data.code = code; socket.data.pid = player.pid;
    pickHost(room);
    ack && ack({ pid: player.pid, token: player.token, code, state: roomState(room), tvOnline: !!room.tv });
    if (room.tv) io.to(room.tv).emit('tv:msg', { pid: player.pid, data: { t: 'hello', profile: msg.profile || null } });
    broadcastRoom(room);
  });

  socket.on('p:msg', (data) => {
    const room = rooms.get(socket.data.code);
    if (!room || socket.data.role !== 'phone' || !room.tv) return;
    io.to(room.tv).emit('tv:msg', { pid: socket.data.pid, data });
  });

  socket.on('p:leave', () => {
    const room = rooms.get(socket.data.code);
    if (!room || socket.data.role !== 'phone') return;
    room.players.delete(socket.data.pid);
    if (room.hostPid === socket.data.pid) room.hostPid = null;
    pickHost(room);
    if (room.tv) io.to(room.tv).emit('tv:msg', { pid: socket.data.pid, data: { t: 'bye' } });
    socket.data = {};
    broadcastRoom(room);
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    if (!room) return;
    if (socket.data.role === 'tv' && room.tv === socket.id) {
      room.tv = null; room.tvGoneAt = Date.now();
      for (const p of room.players.values()) if (p.socketId) io.to(p.socketId).emit('room:tvgone');
    } else if (socket.data.role === 'phone') {
      const p = room.players.get(socket.data.pid);
      if (p && p.socketId === socket.id) {
        p.socketId = null; p.leftAt = Date.now();
        pickHost(room);
        broadcastRoom(room);
      }
    }
  });
});

// limpa salas abandonadas
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    const anyone = room.tv || [...room.players.values()].some(p => p.socketId);
    if (!anyone && now - (room.tvGoneAt || room.created) > 20 * 60000) rooms.delete(code);
  }
}, 60000);

server.listen(PORT, () => {
  console.log(`\n  Festa na TV rodando na porta ${PORT}`);
  console.log(`  TV:      http://localhost:${PORT}/tv`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  Na rede: http://${a.address}:${PORT}/tv`);
  console.log('');
});
