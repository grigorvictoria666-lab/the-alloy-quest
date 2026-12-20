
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
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.style.display = "block";
    setTimeout(() => el.style.display = "none", 3000);
}

function makeElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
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

// JOIN / CREATE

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
    socket.emit("joinRoom", { code, name });
};

$("roomInput").addEventListener("input", e => {
    e.target.value = e.target.value.toUpperCase();
});

$("startBtn").onclick = () => {
    socket.emit("startGame");
    $("startBtn").disabled = true;
};

// ROOM EVENTS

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

    if (role === "host" && latestState?.status === "lobby") {
        $("startBtn").disabled = false;
    }
});

// BOARD

function renderBoard(players, boardId) {
    const board = $(boardId);
    if (!board) return;

    board.innerHTML = "";

    for (let row = 4; row >= 0; row--) {
        let numbers = [];

        for (let col = 0; col < 6; col++) {
            numbers.push(row * 6 + col + 1);
        }

        if (row % 2 === 1) numbers.reverse();

        numbers.forEach(number => {
            const tile = makeElement("div", "tile");
            tile.dataset.position = number;

            if (number === 1) tile.classList.add("start");
            if (number === 30) tile.classList.add("finish");

            const special = latestState?.special?.[number];

            if (special) {
                tile.classList.add(special.type);
            }

            tile.appendChild(makeElement(
                "span",
                "tile-num",
                number === 1 ? "START" :
                number === 30 ? "FINISH" : String(number)
            ));

            if (special) {
                tile.appendChild(makeElement(
                    "span",
                    "tile-special",
                    special.type === "ladder" ? "🪜" : "🐍"
                ));
            }

            const tokens = makeElement("div", "tokens");

            players
                .filter(p => p.position === number)
                .forEach(p => {
                    const token = makeElement(
                        "span",
                        "token",
                        p.name.charAt(0).toUpperCase()
                    );

                    token.title = p.name;
                    tokens.appendChild(token);
                });

            tile.appendChild(tokens);
            board.appendChild(tile);
        });
    }
}

// PARTICIPANTS

function renderPlayers(players) {
    $("playerCount").textContent = players.length;
    $("players").innerHTML = "";

    [...players]
        .sort((a, b) =>
            b.position - a.position || b.score - a.score
        )
        .forEach(p => {
            const card = makeElement("div", "person");

            const top = makeElement("div", "person-top");

            top.appendChild(makeElement(
                "strong",
                "person-name",
                p.name
            ));

            top.appendChild(makeElement(
                "span",
                "status",
                !p.connected ? "DECONECTAT" :
                p.answered ? "A RĂSPUNS" : "ÎN JOC"
            ));

            card.appendChild(top);

            card.appendChild(makeElement(
                "div",
                "person-meta",
                `Poziția ${p.position}/30 · ${p.score} puncte`
            ));

            if (
                p.answer !== null &&
                latestState?.question
            ) {
                card.appendChild(makeElement(
                    "div",
                    "person-answer",
                    `Răspuns: ${latestState.question.a[p.answer]} · ${
                        p.correct ? "Corect" : "Greșit"
                    }`
                ));
            }

            $("players").appendChild(card);
        });
}

// PLAYER QUESTION

function renderQuestion(q, state) {
    const area = $("questionArea");

    if (!area) return;

    // Important: afișează zona de întrebări pe telefon.
    area.classList.remove("hidden");
    area.style.display = "block";
    area.innerHTML = "";

    if (!q || !Array.isArray(q.a)) {
        area.textContent =
            "Întrebarea nu a putut fi încărcată. Așteaptă următoarea rundă.";
        return;
    }

    const card = makeElement("div", "question-card");

    card.appendChild(makeElement(
        "div",
        "qcat",
        `RUNDA ${state.round + 1}/${state.total} · ${q.cat}`
    ));

    card.appendChild(makeElement(
        "div",
        "qtext",
        q.q
    ));

    const answers = makeElement("div", "answers");

    q.a.forEach((answer, index) => {
        const button = makeElement(
            "button",
            "answer",
            `${String.fromCharCode(65 + index)}. ${answer}`
        );

        button.type = "button";
        button.disabled = answered;

        button.onclick = () => {
            if (answered) return;

            answered = true;

            socket.emit("answer", {
                choice: index
            });

            [...answers.children].forEach(b => {
                b.disabled = true;
            });

            button.classList.add("selected");

            $("feedback").textContent =
                "Răspuns trimis! Așteaptă rezultatul.";
        };

        answers.appendChild(button);
    });

    card.appendChild(answers);
    area.appendChild(card);
}

// HOST QUESTION

function renderHostQuestion(state) {
    const area = $("hostQuestion");
    area.innerHTML = "";

    const q = state.question;
    if (!q) return;

    const card = makeElement("div", "question-card");

    card.appendChild(makeElement(
        "div",
        "qcat",
        `RUNDA ${state.round + 1}/${state.total} · ${q.cat}`
    ));

    card.appendChild(makeElement(
        "div",
        "qtext",
        q.q
    ));

    const answeredCount =
        state.players.filter(p => p.answered).length;

    card.appendChild(makeElement(
        "p",
        "muted small",
        `${answeredCount} din ${state.players.length} participanți au răspuns.`
    ));

    area.appendChild(card);
}

// FINAL LEADERBOARD

function renderLeaderboard(players) {
    const area = $("finalRanks");
    area.innerHTML = "";

    const sorted = [...players].sort(
        (a, b) =>
            b.position - a.position || b.score - a.score
    );

    sorted.forEach((p, index) => {
        const card = makeElement("div", "rank-card");

        card.appendChild(makeElement(
            "span",
            "rank-medal",
            ["🥇", "🥈", "🥉"][index] || `${index + 1}.`
        ));

        card.appendChild(makeElement(
            "strong",
            "rank-name",
            p.name
        ));

        card.appendChild(makeElement(
            "span",
            "rank-position",
            `${p.position}/30`
        ));

        card.appendChild(makeElement(
            "span",
            "rank-score",
            `${p.score} puncte`
        ));

        area.appendChild(card);
    });
}

// MAIN REAL-TIME GAME STATE

socket.on("state", state => {
    latestState = state;

    // HOST SCREEN

    if (role === "host") {
        renderBoard(state.players, "board");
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
            $("startBtn").disabled =
                state.players.length === 0;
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

    // PLAYER PHONE SCREEN

    if (role === "player") {
        const me = state.players.find(
            p => p.id === socket.id
        );

        if (me) {
            $("playerPosition").textContent =
                `Poziția: ${me.position}/30`;

            $("playerScore").textContent =
                `${me.score} puncte`;

            $("progressBar").style.width =
                `${me.position / 30 * 100}%`;
        }

        if (state.status === "lobby") {
            show("waiting");
            hide("questionArea");
            $("feedback").textContent = "";
        }

        if (state.status === "playing") {
            hide("waiting");

            // Force visibility on every phone.
            show("questionArea");
            $("questionArea").style.display = "block";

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

                $("feedback").textContent =
                    me.correct
                    ? "✓ Răspuns corect! Ai avansat pe tablă."
                    : "✕ Răspuns greșit. Încearcă la următoarea rundă.";
            }
        }

        if (state.status === "finished") {
            hide("player");
            show("finished");
            renderLeaderboard(state.players);
        }
    }
});

// DISCONNECTION

socket.on("roomClosed", () => {
    toast("Gazda a închis camera.");
    setTimeout(() => location.reload(), 2000);
});

socket.on("connect_error", () => {
    toast("Probleme de conexiune. Reîncarcă pagina.");
});
