
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const QUESTIONS = [
  {
    cat: "IDENTIFICĂ ALIAJUL",
    q: "Din ce elemente este formată alama?",
    a: ["Cupru și zinc", "Cupru și staniu", "Fier și carbon", "Aluminiu și magneziu"],
    correct: 0
  },
  {
    cat: "IDENTIFICĂ ALIAJUL",
    q: "Ce aliaj este format în principal din cupru și staniu?",
    a: ["Alamă", "Bronz", "Oțel", "Duraluminiu"],
    correct: 1
  },
  {
    cat: "BAZELE ALIAJELOR",
    q: "Ce reprezintă un aliaj?",
    a: [
      "Un amestec de două sau mai multe elemente, dintre care cel puțin unul este metal",
      "Un metal pur",
      "Un amestec exclusiv de nemetale",
      "Un compus format numai din oxigen"
    ],
    correct: 0
  },
  {
    cat: "BAZELE ALIAJELOR",
    q: "Care este principalul scop al obținerii aliajelor?",
    a: [
      "Schimbarea culorii metalelor",
      "Îmbunătățirea proprietăților materialelor",
      "Reducerea numărului de atomi",
      "Transformarea metalelor în gaze"
    ],
    correct: 1
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 2,
    q: "De ce oțelul este considerat un aliaj, deși conține în principal fier?",
    a: [
      "Pentru că fierul este amestecat cu carbon și poate conține alte elemente",
      "Pentru că este format doar din fier",
      "Pentru că este un nemetal",
      "Pentru că nu are structură cristalină"
    ],
    correct: 0
  },
  {
    cat: "STRUCTURA ALIAJELOR",
    q: "Într-o soluție solidă de substituție, atomii adăugați...",
    a: [
      "Ocupă spațiile libere",
      "Înlocuiesc unii atomi ai metalului de bază",
      "Dispar din structură",
      "Se transformă în molecule de apă"
    ],
    correct: 1
  },
  {
    cat: "STRUCTURA ALIAJELOR",
    q: "Unde se află atomii într-o soluție solidă interstițială?",
    a: [
      "În spațiile dintre atomii rețelei",
      "Doar la suprafață",
      "În locul tuturor atomilor de fier",
      "În afara cristalului"
    ],
    correct: 0
  },
  {
    cat: "STRUCTURA ALIAJELOR",
    q: "Care este un exemplu cunoscut de atom mic care ocupă spațiile interstițiale în fier?",
    a: ["Cuprul", "Carbonul", "Aurul", "Argintul"],
    correct: 1
  },
  {
    cat: "PROPRIETĂȚI",
    q: "Ce înseamnă duritatea unui material?",
    a: [
      "Rezistența la zgâriere și pătrunderea unui corp",
      "Capacitatea de a pluti",
      "Capacitatea de a se evapora",
      "Culoarea materialului"
    ],
    correct: 0
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 2,
    q: "Ce element contribuie la rezistența la coroziune a oțelului inoxidabil?",
    a: ["Sodiu", "Crom", "Plumb", "Calciu"],
    correct: 1
  },
  {
    cat: "PROPRIETĂȚI",
    q: "Ce descrie ductilitatea?",
    a: [
      "Capacitatea de a fi tras în fire fără să se rupă",
      "Capacitatea de a se dizolva în apă",
      "Capacitatea de a deveni transparent",
      "Capacitatea de a absorbi lumina"
    ],
    correct: 0
  },
  {
    cat: "PROPRIETĂȚI",
    q: "Ce este coroziunea?",
    a: [
      "Degradarea unui material prin reacții cu mediul înconjurător",
      "Creșterea masei prin încălzire",
      "Transformarea metalului în plastic",
      "Topirea instantanee a metalului"
    ],
    correct: 0
  },
  {
    cat: "APLICAȚII",
    q: "Ce aliaj este cunoscut pentru memoria formei?",
    a: ["Fontă", "Nitinol", "Alamă", "Bronz"],
    correct: 1
  },
  {
    cat: "APLICAȚII",
    q: "Ce aliaj este utilizat în industria aerospațială datorită raportului bun rezistență/greutate?",
    a: ["Duraluminiu", "Fontă", "Plumb", "Oțel carbon obișnuit"],
    correct: 0
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 3,
    q: "Un avion are nevoie de componente ușoare, dar rezistente. Care este alegerea cea mai potrivită dintre următoarele?",
    a: ["Plumb", "Duraluminiu", "Fontă", "Cupru pur"],
    correct: 1
  },
  {
    cat: "ALIAJE FEROASE",
    q: "Care este elementul principal al aliajelor feroase?",
    a: ["Aluminiu", "Cupru", "Fier", "Zinc"],
    correct: 2
  },
  {
    cat: "ALIAJE FEROASE",
    q: "Care este diferența principală dintre oțel și fontă?",
    a: [
      "Conținutul de carbon",
      "Culoarea",
      "Prezența exclusivă a cuprului",
      "Faptul că fonta nu conține fier"
    ],
    correct: 0
  },
  {
    cat: "ALIAJE FEROASE",
    q: "Care dintre următoarele este un aliaj feros?",
    a: ["Alamă", "Bronz", "Oțel", "Duraluminiu"],
    correct: 2
  },
  {
    cat: "ALIAJE NEFEROASE",
    q: "Care dintre următoarele este un aliaj neferos?",
    a: ["Oțel", "Fontă", "Alamă", "Oțel inoxidabil"],
    correct: 2
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 3,
    q: "Un instrument muzical trebuie să fie rezistent la coroziune și să poată fi prelucrat ușor. Ce aliaj este o alegere potrivită?",
    a: ["Alamă", "Fontă", "Plumb", "Oțel obișnuit"],
    correct: 0
  },
  {
    cat: "UTILIZĂRI",
    q: "De ce este folosit bronzul la fabricarea unor sculpturi și obiecte decorative?",
    a: [
      "Are proprietăți potrivite pentru turnare și rezistență",
      "Este mai ușor decât aerul",
      "Este un material organic",
      "Se dizolvă în apă"
    ],
    correct: 0
  },
  {
    cat: "UTILIZĂRI",
    q: "Unde este utilizat frecvent oțelul?",
    a: [
      "În construcții și infrastructură",
      "Numai în industria alimentară",
      "Doar la fabricarea hârtiei",
      "Exclusiv în medicină"
    ],
    correct: 0
  },
  {
    cat: "UTILIZĂRI",
    q: "De ce se utilizează aliajele de aluminiu în transporturi?",
    a: [
      "Pentru masa redusă și proprietățile mecanice utile",
      "Pentru că sunt întotdeauna mai grele decât fierul",
      "Pentru că nu pot fi deformate",
      "Pentru că sunt lichide la temperatura camerei"
    ],
    correct: 0
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 3,
    q: "Un implant medical trebuie să fie rezistent și compatibil cu organismul. Ce aliaj este cunoscut pentru utilizări biomedicale?",
    a: ["Nitinol", "Fontă cenușie", "Alamă obișnuită", "Plumb"],
    correct: 0
  },
  {
    cat: "ADEVĂRAT SAU FALS",
    q: "Carbonul este un metal.",
    a: ["Adevărat", "Fals"],
    correct: 1
  },
  {
    cat: "ADEVĂRAT SAU FALS",
    q: "Toate aliajele conțin exclusiv metale.",
    a: ["Adevărat", "Fals"],
    correct: 1
  },
  {
    cat: "ADEVĂRAT SAU FALS",
    q: "Alama este un aliaj pe bază de cupru și zinc.",
    a: ["Adevărat", "Fals"],
    correct: 0
  },
  {
    cat: "PROVOCARE SPECIALĂ",
    special: true,
    bonus: 3,
    q: "De ce reciclarea unor aliaje complexe poate fi dificilă?",
    a: [
      "Nu pot fi încălzite",
      "Separarea elementelor componente poate fi complicată",
      "Sunt întotdeauna radioactive",
      "Nu conțin atomi"
    ],
    correct: 1
  },
  {
    cat: "PROVOCARE FINALĂ",
    q: "Care afirmație despre aliaje este corectă?",
    a: [
      "Proprietățile lor depind de compoziție și structură",
      "Toate au aceleași proprietăți",
      "Nu pot fi reciclate",
      "Sunt întotdeauna mai moi decât metalele pure"
    ],
    correct: 0
  },
  {
    cat: "MISIUNEA FINALĂ",
    q: "Ai nevoie de un material pentru o piesă de avion: ușor, rezistent și potrivit pentru aplicații structurale. Ce alegi?",
    a: ["Fontă", "Duraluminiu", "Plumb pur", "Sare"],
    correct: 1
  }
];

const TOTAL = QUESTIONS.length;
const ROUND_SECONDS = 12;
const SPECIAL_POSITIONS = [5, 10, 15, 20, 25, 29];

const rooms = new Map();

const generateCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();

function stopTimer(room) {
  if (room.timer) clearInterval(room.timer);
  if (room.advanceTimeout) clearTimeout(room.advanceTimeout);
  room.timer = null;
  room.advanceTimeout = null;
}

function publicState(room) {
  return {
    code: room.code,
    status: room.status,
    round: room.round,
    total: TOTAL,
    timeLeft: room.timeLeft,
    question: room.status === "playing" ? QUESTIONS[room.round] : null,
    players: [...room.players.values()].map(p => ({
      id: p.id,
      name: p.name,
      position: p.position,
      score: p.score,
      answered: p.answered,
      answer: p.answer,
      correct: p.correct,
      connected: p.connected
    }))
  };
}

function broadcast(room) {
  io.to(room.code).emit("state", publicState(room));
}

function finishGame(room) {
  stopTimer(room);
  room.status = "finished";
  room.timeLeft = 0;
  broadcast(room);
}

function advanceRound(room) {
  if (room.status !== "playing") return;

  stopTimer(room);
  room.round++;

  if (room.round >= TOTAL) {
    finishGame(room);
    return;
  }

  room.timeLeft = ROUND_SECONDS;

  for (const p of room.players.values()) {
    p.answered = false;
    p.answer = null;
    p.correct = null;
  }

  startRoundTimer(room);
  broadcast(room);
}

function startRoundTimer(room) {
  stopTimer(room);

  room.timer = setInterval(() => {
    if (room.status !== "playing") {
      stopTimer(room);
      return;
    }

    room.timeLeft--;

    if (room.timeLeft <= 0) {
      advanceRound(room);
    } else {
      broadcast(room);
    }
  }, 1000);
}

io.on("connection", socket => {

  socket.on("createRoom", () => {
    let code;
    do {
      code = generateCode();
    } while (rooms.has(code));

    const room = {
      code,
      host: socket.id,
      players: new Map(),
      status: "lobby",
      round: -1,
      timeLeft: ROUND_SECONDS,
      timer: null,
      advanceTimeout: null
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.room = code;
    socket.data.role = "host";

    socket.emit("created", { code });
    broadcast(room);
  });

  socket.on("joinRoom", ({ code, name } = {}) => {
    const room = rooms.get(String(code || "").toUpperCase());

    if (!room) {
      socket.emit("errorMessage", "Codul camerei nu a fost găsit.");
      return;
    }

    if (room.status !== "lobby") {
      socket.emit("errorMessage", "Jocul a început deja.");
      return;
    }

    if (room.players.size >= 50) {
      socket.emit("errorMessage", "Camera este plină.");
      return;
    }

    const playerName = String(name || "").trim().slice(0, 20);

    if (!playerName) {
      socket.emit("errorMessage", "Introdu numele tău.");
      return;
    }

    const player = {
      id: socket.id,
      name: playerName,
      position: 1,
      score: 0,
      answered: false,
      answer: null,
      correct: null,
      connected: true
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

    if (!room || room.host !== socket.id || room.status !== "lobby") {
      return;
    }

    if (room.players.size === 0) {
      socket.emit("errorMessage", "Așteaptă să intre cel puțin un participant.");
      return;
    }

    room.round = 0;
    room.status = "playing";
    room.timeLeft = ROUND_SECONDS;

    startRoundTimer(room);
    broadcast(room);
  });

  socket.on("answer", ({ choice } = {}) => {
    const room = rooms.get(socket.data.room);

    if (!room || room.status !== "playing") return;

    const player = room.players.get(socket.id);

    if (!player || player.answered) return;

    const question = QUESTIONS[room.round];
    const selected = Number(choice);

    if (
      !Number.isInteger(selected) ||
      selected < 0 ||
      selected >= question.a.length
    ) return;

    player.answered = true;
    player.answer = selected;
    player.correct = selected === question.correct;

    if (player.correct) {
      player.score += question.special ? 200 : 100;

      const movement = question.special
        ? (question.bonus || 2)
        : 1;

      player.position = Math.min(30, player.position + movement);
    }

    broadcast(room);

    const allAnswered = [...room.players.values()].every(
      p => p.answered || !p.connected
    );

    if (allAnswered && !room.advanceTimeout) {
      if (room.timer) clearInterval(room.timer);
      room.timer = null;

      room.advanceTimeout = setTimeout(() => {
        advanceRound(room);
      }, 1800);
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

      if (room.status === "playing") {
        const allAnswered = [...room.players.values()].every(
          p => p.answered || !p.connected
        );

        if (allAnswered && !room.advanceTimeout) {
          if (room.timer) clearInterval(room.timer);
          room.timer = null;

          room.advanceTimeout = setTimeout(() => {
            advanceRound(room);
          }, 1800);
        }
      }
    }
  });

});

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

server.listen(PORT, () => {
  console.log("The Alloy Quest running on port " + PORT);
});
