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
  $("toast").classList.add("visible");
  setTimeout(() => $("toast").classList.remove("visible"), 2800);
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

socket.on("created", ({ code }) => {
  roomCode = code;
  hide("home");
  show("host");
  $("hostCode").textContent = code;
  $("joinLink").textContent = location.origin;
});

socket.on("joined", ({ code }) => {
  roomCode = code;
  hide("home");
  show("player");
  $("playerCode").textContent = code;
});

socket.on("errorMessage", message => {
  if (!$("home").classList.contains("hidden")) {
    $("homeError").textContent = message;
  } else {
    toast(message);
  }
});

$("startBtn").onclick = () => socket.emit("startGame");

function getTileInfo(position, specialTiles) {
  return specialTiles[position] || null;
}

function renderBoard(players, specialTiles) {
  const board = $("board");
  board.innerHTML = "";

  // 6 rânduri × 5 coloane, în zigzag.
  for (let row = 5; row >= 0; row--) {
    const positions = [];

    for (let col = 0; col < 5; col++) {
      const reverse = row % 2 === 1;
      const number = row * 5 + (reverse ? 5 - col : col + 1);
      positions.push(number);
    }

    positions.forEach(number => {
      const tile = document.createElement("div");
      const special = getTileInfo(number, specialTiles);

      tile.className = "tile";

      if (number === 1) tile.classList.add("start");
      if (number === 30) tile.classList.add("finish");

      if (special) tile.classList.add(special.type);

      let symbol = "";

      if (special?.type === "ladder") symbol = "↗";
      if (special?.type === "trap") symbol = "↘";
      if (special?.type === "portal") symbol = "✦";

      tile.innerHTML = `
        <span class="tile-number">${number}</span>
        ${symbol ? `<span class="tile-symbol">${symbol}</span>` : ""}
        ${number === 1 ? '<span class="tile-label">START</span>' : ""}
        ${number === 30 ? '<span class="tile-label">FINISH</span>' : ""}
        <div class="tokens"></div>
      `;

      const tokens = tile.querySelector(".tokens");

      players.filter(p => p.position === number).forEach(p => {
        const token = document.createElement("span");
        token.className = "token";
        token.textContent = p.name.slice(0, 1).toUpperCase();
        token.title = p.name;
        tokens.appendChild(token);
      });

      board.appendChild(tile);
    });
  }
}

function renderPlayers(players, question) {
  const container = $("players");
  container.innerHTML = "";

  $("playerCount").textContent = players.length;

  [...players]
    .sort((a, b) => b.position - a.position || b.score - a.score)
    .forEach((p, index) => {
      const card = document.createElement("div");
      card.className = "person";

      const name = document.createElement("div");
      name.className = "person-name";
      name.textContent = `${index + 1}. ${p.name}`;

      const status = document.createElement("span");
      status.className = "status " + (p.answered ? "done" : "active");
      status.textContent = !p.connected ? "OFFLINE" :
        p.answered ? (p.correct ? "CORECT" : "GREȘIT") : "ÎN JOC";

      const progress = document.createElement("div");
      progress.className = "mini-progress";

      const fill = document.createElement("div");
      fill.style.width = `${p.position / 30 * 100}%`;
      progress.appendChild(fill);

      const meta = document.createElement("div");
      meta.className = "person-meta";
      meta.textContent = `Poziția ${p.position}/30 · ${p.score} XP`;

      card.append(name, status, progress, meta);

      if (p.answer !== null && question) {
        const answer = document.createElement("div");
        answer.className = "person-answer";
        answer.textContent =
          `Răspuns: ${question.a[p.answer]} · ${p.correct ? "Corect" : "Greșit"}`;
        card.appendChild(answer);
      }

      if (p.lastMove?.type !== "normal" && p.lastMove) {
        const move = document.createElement("div");
        move.className = "move-notice";
        move.textContent = `${p.lastMove.name}: ${p.lastMove.from} → ${p.lastMove.to}`;
        card.appendChild(move);
      }

      container.appendChild(card);
    });
}

function renderQuestion(question, state) {
  const area = $("questionArea");
  area.innerHTML = "";

  if (!question) return;

  const card = document.createElement("div");
  card.className = "question-card";

  const category = document.createElement("div");
  category.className = "qcat";
  category.textContent =
    `RUNDA ${state.round + 1}/${state.total} · ${question.cat}`;

  const difficulty = document.createElement("span");
  difficulty.className = `difficulty ${question.difficulty.toLowerCase()}`;
  difficulty.textContent = question.difficulty;

  const title = document.createElement("h2");
  title.className = "qtext";
  title.textContent = question.q;

  const answers = document.createElement("div");
  answers.className = "answers";

  question.a.forEach((answer, index) => {
    const button = document.createElement("button");
    button.className = "answer";

    button.innerHTML = `
      <span class="answer-letter">${String.fromCharCode(65 + index)}</span>
      <span>${answer}</span>
    `;

    button.disabled = answered;

    button.onclick = () => {
      if (answered) return;

      answered = true;
      socket.emit("answer", { choice: index });

      [...answers.children].forEach(b => b.disabled = true);

      button.classList.add("selected");
      $("feedback").textContent = "Răspuns trimis! Așteaptă următoarea rundă.";
    };

    answers.appendChild(button);
  });

  card.append(category, difficulty, title, answers);
  area.appendChild(card);
}

function renderRanks(players) {
  const container = $("finalRanks");
  container.innerHTML = "";

  [...players]
    .sort((a, b) => b.position - a.position || b.score - a.score)
    .forEach((p, index) => {
      const row = document.createElement("div");
      row.className = "rank-row";

      const name = document.createElement("strong");
      name.textContent = `${index + 1}. ${p.name}`;

      const result = document.createElement("span");
      result.textContent = `${p.position}/30 · ${p.score} XP`;

      row.append(name, result);
      container.appendChild(row);
    });
}

socket.on("state", state => {
  latestState = state;

  if (role === "host") {
    renderBoard(state.players, state.specialTiles);
    renderPlayers(state.players, state.question);

    $("timer").textContent =
      state.status === "playing" ? state.timeLeft + "s" : "";

    $("roundLabel").textContent =
      state.status === "playing"
        ? `RUNDA ${state.round + 1} / ${state.total}`
        : state.status === "lobby" ? "PREGĂTIT DE START" : "JOC ÎNCHEIAT";

    if (state.status === "lobby") {
      show("hostControls");
      hide("hostQuestion");
      $("startBtn").disabled = !state.players.length;
    }

    if (state.status === "playing") {
      hide("hostControls");
      show("hostQuestion");

      if (lastRound !== state.round) {
        lastRound = state.round;
        $("hostQuestion").innerHTML = "";

        const question = state.question;
        const card = document.createElement("div");
        card.className = "host-question-card";

        const label = document.createElement("div");
        label.className = "eyebrow";
        label.textContent = question.cat;

        const title = document.createElement("h3");
        title.textContent = question.q;

        const hint = document.createElement("p");
        hint.className = "muted small";
        hint.textContent = "Participanții răspund individual de pe telefoane.";

        card.append(label, title, hint);
        $("hostQuestion").appendChild(card);
      }

      $("answeredCount").textContent =
        state.players.filter(p => p.answered).length;
    }

    if (state.status === "finished") {
      hide("host");
      show("finished");
      renderRanks(state.players);
    }
  }

  if (role === "player") {
    const me = state.players.find(p => p.id === socket.id);

    if (me) {
      $("playerPosition").textContent = `${me.position} / 30`;
      $("playerScore").textContent = `${me.score} XP`;
      $("progressBar").style.width = `${me.position / 30 * 100}%`;
    }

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
          .forEach(button => button.disabled = true);

        $("feedback").textContent = me.correct
          ? `✓ CORECT! Ai avansat pe tabla de joc. ${me.lastMove?.name || ""}`
          : "✕ Răspuns greșit. Pregătește-te pentru următoarea rundă.";
      }
    }

    if (state.status === "finished") {
      hide("player");
      show("finished");
      renderRanks(state.players);
    }
  }
});

socket.on("roomClosed", () => {
  toast("Gazda a închis camera.");
  setTimeout(() => location.reload(), 1800);
});
