
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

const QUESTIONS = [
  { q: "Ce este un aliaj?", a: ["Un amestec de două sau mai multe elemente, dintre care cel puțin unul este metal", "Un metal pur", "Un tip de plastic", "Un compus format doar din nemetale"], correct: 0, explanation: "Aliajele sunt materiale obținute prin combinarea unui metal cu unul sau mai multe elemente." },
  { q: "Care este principalul component al bronzului?", a: ["Fierul", "Cuprul", "Aluminiul", "Zincul"], correct: 1, explanation: "Bronzul este un aliaj pe bază de cupru, de obicei cu staniu." },
  { q: "Din ce este format alama?", a: ["Cupru și zinc", "Fier și carbon", "Aluminiu și magneziu", "Aur și argint"], correct: 0, explanation: "Alama este aliajul dintre cupru și zinc." },
  { q: "Ce element se adaugă fierului pentru a obține oțel?", a: ["Oxigen", "Carbon", "Heliu", "Clor"], correct: 1, explanation: "Oțelul este un aliaj al fierului cu carbon." },
  { q: "Care dintre următoarele este un avantaj al aliajelor?", a: ["Sunt întotdeauna transparente", "Pot avea rezistență și duritate mai mari", "Nu pot fi prelucrate", "Se topesc întotdeauna la temperatura camerei"], correct: 1, explanation: "Combinarea elementelor poate îmbunătăți proprietățile metalului de bază." },
  { q: "Ce aliaj este utilizat frecvent la fabricarea tacâmurilor rezistente la coroziune?", a: ["Oțel inoxidabil", "Bronz", "Fontă brută", "Amalgam"], correct: 0, explanation: "Oțelul inoxidabil conține crom, care contribuie la rezistența la coroziune." },
  { q: "Ce metal se găsește în mod obișnuit în aliajele numite duraluminiu?", a: ["Aluminiu", "Plumb", "Mercur", "Staniu"], correct: 0, explanation: "Duraluminiul este un aliaj pe bază de aluminiu." },
  { q: "De ce se adaugă crom în oțelul inoxidabil?", a: ["Pentru a-l face magnetic", "Pentru a-i crește rezistența la coroziune", "Pentru a-l transforma în plastic", "Pentru a-i reduce densitatea la zero"], correct: 1, explanation: "Cromul formează un strat protector la suprafața oțelului." },
  { q: "Care aliaj este cunoscut pentru utilizarea sa în clopote și instrumente muzicale?", a: ["Bronzul", "Alama de aluminiu", "Oțelul carbon", "Duraluminiul"], correct: 0, explanation: "Bronzul are proprietăți acustice potrivite pentru clopote." },
  { q: "Ce proprietate poate fi îmbunătățită prin aliere?", a: ["Rezistența mecanică", "Culoarea tuturor materialelor în transparent", "Absența masei", "Transformarea în gaz la orice temperatură"], correct: 0, explanation: "Alierea poate modifica duritatea, rezistența, ductilitatea și alte proprietăți." },
  { q: "ÎNTREBARE SPECIALĂ: De ce oțelul inoxidabil rezistă la ruginire?", a: ["Conține crom, care formează o peliculă protectoare", "Nu conține deloc fier", "Este acoperit întotdeauna cu plastic", "Nu intră niciodată în contact cu aerul"], correct: 0, special: true, explanation: "Cromul formează un strat foarte subțire de oxid protector, care limitează coroziunea." },
  { q: "Ce aliaj este folosit în mod tradițional la monede?", a: ["Cupronichel", "Zahăr și sare", "Lemn și fier", "Sticlă și cupru"], correct: 0, explanation: "Cupronichelul este folosit la unele monede datorită rezistenței și aspectului său." },
  { q: "Care este rolul carbonului în oțel?", a: ["Influențează duritatea și rezistența", "Îl face lichid la temperatura camerei", "Îl transformă în cupru", "Elimină complet coroziunea"], correct: 0, explanation: "Conținutul de carbon influențează proprietățile mecanice ale oțelului." },
  { q: "ÎNTREBARE SPECIALĂ: Ce se poate întâmpla dacă un aliaj conține prea mult carbon?", a: ["Poate deveni mai dur, dar și mai fragil", "Devine întotdeauna elastic ca un cauciuc", "Nu mai conține fier", "Se transformă în aluminiu"], correct: 0, special: true, explanation: "Creșterea conținutului de carbon poate spori duritatea, dar poate reduce ductilitatea." },
  { q: "De ce sunt utilizate aliajele de aluminiu în industria aeronautică?", a: ["Au o densitate relativ mică și pot avea rezistență bună", "Sunt mai grele decât plumbul", "Sunt întotdeauna magnetice", "Nu pot fi deformate"], correct: 0, explanation: "Aliajele de aluminiu oferă un raport bun între masă și rezistență." }
];

const SPECIAL_TILES = {
  5: { type: "boost", target: 9, label: "BOOST" },
  10: { type: "trap", target: 7, label: "SLIDE" },
  14: { type: "boost", target: 19, label: "BOOST" },
  20: { type: "trap", target: 16, label: "SLIDE" },
  24: { type: "boost", target: 29, label: "BOOST" }
};

const rooms = new Map();

function makeCode() {
  let code;
  do {
    code = Math.random().toString(36).substring(2, 6).toUpperCase();
  } while (rooms.has(code));
  return code;
}

function publicState(room) {
  return {
    code: room.code,
    status: room.status,
    round: room.round,
    total: QUESTIONS.length,
    timeLeft: room.timeLeft,
    question: room.status === "playing" ? {
      q: QUESTIONS[room.round].q,
      a: QUESTIONS[room.round].a,
      special: !!QUESTIONS[room.round].special
    } : null,
    players: [...room.players.values()].map(p => ({
      id: p.id,
      name: p.name,
      position: p.position,
      score: p.score,
      answered: p.answered,
      lastAnswer: p.lastAnswer,
      lastCorrect: p.lastCorrect
    })),
    specialTiles: SPECIAL_TILES
  };
}

function broadcast(room) {
  io.to(room.code).emit("state", publicState(room));
}

function stopTimer(room) {
  if (room.timer) {
    clearInterval(room.timer);
    room.timer = null;
  }
}

function finishGame(room) {
  stopTimer(room);
  room.status = "finished";
  broadcast(room);
  io.to(room.code).emit("finished", publicState(room));
}

function advanceRound(room) {
  if (!room || room.status !== "playing") return;

  if (room.round + 1 >= QUESTIONS.length ||
      [...room.players.values()].some(p => p.position >= 30)) {
    finishGame(room);
    return;
  }

  room.round++;
  room.timeLeft = 20;

  for (const player of room.players.values()) {
    player.answered = false;
    player.lastAnswer = null;
    player.lastCorrect = null;
  }

  startTimer(room);
  broadcast(room);
}

function startTimer(room) {
  stopTimer(room);

  room.timer = setInterval(() => {
    if (room.status !== "playing") {
      stopTimer(room);
      return;
    }

    room.timeLeft--;

    if (room.timeLeft <= 0) {
      stopTimer(room);
      for (const player of room.players.values()) {
        if (!player.answered) {
          player.answered = true;
          player.lastAnswer = "Timp expirat";
          player.lastCorrect = false;
        }
      }
      broadcast(room);
      setTimeout(() => advanceRound(room), 1800);
    } else {
      broadcast(room);
    }
  }, 1000);
}

io.on("connection", socket => {
  socket.on("createGame", (name, callback) => {
    const code = makeCode();
    const room = {
      code,
      hostId: socket.id,
      status: "lobby",
      round: 0,
      timeLeft: 20,
      players: new Map(),
      timer: null,
      advanceTimeout: null
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = "host";

    if (typeof callback === "function") callback({ ok: true, code });
    socket.emit("created", { code });
    broadcast(room);
  });

  socket.on("joinGame", ({ code, name }, callback) => {
    code = String(code || "").trim().toUpperCase();
    name = String(name || "").trim().slice(0, 18);

    const room = rooms.get(code);

    if (!room) {
      if (typeof callback === "function") callback({ ok: false, message: "Room not found." });
      return;
    }
    if (room.status !== "lobby") {
      if (typeof callback === "function") callback({ ok: false, message: "The game has already started." });
      return;
    }
    if (!name) {
      if (typeof callback === "function") callback({ ok: false, message: "Enter your name." });
      return;
    }

    const player = {
      id: socket.id,
      name,
      position: 0,
      score: 0,
      answered: false,
      lastAnswer: null,
      lastCorrect: null
    };

    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = "player";

    if (typeof callback === "function") callback({ ok: true, code, name });
    socket.emit("joined", { code, name });
    broadcast(room);
  });

  socket.on("startGame", (data, callback) => {
    if (typeof data === "function") {
      callback = data;
    }

    const code = socket.data.roomCode;
    const room = rooms.get(code);

    if (!room || room.hostId !== socket.id) {
      if (typeof callback === "function") callback({ ok: false, message: "Only the host can start the game." });
      return;
    }
    if (room.status !== "lobby") {
      if (typeof callback === "function") callback({ ok: false, message: "The game has already started." });
      return;
    }
    if (room.players.size === 0) {
      if (typeof callback === "function") callback({ ok: false, message: "Wait for at least one participant." });
      return;
    }

    room.status = "playing";
    room.round = 0;
    room.timeLeft = 20;

    for (const player of room.players.values()) {
      player.position = 0;
      player.score = 0;
      player.answered = false;
      player.lastAnswer = null;
      player.lastCorrect = null;
    }

    if (typeof callback === "function") callback({ ok: true });
    startTimer(room);
    broadcast(room);
  });

  socket.on("answer", ({ answer }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "playing") return;

    const player = room.players.get(socket.id);
    if (!player || player.answered) return;

    const question = QUESTIONS[room.round];
    const selected = Number(answer);
    const correct = selected === question.correct;

    player.answered = true;
    player.lastAnswer = Number.isInteger(selected) && question.a[selected] ? question.a[selected] : "Fără răspuns";
    player.lastCorrect = correct;

    if (correct) {
      player.score += 100;

      // Întrebările speciale oferă un avans mai mare.
      const movement = question.special ? 3 : (room.round % 3 === 0 ? 2 : 1);
      player.position = Math.min(30, player.position + movement);

      // Scări și capcane de pe tablă.
      const tile = SPECIAL_TILES[player.position];
      if (tile) {
        player.position = tile.target;
      }
    }

    broadcast(room);

    const allAnswered = [...room.players.values()].every(p => p.answered);
    if (allAnswered) {
      stopTimer(room);
      if (room.advanceTimeout) clearTimeout(room.advanceTimeout);
      room.advanceTimeout = setTimeout(() => advanceRound(room), 1800);
    }
  });

  socket.on("nextRound", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== "playing") return;

    stopTimer(room);
    if (room.advanceTimeout) clearTimeout(room.advanceTimeout);
    advanceRound(room);
  });

  socket.on("disconnect", () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;

    if (room.hostId === socket.id) {
      stopTimer(room);
      if (room.advanceTimeout) clearTimeout(room.advanceTimeout);
      io.to(code).emit("roomClosed");
      rooms.delete(code);
      return;
    }

    room.players.delete(socket.id);
    broadcast(room);

    if (room.status === "playing" && room.players.size > 0 &&
        [...room.players.values()].every(p => p.answered)) {
      stopTimer(room);
      if (room.advanceTimeout) clearTimeout(room.advanceTimeout);
      room.advanceTimeout = setTimeout(() => advanceRound(room), 1500);
    }
  });
});

server.listen(PORT, () => {
  console.log(`The Alloy Quest running on port ${PORT}`);
});
