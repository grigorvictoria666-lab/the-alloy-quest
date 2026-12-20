
const socket = io();

const $ = id => document.getElementById(id);

let role = null;
let roomCode = null;
let lastRound = -1;
let answered = false;
let latestState = null;

const show = id => $(id).classList.remove("hidden");
const hide = id => $(id).classList.add("hidden");

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  setTimeout(() => $("toast").style.display = "none", 3000);
}

function element(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}

$("hostBtn").onclick = () => {
  role = "host";
  socket.emit("createRoom");
};

$("joinBtn").onclick = () => {
  const code = $("roomInput").value.trim().toUpperCase();
  const name = $("nameInput").value.trim();

  if (!code || !name) {
    $("homeError").textContent = "Introdu codul jocului și numele.";
    return;
  }

  role = "player";
  socket.emit("joinRoom", { code, name });
};

$("roomInput").addEventListener("input", e => {
  e.target.value = e.target.value.toUpperCase();
});

$("startBtn").onclick = () => {
  $("startBtn").disabled = true;
  socket.emit("startGame");
};

socket.on("created", data => {
  roomCode = data.code;
  hide("home");
  show("host");
  $("hostCode").textContent = roomCode;
});

socket.on("joined", data => {
  roomCode = data.code;
  hide("home");
  show("player");
  $("playerCode").textContent = roomCode;
});

socket.on("errorMessage", message => {
  if (!$("home").classList.contains("hidden")) {
    $("homeError").textContent = message;
  } else {
    toast(message);
  }
});

socket.on("connect", () => {
  if (role && !roomCode) {
    toast("Conexiunea a fost restabilită. Reîncearcă.");
  }
});

function renderBoard(players, boardId) {
  const board = $(boardId);
  board.innerHTML = "";

  // Tabla este construită în zig-zag, ca în jocurile clasice.
  for (let row = 4; row >= 0; row--) {
    const numbers = [];

    for (let col = 0; col < 6; col++) {
      numbers.push(row * 6 + col + 1);
    }

    if (row % 2 === 1) numbers.reverse();

    numbers.forEach(number => {
      const tile = element("div", "tile");
      tile.dataset.position = number;

      if (number === 1) tile.classList.add("start");
      if (number === 30) tile.classList.add("finish");

      const special = latestState?.special?.[number];

      if (special) {
        tile.classList.add(special.type);
        tile.title = `${special.label}: ${number} → ${special.to}`;
      }

      const numberLabel = element(
        "span",
        "tile-num",
        number === 1 ? "START" : number === 30 ? "FINISH" : String(number)
      );

      tile.appendChild(numberLabel);

      if (special) {
        tile.appendChild(element(
          "span",
          "tile-special",
          special.type === "ladder" ? "🪜" : "🐍"
        ));
      }

      const tokens = element("div", "tokens");

      players.filter(p => p.position === number).forEach(p => {
        const token = element("span", "token", p.name.slice(0, 1).toUpperCase());
        token.title = p.name;
        token.style.setProperty(
          "--token-color",
          tokenColor(p.name)
        );
        tokens.appendChild(token);
      });

      tile.appendChild(tokens);
      board.appendChild(tile);
    });
  }
}

function tokenColor(name) {
  const colors = [
    "#f5b942", "#44d7b6", "#ff758f",
    "#8b9cff", "#c58bff", "#ff995e"
  ];

  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);

  return colors[sum % colors.length];
}

function renderPlayers(players) {
  $("playerCount").textContent = players.length;
  $("players").innerHTML = "";

  [...players]
    .sort((a, b) => b.position - a.position || b.score - a.score)
    .forEach(p => {
      const card = element("div", "person");

      const top = element("div", "person-top");
      top.appendChild(element("strong", "person-name", p.name));

      const status = element(
        "span",
        "status",
        !p.connected ? "DECONECTAT" :
        p.answered ? "A RĂSPUNS" : "ÎN JOC"
      );

      top.appendChild(status);

      card.appendChild(top);

      card.appendChild(element(
        "div",
        "person-meta",
        `Poziția ${p.position}/30 · ${p.score} puncte`
      ));

      if (p.lastMove) {
        card.appendChild(element("div", "person-answer", p.lastMove));
      }

      if (p.answer !== null && latestState?.question) {
        card.appendChild(element(
          "div",
          "person-answer",
          `Răspuns: ${latestState.question.a[p.answer]} · ${p.correct ? "Corect" : "Greșit"}`
        ));
      }

      $("players").appendChild(card);
    });
}

function renderQuestion(q, state) {
  const area = $("questionArea");
  area.innerHTML = "";

  if (!q) return;

  const card = element("div", "question-card");

  card.appendChild(element(
    "div",
    "qcat",
    `RUNDA ${state.round + 1}/${state.total} · ${q.cat}`
  ));

  card.appendChild(element("h2", "qtext", q.q));

  const answers = element("div", "answers");

  q.a.forEach((answer, index) => {
    const button = element(
      "button",
      "answer",
      `${String.fromCharCode(65 + index)}. ${answer}`
    );

    button.onclick = () => {
      if (answered) return;

      answered = true;
      socket.emit("answer", { choice: index });

      [...answers.children].forEach(b => b.disabled = true);
      button.classList.add("selected");

      $("feedback").textContent = "Răspuns trimis. Așteaptă rezultatul!";
    };

    answers.appendChild(button);
  });

  card.appendChild(answers);
  area.appendChild(card);
}

function renderHostQuestion(state) {
  const area = $("hostQuestion");
  area.innerHTML = "";

  const q = state.question;
  if (!q) return;

  const card = element("div", "question-card");

  card.appendChild(element(
    "div",
    "qcat",
    `RUNDA ${state.round + 1}/${state.total} · ${q.cat}`
  ));

  card.appendChild(element("h2", "qtext", q.q));

  const count = state.players.filter(p => p.answered).length;

  card.appendChild(element(
    "p",
    "muted small",
    `${count} din ${state.players.length} participanți au răspuns.`
  ));

  area.appendChild(card);
}

function renderLeaderboard(players) {
  const ranks = $("finalRanks");
  ranks.innerHTML = "";

  const sorted = [...players].sort(
    (a, b) => b.position - a.position || b.score - a.score
  );

  sorted.forEach((p, index) => {
    const card = element("div", "rank-card");

    const medal = ["🥇", "🥈", "🥉"][index] || `${index + 1}.`;

    card.appendChild(element("span", "rank-medal", medal));
    card.appendChild(element("strong", "rank-name", p.name));
    card.appendChild(element(
      "span",
      "rank-position",
      `${p.position}/30`
    ));
    card.appendChild(element(
      "span",
      "rank-score",
      `${p.score} puncte`
    ));

    ranks.appendChild(card);
  });
}

function renderPlayerBoard(state, me) {
  renderBoard(state.players, "playerBoard");

  $("playerPosition").textContent =
    `Poziția: ${me.position} / 30`;

  $("playerScore").textContent = `${me.score} puncte`;

  $("progressBar").style.width =
    `${(me.position / 30) * 100}%`;
}

socket.on("state", state => {
  latestState = state;

  if (role === "host") {
    renderBoard(state.players, "board");
    renderPlayers(state.players);

    $("timer").textContent =
      state.status === "playing" ? `${state.timeLeft}s` : "";

    $("boardStatus").textContent =
      state.status === "lobby" ? "Așteptăm jucătorii" :
      state.status === "playing" ? `Runda ${state.round + 1} din ${state.total}` :
      "Joc încheiat";

    if (state.status === "lobby") {
      show("hostControls");
      hide("hostQuestion");
      $("startBtn").disabled = state.players.length === 0;
    }

    if (state.status === "playing") {
      hide("hostControls");
      show("hostQuestion");
      renderHostQuestion(state);
    }

    if (state.status === "finished") {
      hide("host");
      show("finished");
      renderLeaderboard(state.players);
    }
  }

  if (role === "player") {
    const me = state.players.find(p => p.id === socket.id);

    if (me) renderPlayerBoard(state, me);

    if (state.status === "lobby") {
      show("waiting");
      hide("questionArea");
      $("feedback").textContent = "";
    }

    if (state.status === "playing") {
      hide("waiting");

      if (lastRound !== state.round) {
        lastRound = state.round;
        answered = false;
        $("feedback").textContent = "";
        renderQuestion(state.question, state);
      }

      if (me?.answered) {
        answered = true;

        [...$("questionArea").querySelectorAll("button")]
          .forEach(b => b.disabled = true);

        if (me.correct) {
          $("feedback").textContent =
            `✓ Corect! ${me.lastMove || "Ai avansat!"}`;
        } else {
          $("feedback").textContent =
            "✕ Răspuns greșit. Încearcă la următoarea rundă.";
        }
      }
    }

    if (state.status === "finished") {
      hide("player");
      show("finished");
      renderLeaderboard(state.players);
    }
  }
});

socket.on("roomClosed", () => {
  toast("Gazda a închis camera.");
  setTimeout(() => location.reload(), 2000);
});
