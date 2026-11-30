const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// Makes a random 5-character room code like k7x2p
function makeCode() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// Counts how many people are in a room
function countRoom(room) {
  const set = io.sockets.adapter.rooms.get(room);
  return set ? set.size : 0;
}

io.on('connection', (socket) => {

  // Create a new room and send its code back
  socket.on('createRoom', (cb) => {
    cb(makeCode());
  });

  socket.on('join', ({ room, name }) => {
    socket.join(room);
    socket.data.name = name;
    socket.data.room = room;
    io.to(room).emit('system', name + ' joined the room');
    io.to(room).emit('count', countRoom(room));
  });

  socket.on('message', (text) => {
    const { room, name } = socket.data;
    if (!room) return;
    io.to(room).emit('message', {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      name,
      senderId: socket.id,
      text,
      time: Date.now()
    });
  });

  // Emoji reaction on a message
  socket.on('react', ({ id, emoji }) => {
    const { room } = socket.data;
    if (!room) return;
    io.to(room).emit('react', { id, emoji });
  });

  socket.on('disconnect', () => {
    const { room, name } = socket.data;
    if (room) {
      io.to(room).emit('system', name + ' left the room');
      io.to(room).emit('count', countRoom(room));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Running on port ' + PORT));