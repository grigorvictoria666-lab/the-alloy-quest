
const socket = io();
const $ = id => document.getElementById(id);

let role = null;
let roomCode = null;
let lastRound = -1;
let answered = false;
let latestState = null;

const show = id => $(id)?.classList.remove("hidden");
const hide = id => $(id)?.classList.add("hidden");

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  setTimeout(() => $("toast").style.display = "none", 2800);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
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
  renderBoard([]);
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

$("startBtn").onclick = () => {
  $("startBtn").disabled = true;
  socket.emit("startGame");
};

function renderBoard(players) {
  const board = $("board");
  board.innerHTML = "";

  const specialPositions = [5, 10, 15, 20, 25, 29];

  for (let n = 30; n >= 1; n--) {
    const tile = document.createElement("div");

    const special = specialPositions.includes(n);

    tile.className =
      "tile" +
      (n === 30 ? " finish" : "") +
      (special ? " ladder" : "");

    const tokens = players.filter(p => p.position === n);

    tile.innerHTML = `
      <span class="tile-num">
        ${n === 1 ? "★ START" : n === 30 ? "🏁 FINISH" : n}
      </span>
      ${special ? '<span class="ladder-icon">🪜</span>' : ""}
      <div class="tokens"></div>
    `;

    const box = tile.querySelector(".tokens");

    tokens.forEach(p => {
      const token = document.createElement("span");
      token.className = "token";
      token.title = p.name;
      token.textContent = p.name.slice(0, 1).toUpperCase();
      box.appendChild(token);
    });

    board.appendChild(tile);
  }
}

function renderPlayers(players) {
  $("playerCount").textContent = players.length;
  $("players").innerHTML = "";

  [...players]
    .sort((a, b) => b.position - a.position || b.score - a.score)
    .forEach(p => {
      const d = document.createElement("div");
      d.className = "person";

      const name = document.createElement("div");
      name.className = "person-name";
      name.textContent = p.name;

      const status = document.createElement("div");
      status.className = "status";
      status.textContent = !p.connected
        ? "DECONECTAT"
        : p.answered
          ? "A RĂSPUNS"
          : "ÎN JOC";

      const meta = document.createElement("div");
      meta.className = "person-meta";
      meta.textContent =
        `Poziția ${p.position}/30 · ${p.score} puncte`;

      d.append(name, status, meta);

      if (p.answered && latestState?.question) {
        const answer = document.createElement("div");
        answer.className = "person-answer";

        const selected = latestState.question.a[p.answer];

        answer.textContent =
          `Răspuns: ${selected} · ${p.correct ? "Corect" : "Greșit"}`;

        d.appendChild(answer);
      }

      $("players").appendChild(d);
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

  const title = document.createElement("div");
  title.className = "qtext";
  title.textContent = question.q;

  const answers = document.createElement("div");
  answers.className = "answers";

  question.a.forEach((answer, index) => {
    const button = document.createElement("button");
    button.className = "answer";

    button.textContent =
      `${String.fromCharCode(65 + index)}. ${answer}`;

    button.disabled = answered;

    button.onclick = () => {
      if (answered) return;

      answered = true;

      socket.emit("answer", { choice: index });

      [...answers.children].forEach(b => {
        b.disabled = true;
      });

      button.classList.add("selected");

      $("feedback").textContent =
        "Răspuns trimis! Așteaptă următoarea rundă.";
    };

    answers.appendChild(button);
  });

  card.append(category, title, answers);

  if (question.special) {
    const bonus = document.createElement("div");
    bonus.className = "special-bonus";
    bonus.textContent =
      `⚡ PROVOCARE SPECIALĂ · +${question.bonus} poziții`;
    card.appendChild(bonus);
  }

  area.appendChild(card);
}

function renderFinalRanking(players) {
  const container = $("finalRanks");
  container.innerHTML = "";

  const sorted = [...players].sort(
    (a, b) => b.position - a.position || b.score - a.score
  );

  sorted.forEach((p, index) => {
    const row = document.createElement("div");
    row.className = "person final-player";

    const name = document.createElement("div");
    name.className = "person-name";
    name.textContent =
      `${index + 1}. ${p.name}`;

    const result = document.createElement("div");
    result.className = "rank";
    result.textContent =
      `${p.position}/30 · ${p.score} puncte`;

    row.append(name, result);

    if (index === 0) {
      row.classList.add("winner");
    }

    container.appendChild(row);
  });
}

function updatePlayer(state) {
  const me = state.players.find(p => p.id === socket.id);

  if (me) {
    $("playerPosition").textContent =
      `Poziția: ${me.position} / 30`;

    $("playerScore").textContent =
      `${me.score} puncte`;

    $("progressBar").style.width =
      (me.position / 30 * 100) + "%";
  }

  if (state.status === "lobby") {
    show("waiting");
    hide("questionArea");
    $("feedback").textContent = "";
    return;
  }

  if (state.status === "playing") {
    hide("waiting");
    show("questionArea");

    if (lastRound !== state.round) {
      lastRound = state.round;
      answered = false;

      $("feedback").textContent = "";

      renderQuestion(state.question, state);
    }

    if (me?.answered) {
      answered = true;

      $("questionArea")
        .querySelectorAll("button")
        .forEach(b => b.disabled = true);

      $("feedback").textContent = me.correct
        ? "✓ Corect! Ai avansat pe tablă."
        : "✗ Răspuns greșit. Rămâi pe aceeași poziție.";
    }
  }
}

function updateHost(state) {
  renderBoard(state.players);
  renderPlayers(state.players);

  $("timer").textContent =
    state.status === "playing"
      ? `${state.timeLeft}s`
      : "";

  $("boardStatus").textContent =
    state.status === "lobby"
      ? "Așteptăm jucătorii"
      : state.status === "playing"
        ? `Runda ${state.round + 1} din ${state.total}`
        : "Joc încheiat";

  if (state.status === "lobby") {
    show("hostControls");
    hide("hostQuestion");
    $("startBtn").disabled = state.players.length === 0;
  }

  if (state.status === "playing") {
    hide("hostControls");
    show("hostQuestion");

    const q = state.question;

    const answeredCount =
      state.players.filter(p => p.answered).length;

    $("hostQuestion").innerHTML = `
      <div class="question-card">
        <div class="qcat">
          ${escapeHtml(q.cat)} · RUNDA ${state.round + 1}
        </div>
        <div class="qtext">
          ${escapeHtml(q.q)}
        </div>
        <p class="muted small">
          ${answeredCount} / ${state.players.length} participanți au răspuns.
        </p>
        <p class="muted small">
          Întrebarea este afișată pe telefoanele tuturor participanților.
        </p>
      </div>
    `;
  }
}

socket.on("state", state => {
  latestState = state;

  if (role === "host") {
    updateHost(state);
  }

  if (role === "player") {
    updatePlayer(state);
  }

  if (state.status === "finished") {
    hide("home");
    hide("host");
    hide("player");

    show("finished");

    renderFinalRanking(state.players);
  }
});

socket.on("roomClosed", () => {
  toast("Gazda a închis camera.");

  setTimeout(() => {
    location.reload();
  }, 1800);
});
