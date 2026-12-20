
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
  {cat:"IDENTIFICĂ ALIAJUL",q:"Din ce elemente este formată alama?",a:["Cupru și zinc","Cupru și staniu","Fier și carbon","Aluminiu și magneziu"],correct:0,explain:"Alama este un aliaj format în principal din cupru și zinc."},
  {cat:"IDENTIFICĂ ALIAJUL",q:"Ce aliaj este format în principal din cupru și staniu?",a:["Alamă","Bronz","Oțel","Duraluminiu"],correct:1,explain:"Bronzul tradițional conține cupru și staniu."},
  {cat:"PROPRIETĂȚI",q:"Ce reprezintă un aliaj?",a:["Un metal pur","Un amestec de două sau mai multe elemente, dintre care cel puțin unul este metal","Un compus exclusiv nemetalic","Un tip de plastic"],correct:1,explain:"Aliajele sunt materiale obținute prin combinarea elementelor, cel puțin unul fiind metal."},
  {cat:"STRUCTURA ATOMICĂ",q:"Ce se întâmplă într-o soluție solidă de substituție?",a:["Atomii adăugați înlocuiesc atomii metalului de bază","Atomii dispar","Se formează doar molecule de apă","Atomii rămân exclusiv la suprafață"],correct:0,explain:"Atomii elementului adăugat înlocuiesc o parte dintre atomii rețelei metalice."},
  {cat:"STRUCTURA ATOMICĂ",q:"Unde se poziționează atomii într-o soluție solidă interstițială?",a:["În afara materialului","În spațiile dintre atomii rețelei metalice","Doar la suprafață","În locul tuturor atomilor metalici"],correct:1,explain:"Atomii mici ocupă spațiile interstițiale din rețeaua cristalină."},
  {cat:"PROPRIETĂȚI",q:"Ce element oferă oțelului inoxidabil rezistență la coroziune?",a:["Sodiu","Crom","Calciu","Plumb"],correct:1,explain:"Cromul formează un strat protector la suprafața oțelului."},
  {cat:"PROPRIETĂȚI",q:"Ce înseamnă ductilitatea?",a:["Capacitatea de a fi transformat în fire","Capacitatea de a pluti","Rezistența la temperaturi scăzute","Capacitatea de a atrage magneți"],correct:0,explain:"Ductilitatea este capacitatea unui material de a fi tras în fire."},
  {cat:"APLICAȚII",q:"Ce aliaj este cunoscut pentru memoria formei?",a:["Fontă","Nitinol","Alamă","Bronz"],correct:1,explain:"Nitinolul este un aliaj de nichel și titan cu proprietatea memoriei formei."},
  {cat:"APLICAȚII",q:"Ce aliaj de aluminiu este folosit în industria aerospațială?",a:["Duraluminiu","Fontă","Alamă","Oțel carbon"],correct:0,explain:"Duraluminiul are un raport bun între rezistență și greutate."},
  {cat:"ADEVĂRAT SAU FALS",q:"Carbonul este un metal.",a:["Adevărat","Fals"],correct:1,explain:"Carbonul este un nemetal, dar este important în obținerea oțelului."},
  {cat:"ADEVĂRAT SAU FALS",q:"Toate aliajele conțin exclusiv metale.",a:["Adevărat","Fals"],correct:1,explain:"Oțelul conține carbon, care este un nemetal."},
  {cat:"APLICAȚII",q:"Care este principalul component metalic al oțelului?",a:["Cuprul","Fierul","Aluminiul","Nichelul"],correct:1,explain:"Oțelul este un aliaj pe bază de fier și carbon."},
  {cat:"PROPRIETĂȚI",q:"Ce este maleabilitatea?",a:["Capacitatea de a fi transformat în foi subțiri","Capacitatea de a se evapora","Capacitatea de a se dizolva în apă","Capacitatea de a conduce sunetul"],correct:0,explain:"Maleabilitatea permite deformarea materialului în foi fără rupere."},
  {cat:"IDENTIFICĂ ALIAJUL",q:"Care dintre următoarele este un aliaj al fierului cu un conținut mai mare de carbon decât oțelul?",a:["Bronz","Fontă","Alamă","Nitinol"],correct:1,explain:"Fonta este un aliaj fier-carbon cu un conținut mai ridicat de carbon decât oțelul."},
  {cat:"APLICAȚII",q:"De ce se utilizează aliaje în construcția aeronavelor?",a:["Pentru că sunt întotdeauna transparente","Pentru a obține materiale rezistente și ușoare","Pentru că nu conțin metale","Pentru că se dizolvă ușor"],correct:1,explain:"Greutatea redusă și rezistența mecanică sunt esențiale în aviație."},
  {cat:"PROVOCARE",q:"De ce este oțelul inoxidabil mai rezistent la coroziune decât oțelul obișnuit?",a:["Conține crom care formează un strat protector","Nu conține fier","Este fabricat din plastic","Nu reacționează niciodată cu alte substanțe"],correct:0,explain:"Stratul pasiv bogat în crom protejează materialul împotriva coroziunii."},
  {cat:"PROVOCARE",q:"De ce poate fi mai rezistent un aliaj decât metalul pur?",a:["Elementele adăugate pot împiedica deplasarea straturilor atomice","Are întotdeauna mai puțini atomi","Este întotdeauna mai ușor","Nu are structură cristalină"],correct:0,explain:"Elementele de aliere pot îngreuna deformarea structurii metalice."},
  {cat:"APLICAȚII",q:"Ce aliaj este folosit frecvent la fabricarea instrumentelor muzicale de suflat?",a:["Alamă","Fontă","Duraluminiu","Oțel carbon"],correct:0,explain:"Alama este folosită la instrumente precum trompeta și trombonul."},
  {cat:"RECICLARE",q:"De ce este importantă reciclarea aliajelor?",a:["Reduce consumul de resurse și energie","Transformă orice metal în aur","Elimină complet poluarea","Face materialele imposibil de reutilizat"],correct:0,explain:"Reciclarea poate economisi materii prime și energie."},
  {cat:"RECICLARE",q:"Care poate fi o dificultate în reciclarea aliajelor complexe?",a:["Nu pot fi încălzite","Separarea elementelor componente poate fi dificilă","Nu conțin atomi","Sunt întotdeauna radioactive"],correct:1,explain:"Componentele unui aliaj pot fi greu de separat."},
  {cat:"PROVOCARE",q:"Un material trebuie să fie ușor, dar rezistent. Ce proprietate este deosebit de importantă?",a:["Raportul rezistență/greutate","Culoarea","Transparența","Mirosul"],correct:0,explain:"Un raport bun între rezistență și greutate este valoros în transport și aviație."},
  {cat:"IDENTIFICĂ ALIAJUL",q:"Ce element se adaugă în principal fierului pentru obținerea oțelului?",a:["Carbon","Aur","Argint","Mercur"],correct:0,explain:"Oțelul este format în principal din fier și carbon."},
  {cat:"PROVOCARE",q:"De ce nu este suficient să alegem un material doar după duritate?",a:["Trebuie luate în calcul și alte proprietăți, precum ductilitatea și rezistența la coroziune","Duritatea nu există","Toate materialele au aceeași duritate","Duritatea indică doar culoarea"],correct:0,explain:"Alegerea materialului depinde de utilizare și de mai multe proprietăți."},
  {cat:"APLICAȚII",q:"Ce avantaj oferă aliajele în fabricarea podurilor?",a:["Pot oferi rezistență mecanică și durabilitate","Sunt întotdeauna transparente","Nu au greutate","Nu necesită întreținere niciodată"],correct:0,explain:"Aliajele structurale pot suporta sarcini importante."},
  {cat:"MISIUNE SPECIALĂ",q:"Un obiect trebuie să fie rezistent la coroziune și să fie folosit într-un mediu umed. Ce alegere este potrivită?",a:["Oțel inoxidabil","Fier neprotejat","Sodiu pur","Fontă obișnuită"],correct:0,explain:"Oțelul inoxidabil este ales frecvent pentru rezistența sa la coroziune."},
  {cat:"MISIUNE SPECIALĂ",q:"Un inginer are nevoie de un material cu memorie de formă. Ce va alege?",a:["Nitinol","Alamă","Fontă","Bronz"],correct:0,explain:"Nitinolul poate reveni la o formă prestabilită în anumite condiții."},
  {cat:"LABORATOR",q:"Care este rolul carbonului în oțel?",a:["Influențează duritatea și rezistența materialului","Îl transformă în aluminiu","Îl face transparent","Elimină complet coroziunea"],correct:0,explain:"Conținutul de carbon influențează proprietățile mecanice ale oțelului."},
  {cat:"PROVOCARE",q:"De ce este bronzul potrivit pentru unele sculpturi și monumente?",a:["Are rezistență bună la coroziune și poate fi turnat","Este un gaz","Se dizolvă instantaneu în apă","Este mai ușor decât aerul"],correct:0,explain:"Bronzul poate fi turnat în forme complexe și rezistă relativ bine în timp."},
  {cat:"MISIUNEA FINALĂ",q:"Ai nevoie de un material pentru o piesă de avion: ușor și rezistent. Ce alegi?",a:["Duraluminiu","Plumb pur","Fontă obișnuită","Sare"],correct:0,explain:"Duraluminiul este utilizat în aplicații unde greutatea redusă contează."},
  {cat:"ULTIMA PROVOCARE",q:"Care este principalul motiv pentru care oamenii creează aliaje?",a:["Pentru a obține proprietăți adaptate unei utilizări","Pentru a elimina toate elementele","Pentru a obține doar culori diferite","Pentru a transforma toate metalele în lichide"],correct:0,explain:"Aliajele permit obținerea unor combinații de proprietăți utile."}
];

// Pătratele speciale: scări și șerpi.
const SPECIAL = {
  4:  {to:7,type:"ladder",label:"SCARĂ"},
  8:  {to:12,type:"ladder",label:"SCARĂ"},
  13: {to:10,type:"snake",label:"ȘARPE"},
  17: {to:22,type:"ladder",label:"SCARĂ"},
  21: {to:16,type:"snake",label:"ȘARPE"},
  25: {to:29,type:"ladder",label:"SCARĂ"},
  28: {to:24,type:"snake",label:"ȘARPE"}
};

const rooms = new Map();
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();

function publicState(room) {
  return {
    code:room.code,
    status:room.status,
    round:room.round,
    total:QUESTIONS.length,
    question:room.status==="playing" ? QUESTIONS[room.round] : null,
    timeLeft:room.timeLeft,
    special:SPECIAL,
    players:[...room.players.values()].map(p=>({
      id:p.id,name:p.name,position:p.position,score:p.score,
      answered:p.answered,answer:p.answer,correct:p.correct,
      connected:p.connected,lastMove:p.lastMove
    }))
  };
}

function broadcast(room) {
  io.to(room.code).emit("state",publicState(room));
}

function stopTimer(room) {
  if(room.timer) clearInterval(room.timer);
  room.timer=null;
}

function finish(room) {
  stopTimer(room);
  room.status="finished";
  broadcast(room);
}

function advance(room) {
  if(room.status!=="playing") return;

  stopTimer(room);
  room.round++;

  if(room.round>=QUESTIONS.length) {
    finish(room);
    return;
  }

  room.status="playing";
  room.timeLeft=20;

  for(const p of room.players.values()) {
    p.answered=false;
    p.answer=null;
    p.correct=null;
    p.lastMove="";
  }

  room.timer=setInterval(()=>{
    room.timeLeft--;
    if(room.timeLeft<=0) advance(room);
    else broadcast(room);
  },1000);

  broadcast(room);
}

io.on("connection",socket=>{

  socket.on("createRoom",()=>{
    let c;
    do { c=makeCode(); } while(rooms.has(c));

    const room={
      code:c,host:socket.id,players:new Map(),
      status:"lobby",round:-1,timeLeft:20,timer:null,
      advancing:false
    };

    rooms.set(c,room);
    socket.join(c);
    socket.data.room=c;
    socket.data.role="host";
    socket.emit("created",{code:c});
    broadcast(room);
  });

  socket.on("joinRoom",({code,name}={})=>{
    const room=rooms.get(String(code||"").toUpperCase());

    if(!room) return socket.emit("errorMessage","Codul jocului nu a fost găsit.");
    if(room.status!=="lobby") return socket.emit("errorMessage","Jocul a început deja.");
    if(room.players.size>=50) return socket.emit("errorMessage","Camera este plină.");

    const player={
      id:socket.id,
      name:String(name||"Jucător").trim().slice(0,20),
      position:1,score:0,answered:false,
      answer:null,correct:null,connected:true,lastMove:""
    };

    room.players.set(socket.id,player);
    socket.join(room.code);
    socket.data.room=room.code;
    socket.data.role="player";

    socket.emit("joined",{code:room.code});
    broadcast(room);
  });

  socket.on("startGame",()=>{
    const room=rooms.get(socket.data.room);
    if(!room || room.host!==socket.id || room.status!=="lobby") return;
    if(!room.players.size) {
      return socket.emit("errorMessage","Așteaptă să intre cel puțin un participant.");
    }

    room.round=0;
    room.status="playing";
    room.timeLeft=20;

    room.timer=setInterval(()=>{
      room.timeLeft--;
      if(room.timeLeft<=0) advance(room);
      else broadcast(room);
    },1000);

    broadcast(room);
  });

  socket.on("answer",({choice}={})=>{
    const room=rooms.get(socket.data.room);
    if(!room || room.status!=="playing" || room.advancing) return;

    const p=room.players.get(socket.id);
    if(!p || !p.connected || p.answered) return;

    const q=QUESTIONS[room.round];
    const selected=Number(choice);

    if(!Number.isInteger(selected) || selected<0 || selected>=q.a.length) return;

    p.answered=true;
    p.answer=selected;
    p.correct=selected===q.correct;

    if(p.correct) {
      p.score+=100;
      p.position=Math.min(30,p.position+1);

      const special=SPECIAL[p.position];

      if(special) {
        const from=p.position;
        p.position=special.to;
        p.lastMove=special.type==="ladder"
          ? `🪜 Scară: ${from} → ${special.to}`
          : `🐍 Șarpe: ${from} → ${special.to}`;
      } else {
        p.lastMove="Ai avansat o poziție!";
      }
    } else {
      p.lastMove="Nu ai avansat de această dată.";
    }

    broadcast(room);

    const active=[...room.players.values()].filter(x=>x.connected);

    if(active.length && active.every(x=>x.answered)) {
      room.advancing=true;
      stopTimer(room);

      setTimeout(()=>{
        room.advancing=false;

        if([...room.players.values()].some(p=>p.position>=30)) {
          finish(room);
        } else {
          advance(room);
        }
      },3000);
    }
  });

  socket.on("disconnect",()=>{
    const room=rooms.get(socket.data.room);
    if(!room) return;

    if(room.host===socket.id) {
      stopTimer(room);
      rooms.delete(room.code);
      io.to(room.code).emit("roomClosed");
    } else {
      const p=room.players.get(socket.id);
      if(p) {
        p.connected=false;
        broadcast(room);
      }
    }
  });
});

app.get("/health",(_,res)=>res.json({ok:true}));

server.listen(PORT,()=>console.log(`The Alloy Quest running on ${PORT}`));
