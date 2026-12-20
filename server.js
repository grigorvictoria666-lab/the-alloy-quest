const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(express.static(path.join(__dirname, "public")));
app.use(express.static(__dirname));

const ROUND_TIME = 18;
const TOTAL_ROUNDS = 15;
const MAX_PLAYERS = 50;

const QUESTIONS = [
  {
    cat: "IDENTIFICĂ ALIAJUL",
    difficulty: "NORMAL",
    q: "Din ce elemente este formată alama?",
    a: ["Cupru și zinc", "Cupru și staniu", "Fier și carbon", "Aluminiu și magneziu"],
    correct: 0,
    explain: "Alama este un aliaj pe bază de cupru și zinc."
  },
  {
    cat: "IDENTIFICĂ ALIAJUL",
    difficulty: "NORMAL",
    q: "Ce aliaj este format în principal din cupru și staniu?",
    a: ["Alamă", "Bronz", "Oțel", "Duraluminiu"],
    correct: 1,
    explain: "Bronzul tradițional este format din cupru și staniu."
  },
  {
    cat: "LABORATOR ATOMIC",
    difficulty: "NORMAL",
    q: "Unde se află atomii într-o soluție solidă interstițială?",
    a: [
      "În spațiile dintre atomii rețelei",
      "Doar la suprafață",
      "În locul tuturor atomilor de fier",
      "În afara cristalului"
    ],
    correct: 0,
    explain: "Atomii mici pot ocupa spațiile dintre atomii rețelei metalice."
  },
  {
    cat: "PROPRIETĂȚI",
    difficulty: "NORMAL",
    q: "Ce element contribuie la rezistența la coroziune a oțelului inoxidabil?",
    a: ["Sodiu", "Crom", "Plumb", "Calciu"],
    correct: 1,
    explain: "Cromul formează un strat protector la suprafață."
  },
  {
    cat: "PROVOCARE",
    difficulty: "HARD",
    q: "De ce este carbonul adăugat în fier pentru obținerea oțelului?",
    a: [
      "Pentru a-l transforma în aluminiu",
      "Pentru a modifica duritatea și rezistența",
      "Pentru a-l face transparent",
      "Pentru a reduce masa la zero"
    ],
    correct: 1,
    explain: "Carbonul modifică proprietățile mecanice ale fierului."
  },
  {
    cat: "APLICAȚII",
    difficulty: "NORMAL",
    q: "Ce aliaj este cunoscut pentru memoria formei?",
    a: ["Fontă", "Nitinol", "Alamă", "Bronz"],
    correct: 1,
    explain: "Nitinolul este un aliaj de nichel și titan."
  },
  {
    cat: "LABORATOR ATOMIC",
    difficulty: "HARD",
    q: "Care este diferența principală dintre o soluție solidă de substituție și una interstițială?",
    a: [
      "În prima atomii înlocuiesc alți atomi, iar în a doua ocupă spațiile libere",
      "Prima conține numai gaze",
      "A doua nu are structură cristalină",
      "Nu există nicio diferență"
    ],
    correct: 0,
    explain: "În substituție atomii înlocuiesc atomi din rețea; în interstițială ocupă spațiile dintre ei."
  },
  {
    cat: "PROPRIETĂȚI",
    difficulty: "NORMAL",
    q: "Ce înseamnă ductilitatea unui material?",
    a: [
      "Capacitatea de a se deforma înainte de rupere",
      "Capacitatea de a pluti",
      "Culoarea metalului",
      "Temperatura de fierbere"
    ],
    correct: 0,
    explain: "Ductilitatea descrie capacitatea de deformare plastică înainte de rupere."
  },
  {
    cat: "MISIUNE SPECIALĂ",
    difficulty: "HARD",
    q: "De ce este duraluminiul util în industria aerospațială?",
    a: [
      "Este foarte dens",
      "Are un raport bun între rezistență și greutate",
      "Este un izolator perfect",
      "Este mai greu decât plumbul"
    ],
    correct: 1,
    explain: "Duraluminiul combină masa relativ redusă cu o rezistență mecanică bună."
  },
  {
    cat: "ADEVĂRAT SAU FALS",
    difficulty: "NORMAL",
    q: "Toate aliajele conțin exclusiv metale.",
    a: ["Adevărat", "Fals"],
    correct: 1,
    explain: "Unele aliaje conțin nemetale, precum carbonul din oțel."
  },
  {
    cat: "PROVOCARE",
    difficulty: "HARD",
    q: "Care este un motiv pentru care reciclarea unor aliaje complexe poate fi dificilă?",
    a: [
      "Nu pot fi încălzite",
      "Separarea elementelor componente poate fi complicată",
      "Sunt întotdeauna radioactive",
      "Nu conțin atomi"
    ],
    correct: 1,
    explain: "Separarea componentelor poate necesita procese tehnice complexe."
  },
  {
    cat: "APLICAȚII",
    difficulty: "NORMAL",
    q: "Ce aliaj este utilizat frecvent la fabricarea tacâmurilor rezistente la coroziune?",
    a: ["Oțel inoxidabil", "Plumb pur", "Sodiu", "Fontă brută"],
    correct: 0,
    explain: "Oțelul inoxidabil este rezistent la coroziune și ușor de întreținut."
  },
  {
    cat: "MISIUNE SPECIALĂ",
    difficulty: "HARD",
    q: "Ce proprietate face bronzul potrivit pentru realizarea unor sculpturi?",
    a: [
      "Se evaporă la temperatura camerei",
      "Poate fi turnat și are rezistență bună la coroziune",
      "Este un gaz",
      "Nu poate fi prelucrat"
    ],
    correct: 1,
    explain: "Bronzul este potrivit pentru turnare și rezistă bine în timp."
  },
  {
    cat: "LABORATOR ATOMIC",
    difficulty: "HARD",
    q: "Ce se poate întâmpla cu proprietățile unui metal atunci când îi modificăm compoziția prin aliere?",
    a: [
      "Rămân întotdeauna identice",
      "Se pot modifica duritatea, rezistența și rezistența la coroziune",
      "Metalul dispare",
      "Se transformă obligatoriu în gaz"
    ],
    correct: 1,
    explain: "Compoziția influențează direct proprietățile fizice și mecanice."
  },
  {
    cat: "FINAL BOSS",
    difficulty: "BOSS",
    q: "Trebuie să alegi un material pentru o piesă de avion: ușoară, dar rezistentă. Ce alegi?",
    a: ["Fontă", "Duraluminiu", "Plumb pur", "Sare"],
    correct: 1,
    explain: "Duraluminiul este utilizat în aplicații aerospațiale datorită raportului rezistență/greutate."
  }
];

// Scări, capcane și portaluri.
// Prima valoare este poziția de intrare, a doua este destinația.

const SPECIAL_TILES = {
  4:  { to: 9,  type: "ladder", name: "ALLOY BOOST" },
  8:  { to: 17, type: "portal", name: "ENERGY PORTAL" },
  12: { to: 19, type: "ladder", name: "METAL ASCENT" },
  15: { to: 7,  type: "trap", name: "MELTDOWN" },
  21: { to: 27, type: "portal", name: "SUPER ALLOY" },
  25: { to: 16, type: "trap", name: "CORROSION" },
  28: { to: 30, type: "ladder", name: "FINAL BOOST" }
};

const rooms = new Map();

function generateCode() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

function cleanQuestion(q) {
  return {
    cat: q.cat,
    difficulty: q.difficulty,
    q: q.q,
    a: q.a
  };
}

function publicState(room) {
  return {
    code: room.code,
    status: room.status,
    round: room.round,
    total: TOTAL_ROUNDS,
    timeLeft: room.timeLeft,
    question: room.status === "playing"
      ? cleanQuestion(QUESTIONS[room.round])
      : null,
    specialTiles: SPECIAL_TILES,
    players: [...room.players.values()].map(p => ({
      id: p.id,
      name: p.name,
      position: p.position,
      score: p.score,
      answered: p.answered,
      answer: p.answer,
      correct: p.correct,
      connected: p.connected,
      lastMove: p.lastMove
    }))
  };
}

function broadcast(room) {
  io.to(room.code).emit("state", publicState(room));
}

function stopTimer(room) {
  if (room.timer) clearInterval(room.timer);
  if (room.transitionTimer) clearTimeout(room.transitionTimer);
  room.timer = null;
  room.transitionTimer = null;
}

function finishGame(room) {
  stopTimer(room);
  room.status = "finished";
  broadcast(room);
}

function advanceRound(room) {
  if (room.status !== "playing") return;

  stopTimer(room);
  room.round++;

  if (room.round >= TOTAL_ROUNDS) {
    finishGame(room);
    return;
  }

  room.timeLeft = ROUND_TIME;

  for (const p of room.players.values()) {
    p.answered = false;
    p.answer = null;
    p.correct = null;
    p.lastMove = null;
  }

  broadcast(room);

  room.timer = setInterval(() => {
    if (room.status !== "playing") return;

    room.timeLeft--;

    if (room.timeLeft <= 0) {
      advanceRound(room);
    } else {
      broadcast(room);
    }
  }, 1000);
}

function scheduleAdvance(room) {
  if (room.transitionTimer || room.status !== "playing") return;

  stopTimer(room);

  room.transitionTimer = setTimeout(() => {
    room.transitionTimer = null;
    advanceRound(room);
  }, 2500);
}

function applyMovement(player, amount) {
  const oldPosition = player.position;
  player.position = Math.min(30, Math.max(1, player.position + amount));

  const tile = SPECIAL_TILES[player.position];

  if (tile) {
    player.position = tile.to;
    player.lastMove = {
      from: oldPosition,
      landing: oldPosition + amount,
      to: tile.to,
      type: tile.type,
      name: tile.name
    };
  } else {
    player.lastMove = {
      from: oldPosition,
      landing: player.position,
      to: player.position,
      type: "normal",
      name: "ADVANCE"
    };
  }
}

io.on("connection", socket => {

  socket.on("createRoom", () => {
    let c;
    do {
      c = generateCode();
    } while (rooms.has(c));

    const room = {
      code: c,
      host: socket.id,
      players: new Map(),
      status: "lobby",
      round: -1,
      timeLeft: ROUND_TIME,
      timer: null,
      transitionTimer: null
    };

    rooms.set(c, room);
    socket.join(c);
    socket.data.room = c;
    socket.data.role = "host";

    socket.emit("created", { code: c });
    broadcast(room);
  });

  socket.on("joinRoom", ({ code, name } = {}) => {
    const room = rooms.get(String(code || "").toUpperCase());

    if (!room) {
      return socket.emit("errorMessage", "Codul camerei nu a fost găsit.");
    }

    if (room.status !== "lobby") {
      return socket.emit("errorMessage", "Jocul a început deja.");
    }

    if (room.players.size >= MAX_PLAYERS) {
      return socket.emit("errorMessage", "Camera este plină.");
    }

    const cleanName = String(name || "").trim().slice(0, 20);

    if (!cleanName) {
      return socket.emit("errorMessage", "Introdu numele tău.");
    }

    const player = {
      id: socket.id,
      name: cleanName,
      position: 1,
      score: 0,
      answered: false,
      answer: null,
      correct: null,
      connected: true,
      lastMove: null
    };

    room.players.set(socket.id, player);

    socket.join(room.code);
    socket.data.room = room.code;
    socket.data.role = "player";

    socket.emit("joined", { code: room.code });
    broadcast(room);
  });

  socket.on("startGame", () => {
    const room = rooms.get(socket.data.room);

    if (!room || room.host !== socket.id || room.status !== "lobby") return;

    if (!room.players.size) {
      return socket.emit("errorMessage", "Așteaptă să intre participanții.");
    }

    room.status = "playing";
    room.round = 0;
    room.timeLeft = ROUND_TIME;

    broadcast(room);

    room.timer = setInterval(() => {
      if (room.status !== "playing") return;

      room.timeLeft--;

      if (room.timeLeft <= 0) {
        advanceRound(room);
      } else {
        broadcast(room);
      }
    }, 1000);
  });

  socket.on("answer", ({ choice } = {}) => {
    const room = rooms.get(socket.data.room);

    if (!room || room.status !== "playing") return;

    const player = room.players.get(socket.id);

    if (!player || player.answered) return;

    const question = QUESTIONS[room.round];
    const selected = Number(choice);

    if (!Number.isInteger(selected) || selected < 0 || selected >= question.a.length) return;

    player.answered = true;
    player.answer = selected;
    player.correct = selected === question.correct;

    if (player.correct) {
      const movement = question.difficulty === "BOSS" ? 4 :
        question.difficulty === "HARD" ? 3 : 2;

      player.score += question.difficulty === "BOSS" ? 300 :
        question.difficulty === "HARD" ? 200 : 100;

      applyMovement(player, movement);
    }

    broadcast(room);

    if ([...room.players.values()].every(p => p.answered || !p.connected)) {
      scheduleAdvance(room);
    }
  });

  socket.on("disconnect", () => {
    const room = rooms.get(socket.data.room);

    if (!room) return;

    if (room.host === socket.id) {
      stopTimer(room);
      rooms.delete(room.code);
      io.to(room.code).emit("roomClosed");
      return;
    }

    const player = room.players.get(socket.id);

    if (player) {
      player.connected = false;
      broadcast(room);
    }
  });
});

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

server.listen(PORT, () => {
  console.log(`The Alloy Quest running on port ${PORT}`);
});
