
const socket = io();

const $ = id => document.getElementById(id);

let role = null;
let myName = "";
let currentState = null;
let answeredRound = -1;

function show(id) {
  $(id).classList.remove("hidden");
}

function hide(id) {
  $(id).classList.add("hidden");
}

function showScreen(id) {
  ["home", "host", "player", "finished"].forEach(screen => hide(screen));
  show(id);
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function setError(message) {
  $("homeError").textContent = message || "";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

$("hostBtn").addEventListener("click", () => {
  setError("");
  role = "host";
  myName = $("hostName").value.trim() || "Host";

  socket.emit("createGame", myName, result => {
    if (!result || !result.ok) {
      setError("Could not create the room. Please try again.");
    }
  });
});

$("joinBtn").addEventListener("click", () => {
  setError("");
  const name = $("playerName").value.trim();
  const code = $("roomCode").value.trim().toUpperCase();

  if (!name || !code) {
    setError("Enter your name and the room code.");
    return;
  }

  role = "player";
  myName = name;

  socket.emit("joinGame", { name, code }, result => {
    if (!result || !result.ok) {
      setError(result?.message || "Could not join the room.");
    }
  });
});

$("roomCode").addEventListener("input", event => {
  event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
});

$("startBtn").addEventListener("click", () => {
  if (role !== "host") {
    toast("Only the host can start the game.");
    return;
  }

  $("startBtn").disabled = true;
  $("hostStatus").textContent = "Starting the quest...";

  socket.emit("startGame", {}, result => {
    if (result && result.ok) {
      $("hostStatus").textContent = "The quest has started.";
    } else {
      $("startBtn").disabled = false;
      $("hostStatus").textContent = result?.message || "Could not start the game.";
    }
  });
});

socket.on("created", data => {
  role = "host";
  showScreen("host");
  $("hostCode").textContent = data.code;
  toast("Room created. Share the code with participants.");
});

socket.on("joined", data => {
  role = "player";
  showScreen("player");
  $("playerRoom").textContent = data.code;
  $("welcomeName").textContent = `READY, ${data.name.toUpperCase()}?`;
  show("waiting");
  hide("questionArea");
});

socket.on("state", state => {
  currentState = state;

  if (role === "host") {
    renderHost(state);
  } else if (role === "player") {
    renderPlayer(state);
  }
});

socket.on("finished", state => {
  currentState = state;
  renderFinished(state);
});

socket.on("roomClosed", () => {
  toast("The host has closed the room.");
  setTimeout(() => location.reload(), 1800);
});

socket.on("connect_error", () => {
  toast("Connection problem. Refresh the page and try again.");
});

function renderHost(state) {
  showScreen("host");
  $("hostCode").textContent = state.code;
  $("roundNumber").textContent = `${state.status === "lobby" ? 0 : state.round + 1}/${state.total}`;
  $("playerCount").textContent = state.players.length;

  const startButton = $("startBtn");
  if (state.status === "lobby") {
    startButton.disabled = state.players.length === 0;
    $("lobbyMessage").textContent = state.players.length
      ? "Participants are ready. Start when everyone has joined."
      : "Waiting for participants to join...";
    show("startBtn");
    hide("hostQuestion");
  } else {
    startButton.disabled = true;
    $("lobbyMessage").textContent = "The quest is in progress.";
    hide("startBtn");
    renderHostQuestion(state);
  }

  renderBoard(state);
  renderPlayers(state);
}

function renderBoard(state) {
  const board = $("board");
  board.innerHTML = "";

  // 30 spaces, numbered 1–30. Position 0 means START.
  for (let i = 1; i <= 30; i++) {
    const tile = document.createElement("div");
    tile.className = "tile";

    if (i === 1) tile.classList.add("start");
    if (i === 30) tile.classList.add("finish");

    const special = state.specialTiles && state.specialTiles[i];
    if (special) {
      tile.classList.add(special.type);
    }

    const number = document.createElement("span");
    number.className = "tile-number";
    number.textContent = i;
    tile.appendChild(number);

    if (special) {
      const label = document.createElement("span");
      label.className = "special-label";
      label.textContent = special.label;
      tile.appendChild(label);
    }

    state.players.forEach((player, index) => {
      if (player.position === i) {
        const token = document.createElement("span");
        token.className = "token";
        token.textContent = player.name.slice(0, 1).toUpperCase();
        token.title = player.name;
        tile.appendChild(token);
      }
    });

    board.appendChild(tile);
  }
}

function renderPlayers(state) {
  const container = $("players");
  container.innerHTML = "";

  if (!state.players.length) {
    container.innerHTML = '<div class="player-row">No participants yet.</div>';
    return;
  }

  state.players
    .slice()
    .sort((a, b) => b.position - a.position || b.score - a.score)
    .forEach(player => {
      const row = document.createElement("div");
      row.className = "player-row";

      let status = "Waiting";
      let statusClass = "";

      if (player.answered) {
        status = player.lastCorrect ? "Correct answer" : "Incorrect / no answer";
        statusClass = player.lastCorrect ? "correct" : "incorrect";
      }

      row.innerHTML = `
        <strong>${escapeHTML(player.name)}</strong>
        <strong>${player.position}/30</strong>
        <small>${player.score} points</small>
        <small>${player.answered ? "Answered" : state.status === "playing" ? "Thinking..." : "In lobby"}</small>
        <div class="answer-status ${statusClass}">
          ${escapeHTML(status)}${player.lastAnswer ? " · " + escapeHTML(player.lastAnswer) : ""}
        </div>
      `;
      container.appendChild(row);
    });
}

function renderHostQuestion(state) {
  const box = $("hostQuestion");
  show("hostQuestion");

  const question = state.question;
  if (!question) {
    box.innerHTML = "<p>Waiting for the next round...</p>";
    return;
  }

  const answered = state.players.filter(p => p.answered).length;

  box.innerHTML = `
    <div class="panel-number">CURRENT CHALLENGE · ${state.timeLeft}s LEFT</div>
    <h3>${escapeHTML(question.q)}</h3>
    <p>${answered} / ${state.players.length} participants answered</p>
    <button id="hostNextBtn" class="secondary">NEXT ROUND →</button>
  `;

  $("hostNextBtn").addEventListener("click", () => {
    socket.emit("nextRound");
  });
}

function renderPlayer(state) {
  if (state.status === "finished") {
    renderFinished(state);
    return;
  }

  $("playerRoom").textContent = state.code;

  const me = state.players.find(player => player.id === socket.id);
  if (me) {
    $("myPosition").textContent = `${me.position} / 30`;
  }

  if (state.status === "lobby") {
    show("waiting");
    hide("questionArea");
    $("waiting").innerHTML = `
      <div class="loader"></div>
      <h2>Waiting for the host...</h2>
      <p>The game will begin shortly.</p>
    `;
    return;
  }

  if (!state.question) return;

  show("questionArea");
  hide("waiting");

  if (answeredRound === state.round) {
    $("questionArea").innerHTML = `
      <div class="question-meta">ANSWER SUBMITTED · ${state.timeLeft}s LEFT</div>
      <h2 class="question-text">Your answer has been recorded.</h2>
      <p>Wait for the other participants to finish this round.</p>
    `;
    return;
  }

  const q = state.question;

  $("questionArea").innerHTML = `
    <div class="question-meta">
      ROUND ${state.round + 1} / ${state.total}
      ${q.special ? " · SPECIAL CHALLENGE" : ""}
    </div>
    <div class="timer-line">TIME LEFT: ${state.timeLeft}s</div>
    <h2 class="question-text">${escapeHTML(q.q)}</h2>
    <div class="answer-list">
      ${q.a.map((answer, index) => `
        <button class="answer-option" data-answer="${index}">
          <span class="answer-letter">${String.fromCharCode(65 + index)}</span>
          <span>${escapeHTML(answer)}</span>
        </button>
      `).join("")}
    </div>
  `;

  document.querySelectorAll(".answer-option").forEach(button => {
    button.addEventListener("click", () => submitAnswer(Number(button.dataset.answer), state.round));
  });
}

function submitAnswer(answer, round) {
  if (answeredRound === round) return;

  answeredRound = round;
  document.querySelectorAll(".answer-option").forEach(button => {
    button.disabled = true;
  });

  socket.emit("answer", { answer });

  $("questionArea").innerHTML = `
    <div class="question-meta">ANSWER SUBMITTED</div>
    <h2 class="question-text">Your answer has been recorded.</h2>
    <p>Waiting for the other participants...</p>
  `;
}

function renderFinished(state) {
  showScreen("finished");

  const results = $("finalResults");
  results.innerHTML = "";

  const sorted = state.players.slice().sort((a, b) =>
    b.position - a.position || b.score - a.score
  );

  sorted.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = "final-row";
    row.innerHTML = `
      <strong>${index + 1}. ${escapeHTML(player.name)}</strong>
      <span>${player.position}/30 · ${player.score} pts</span>
    `;
    results.appendChild(row);
  });
}
