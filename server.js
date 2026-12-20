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
  {cat:"IDENTIFICĂ ALIAJUL", q:"Din ce elemente este formată alama?", a:["Cupru și zinc","Cupru și staniu","Fier și carbon","Aluminiu și magneziu"], correct:0, explain:"Alama este un aliaj pe bază de cupru și zinc."},
  {cat:"IDENTIFICĂ ALIAJUL", q:"Ce aliaj este format în principal din cupru și staniu?", a:["Alamă","Bronz","Oțel","Duraluminiu"], correct:1, explain:"Bronzul tradițional este format în principal din cupru și staniu."},
  {cat:"LABORATOR ATOMIC", q:"Într-o soluție solidă de substituție, atomii adăugați…", a:["Ocupă spațiile libere","Înlocuiesc unii atomi ai metalului de bază","Dispar din structură","Se transformă în molecule de apă"], correct:1, explain:"Atomii de solut ocupă poziții ale atomilor din rețeaua metalică."},
  {cat:"LABORATOR ATOMIC", q:"Unde se află atomii într-o soluție interstițială?", a:["În spațiile dintre atomii rețelei","Doar la suprafață","În locul tuturor atomilor de fier","În afara cristalului"], correct:0, explain:"Atomii mici, precum carbonul în oțel, pot ocupa spații interstițiale."},
  {cat:"PROPRIETĂȚI", q:"Ce element contribuie la rezistența la coroziune a oțelului inoxidabil?", a:["Sodiu","Crom","Plumb","Calciu"], correct:1, explain:"Cromul formează un strat pasiv protector la suprafață."},
  {cat:"PROPRIETĂȚI", q:"Ce înseamnă ductilitatea?", a:["Capacitatea de a se deforma înainte de rupere","Capacitatea de a pluti","Culoarea metalului","Temperatura de fierbere"], correct:0, explain:"Ductilitatea descrie capacitatea de deformare plastică înainte de rupere."},
  {cat:"APLICAȚII", q:"Ce aliaj este cunoscut pentru memoria formei?", a:["Fontă","Nitinol","Alamă","Bronz"], correct:1, explain:"Nitinolul, aliaj de nichel și titan, poate reveni la o formă memorată."},
  {cat:"APLICAȚII", q:"Ce aliaj de aluminiu este folosit în industria aerospațială pentru raportul bun rezistență/greutate?", a:["Duraluminiu","Fontă","Alamă","Oțel carbon"], correct:0, explain:"Duraluminiul este un aliaj ușor pe bază de aluminiu."},
  {cat:"ADEVĂRAT SAU FALS", q:"Carbonul este un metal.", a:["Adevărat","Fals"], correct:1, explain:"Carbonul este un nemetal, dar este un element important în oțel."},
  {cat:"ADEVĂRAT SAU FALS", q:"Toate aliajele conțin exclusiv metale.", a:["Adevărat","Fals"], correct:1, explain:"Unele aliaje conțin nemetale, de exemplu carbonul din oțel."},
  {cat:"PROVOCARE", q:"Care este un motiv pentru care reciclarea unor aliaje complexe poate fi dificilă?", a:["Nu pot fi încălzite","Separarea elementelor componente poate fi complicată","Sunt întotdeauna radioactive","Nu conțin atomi"], correct:1, explain:"Separarea componentelor poate necesita procese tehnice și costisitoare."},
  {cat:"MISIUNEA FINALĂ", q:"Ai nevoie de un material ușor și rezistent pentru o piesă de avion. Ce alegere este potrivită?", a:["Fontă","Duraluminiu","Plumb pur","Sare"], correct:1, explain:"Duraluminiul este utilizat în aplicații aerospațiale datorită proprietăților sale."}
];

const rooms = new Map();
const code = () => crypto.randomBytes(3).toString("hex").toUpperCase();
function publicState(room) {
  return {
    code: room.code, status: room.status, round: room.round,
    total: QUESTIONS.length, question: room.status === "playing" ? QUESTIONS[room.round] : null,
    timeLeft: room.timeLeft,
    players: [...room.players.values()].map(p => ({
      id:p.id, name:p.name, position:p.position, score:p.score,
      answered:p.answered, answer:p.answer, correct:p.correct, connected:p.connected
    }))
  };
}
function broadcast(room) { io.to(room.code).emit("state", publicState(room)); }
function stopTimer(room) { if (room.timer) clearInterval(room.timer); room.timer = null; }
function advance(room) {
  stopTimer(room);
  room.round++;
  if (room.players.size && [...room.players.values()].some(p => p.position >= 30)) {
    room.status = "finished";
  } else if (room.round >= QUESTIONS.length) {
    room.status = "finished";
  } else {
    room.status = "playing";
    room.timeLeft = 15;
    for (const p of room.players.values()) { p.answered=false; p.answer=null; p.correct=null; }
    room.timer = setInterval(() => {
      room.timeLeft--;
      if (room.timeLeft <= 0) advance(room);
      else broadcast(room);
    }, 1000);
  }
  broadcast(room);
}
io.on("connection", socket => {
  socket.on("createRoom", ({hostName}={}) => {
    let c; do { c=code(); } while (rooms.has(c));
    const room = {code:c, host:socket.id, hostName:hostName||"Gazdă", players:new Map(), status:"lobby", round:-1, timeLeft:15, timer:null};
    rooms.set(c, room); socket.join(c); socket.data.room=c; socket.data.role="host";
    socket.emit("created", {code:c}); broadcast(room);
  });
  socket.on("joinRoom", ({code:c,name}={}) => {
    const room = rooms.get(String(c||"").toUpperCase());
    if (!room) return socket.emit("errorMessage","Codul camerei nu a fost găsit.");
    if (room.status !== "lobby") return socket.emit("errorMessage","Jocul a început deja. Roagă gazda să creeze o cameră nouă.");
    if (room.players.size >= 50) return socket.emit("errorMessage","Camera este plină (maximum 50 de jucători).");
    const player = {id:socket.id,name:String(name||"Jucător").trim().slice(0,20),position:1,score:0,answered:false,answer:null,correct:null,connected:true};
    room.players.set(socket.id,player); socket.join(room.code); socket.data.room=room.code; socket.data.role="player";
    socket.emit("joined",{code:room.code}); broadcast(room);
  });
  socket.on("startGame", () => {
    const room=rooms.get(socket.data.room);
    if (!room || room.host!==socket.id || room.status!=="lobby") return;
    if (!room.players.size) return socket.emit("errorMessage","Așteaptă să intre cel puțin un participant.");
    room.round=0; room.status="playing"; room.timeLeft=15;
    room.timer=setInterval(()=>{room.timeLeft--; if(room.timeLeft<=0) advance(room); else broadcast(room);},1000);
    broadcast(room);
  });
  socket.on("answer", ({choice}={}) => {
    const room=rooms.get(socket.data.room); if(!room || room.status!=="playing") return;
    const p=room.players.get(socket.id); if(!p || p.answered) return;
    const q=QUESTIONS[room.round]; const selected=Number(choice);
    if(!Number.isInteger(selected) || selected<0 || selected>=q.a.length) return;
    p.answered=true; p.answer=selected; p.correct=selected===q.correct;
    if(p.correct) { p.score+=100; p.position=Math.min(30,p.position+1+(Math.random()<0.35?1:0)); }
    broadcast(room);
    if([...room.players.values()].every(x=>x.answered)) {
      // Keep the answer visible briefly before the next round.
      stopTimer(room); setTimeout(()=>{ if(room.status==="playing") advance(room); },1800);
    }
  });
  socket.on("nextRound", () => {
    const room=rooms.get(socket.data.room);
    if(room && room.host===socket.id && room.status==="playing") advance(room);
  });
  socket.on("disconnect", () => {
    const room=rooms.get(socket.data.room); if(!room) return;
    if(room.host===socket.id) { stopTimer(room); rooms.delete(room.code); io.to(room.code).emit("roomClosed"); }
    else { const p=room.players.get(socket.id); if(p){p.connected=false; broadcast(room);} }
  });
});

app.get("/health",(_,res)=>res.json({ok:true}));
server.listen(PORT,()=>console.log(`The Alloy Quest running on ${PORT}`));
