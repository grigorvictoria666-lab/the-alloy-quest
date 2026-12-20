
const socket = io();

const $ = id => document.getElementById(id);

let role = null;
let roomCode = null;
let myId = null;
let lastRound = -1;
let answered = false;
let latestState = null;

const show = id => $(id).classList.remove("hidden");
const hide = id => $(id).classList.add("hidden");

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  setTimeout(() => {
    $("toast").style.display = "none";
  }, 2800);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// CREARE CAMERĂ

$("hostBtn").onclick = () => {
  role = "host";
  socket.emit("createRoom", { hostName: "Gazdă" });
};

// CONECTARE PARTICIPANT

$("joinBtn").onclick = () => {
  const code = $("roomInput").value.trim().toUpperCase();
  const name = $("nameInput").value.trim();

  if (!code || !name) {
    $("homeError").textContent =
      "Introdu codul jocului și numele.";
    return;
  }

  role = "player";
  socket.emit("joinRoom", { code, name });
};

// CAMERA CREATĂ

socket.on("created", ({ code }) => {
  roomCode = code;

  hide("home");
  show("host");

  $("hostCode").textContent = code;

  renderBoard([]);
});

// PARTICIPANT CONECTAT

socket.on("joined", ({ code }) => {
  roomCode = code;
  myId = socket.id;

  hide("home");
  show("player");

  $("playerCode").textContent = code;
});

// ERORI

socket.on("errorMessage", message => {
  if (!$("home").classList.contains("hidden")) {
    $("homeError").textContent = message;
  } else {
    toast(message);
  }
});

// PORNIRE JOC

$("startBtn").onclick = () => {
  socket.emit("startGame");
};

// TABLA DE JOC

function renderBoard(players) {
  const board = $("board");
  board.innerHTML = "";

  for (let n = 30; n >= 1; n--) {
    const tile = document.createElement("div");

    tile.className = "tile" + (n === 30 ? " finish" : "");

    const tilePlayers = players.filter(
      player => player.position === n
    );

    tile.innerHTML = `
      <span class="tile-num">
        ${n === 1 ? "★ START" : n === 30 ? "🏁 FINISH" : n}
      </span>
      <div class="tokens"></div>
    `;

    const tokens = tile.querySelector(".tokens");

    tilePlayers.forEach(player => {
      const token = document.createElement("span");
      token.className = "token";
      token.title = player.name;
      token.textContent = player.name.slice(0, 1).toUpperCase();

      tokens.appendChild(token);
    });

    board.appendChild(tile);
  }
}

// LISTA PARTICIPANȚILOR

function renderPlayers(players) {
  $("playerCount").textContent = players.length;
  $("players").innerHTML = "";

  [...players]
    .sort((a, b) =>
      b.position - a.position || b.score - a.score
    )
    .forEach(player => {
      const item = document.createElement("div");
      item.className = "person";

      const name = document.createElement("div");
      name.className = "person-name";
      name.textContent = player.name;

      const status = document.createElement("div");
      status.className = "status";

      status.textContent = !player.connected
        ? "DECONECTAT"
        : player.answered
          ? "A RĂSPUNS"
          : "ÎN JOC";

      const meta = document.createElement("div");
      meta.className = "person-meta";

      meta.textContent =
        `Poziția ${player.position}/30 · ${player.score} puncte`;

      item.append(name, status, meta);

      if (
        player.answer !== null &&
        latestState?.question
      ) {
        const answer = document.createElement("div");
        answer.className = "person-answer";

        answer.textContent =
          `Răspuns: ${latestState.question.a[player.answer]} · ` +
          (player.correct ? "Corect" : "Greșit");

        item.appendChild(answer);
      }

      $("players").appendChild(item);
    });
}

// AFIȘAREA ÎNTREBĂRILOR PE TELEFOANE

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

      socket.emit("answer", {
        choice: index
      });

      [...answers.children].forEach(item => {
        item.disabled = true;
      });

      button.classList.add("selected");

      $("feedback").textContent =
        "Răspuns trimis! Așteaptă următoarea rundă.";
    };

    answers.appendChild(button);
  });

  card.append(category, title, answers);
  area.appendChild(card);

  // IMPORTANT: FACE ÎNTREBAREA VIZIBILĂ
  show("questionArea");
}

// ACTUALIZARE ÎN TIMP REAL

socket.on("state", state => {
  latestState = state;

  // ==========================
  // ECRANUL GAZDEI
  // ==========================

  if (role === "host") {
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
      hide("finished");

      $("startBtn").disabled = !state.players.length;
    }

    else if (state.status === "playing") {
      hide("hostControls");
      hide("finished");
      show("hostQuestion");

      const question = state.question;

      $("hostQuestion").innerHTML = `
        <div class="question-card">
          <div class="qcat">
            ${escapeHtml(question.cat)} · RUNDA ${state.round + 1}
          </div>

          <div class="qtext">
            ${escapeHtml(question.q)}
          </div>

          <p class="muted small">
            Răspunsurile participanților apar în timp real
            în panoul din stânga.
          </p>

          <button id="nextBtn" class="secondary wide">
            Următoarea rundă
          </button>
        </div>
      `;

      $("nextBtn").onclick = () => {
        socket.emit("nextRound");
      };
    }

    else if (state.status === "finished") {
      hide("hostControls");
      hide("hostQuestion");
      hide("host");
      show("finished");

      renderFinalRanks(state.players);
    }
  }

  // ==========================
  // ECRANUL PARTICIPANTULUI
  // ==========================

  if (role === "player") {
    const me = state.players.find(
      player => player.id === (myId || socket.id)
    );

    if (me) {
      $("playerPosition").textContent =
        `Poziția: ${me.position} / 30`;

      $("playerScore").textContent =
        `${me.score} puncte`;

      $("progressBar").style.width =
        (me.position / 30 * 100) + "%";
    }

    // AȘTEPTARE

    if (state.status === "lobby") {
      show("waiting");
      hide("questionArea");
      hide("finished");

      $("feedback").textContent = "";
    }

    // JOC ACTIV

    else if (state.status === "playing") {
      hide("waiting");
      hide("finished");

      // FACEM VIZIBIL CONTAINERUL ÎNTREBĂRII
      show("questionArea");

      // ÎNTREBARE NOUĂ
      if (lastRound !== state.round) {
        lastRound = state.round;
        answered = false;

        $("feedback").textContent = "";

        renderQuestion(state.question, state);
      }

      // VERIFICĂM DACĂ A RĂSPUNS DEJA
      if (me?.answered) {
        answered = true;

        show("questionArea");

        [...$("questionArea").querySelectorAll("button")]
          .forEach(button => {
            button.disabled = true;
          });

        $("feedback").textContent = me.correct
          ? "✓ Răspuns corect! Ai avansat."
          : "Răspuns greșit. Încearcă la următoarea rundă.";
      }
    }

    // FINALUL JOCULUI

    else if (state.status === "finished") {
      hide("player");
      hide("questionArea");
      hide("waiting");
      show("finished");

      renderFinalRanks(state.players);
    }
  }
});

// CLASAMENT FINAL

function renderFinalRanks(players) {
  $("finalRanks").innerHTML = "";

  [...players]
    .sort((a, b) =>
      b.position - a.position || b.score - a.score
    )
    .forEach((player, index) => {
      const item = document.createElement("div");
      item.className = "person";

      const name = document.createElement("span");
      name.className = "person-name";
      name.textContent = `${index + 1}. ${player.name}`;

      const rank = document.createElement("span");
      rank.className = "rank";

      rank.textContent =
        `${player.position}/30 · ${player.score}p`;

      item.append(name, rank);
      $("finalRanks").appendChild(item);
    });
}

// CAMERA ÎNCHISĂ

socket.on("roomClosed", () => {
  toast("Gazda a închis camera.");

  setTimeout(() => {
    location.reload();
  }, 1800);
});
