
const socket = io();

const $ = id => document.getElementById(id);

let role = null;
let roomCode = null;
let lastRound = -1;
let answered = false;
let latestState = null;

const show = id => {
    const el = $(id);
    if (el) el.classList.remove("hidden");
};

const hide = id => {
    const el = $(id);
    if (el) el.classList.add("hidden");
};

function toast(message) {
    const el = $("toast");
    if (!el) return;

    el.textContent = message;
    el.classList.add("visible");

    setTimeout(() => {
        el.classList.remove("visible");
    }, 2800);
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

// ======================================
// HOME SCREEN
// ======================================

$("hostBtn").onclick = () => {
    role = "host";
    socket.emit("createRoom", { hostName: "Gazdă" });
};

$("joinBtn").onclick = () => {
    const code = $("roomInput").value.trim().toUpperCase();
    const name = $("nameInput").value.trim();

    if (!code || !name) {
        $("homeError").textContent =
            "Introdu codul jocului și numele.";
        return;
    }

    role = "player";

    socket.emit("joinRoom", {
        code,
        name
    });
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

    // Pregătește ecranul participantului
    hide("waiting");
    hide("questionArea");

    $("feedback").textContent = "";
});

socket.on("errorMessage", message => {
    if (!$("home").classList.contains("hidden")) {
        $("homeError").textContent = message;
    } else {
        toast(message);
    }
});

$("startBtn").onclick = () => {
    socket.emit("startGame");
};

// ======================================
// BOARD
// ======================================

function renderBoard(players) {
    const board = $("board");

    board.innerHTML = "";

    for (let n = 30; n >= 1; n--) {
        const tile = document.createElement("div");

        tile.className = "tile";

        if (n === 1) tile.classList.add("start");
        if (n === 30) tile.classList.add("finish");

        const tileNumber = document.createElement("span");
        tileNumber.className = "tile-number";

        tileNumber.textContent =
            n === 1 ? "START" :
            n === 30 ? "FINISH" : n;

        const tokens = document.createElement("div");
        tokens.className = "tokens";

        const playersHere = players.filter(
            p => p.position === n
        );

        playersHere.forEach(player => {
            const token = document.createElement("span");

            token.className = "token";
            token.title = player.name;
            token.textContent =
                player.name.slice(0, 1).toUpperCase();

            tokens.appendChild(token);
        });

        tile.append(tileNumber, tokens);
        board.appendChild(tile);
    }
}

// ======================================
// PLAYER DASHBOARD
// ======================================

function renderPlayers(players) {
    $("playerCount").textContent = players.length;

    $("players").innerHTML = "";

    [...players]
        .sort((a, b) =>
            b.position - a.position ||
            b.score - a.score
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

// ======================================
// PLAYER QUESTION SCREEN
// ======================================

function renderQuestion(question, state) {

    const area = $("questionArea");

    // FIX PRINCIPAL:
    // Elimină clasa hidden pentru ca întrebarea
    // să fie vizibilă pe telefonul participantului.

    show("questionArea");
    hide("waiting");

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

            // Trimite răspunsul către server
            socket.emit("answer", {
                choice: index
            });

            // Dezactivează toate variantele
            [...answers.children].forEach(btn => {
                btn.disabled = true;
            });

            button.classList.add("selected");

            $("feedback").textContent =
                "Răspuns trimis! Așteaptă următoarea rundă.";
        };

        answers.appendChild(button);
    });

    card.append(category, title, answers);

    area.appendChild(card);

    // Asigură afișarea întregului card
    area.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ======================================
// FINAL RANKING
// ======================================

function renderFinalRanks(players) {

    $("finalRanks").innerHTML = "";

    [...players]
        .sort((a, b) =>
            b.position - a.position ||
            b.score - a.score
        )
        .forEach((player, index) => {

            const item = document.createElement("div");
            item.className = "person";

            const name = document.createElement("span");
            name.className = "person-name";

            name.textContent =
                `${index + 1}. ${player.name}`;

            const rank = document.createElement("span");
            rank.className = "rank";

            rank.textContent =
                `${player.position}/30 · ${player.score}p`;

            item.append(name, rank);

            $("finalRanks").appendChild(item);
        });
}

// ======================================
// REAL-TIME GAME STATE
// ======================================

socket.on("state", state => {

    latestState = state;

    // ----------------------------------
    // HOST SCREEN
    // ----------------------------------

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

            $("startBtn").disabled =
                !state.players.length;

        }

        else if (state.status === "playing") {

            hide("hostControls");
            show("hostQuestion");

            const question = state.question;

            if (question) {

                $("hostQuestion").innerHTML = `
                    <div class="question-card">
                        <div class="qcat">
                            ${escapeHtml(question.cat)}
                            · RUNDA ${state.round + 1}
                        </div>

                        <div class="qtext">
                            ${escapeHtml(question.q)}
                        </div>

                        <div class="live-status">
                            Răspunsuri primite:
                            <strong>
                                ${state.players.filter(p => p.answered).length}
                                / ${state.players.length}
                            </strong>
                        </div>

                        <button id="nextBtn"
                            class="secondary wide">
                            Următoarea rundă
                        </button>
                    </div>
                `;

                $("nextBtn").onclick = () => {
                    socket.emit("nextRound");
                };
            }
        }

        else if (state.status === "finished") {

            hide("hostControls");
            hide("hostQuestion");
            hide("host");

            show("finished");

            renderFinalRanks(state.players);
        }
    }

    // ----------------------------------
    // PLAYER SCREEN
    // ----------------------------------

    if (role === "player") {

        const me = state.players.find(
            player => player.id === socket.id
        );

        if (me) {

            $("playerPosition").textContent =
                `Poziția: ${me.position} / 30`;

            $("playerScore").textContent =
                `${me.score} puncte`;

            $("progressBar").style.width =
                `${(me.position / 30) * 100}%`;
        }

        // LOBBY
        if (state.status === "lobby") {

            show("waiting");
            hide("questionArea");

            $("feedback").textContent = "";

        }

        // GAME IN PROGRESS
        else if (state.status === "playing") {

            show("questionArea");
            hide("waiting");

            // Detectează fiecare rundă nouă
            if (lastRound !== state.round) {

                lastRound = state.round;
                answered = false;

                $("feedback").textContent = "";

                // Construiește și afișează întrebarea
                renderQuestion(state.question, state);
            }

            // Verifică dacă participantul a răspuns
            if (me?.answered) {

                answered = true;

                show("questionArea");

                [...$("questionArea").querySelectorAll("button")]
                    .forEach(button => {
                        button.disabled = true;
                    });

                $("feedback").textContent =
                    me.correct
                        ? "✓ Răspuns corect! Ai avansat pe tablă!"
                        : "Răspuns greșit. Încearcă la următoarea rundă.";
            }
        }

        // GAME FINISHED
        else if (state.status === "finished") {

            hide("player");
            show("finished");

            renderFinalRanks(state.players);
        }
    }
});

// ======================================
// CONNECTION EVENTS
// ======================================

socket.on("roomClosed", () => {

    toast("Gazda a închis camera.");

    setTimeout(() => {
        location.reload();
    }, 1800);
});

socket.on("connect", () => {
    console.log("Conectat la server:", socket.id);
});

socket.on("disconnect", () => {
    console.log("Conexiune întreruptă.");
});
