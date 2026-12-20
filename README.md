# The Alloy Quest

Joc multiplayer în timp real pentru o clasă: gazda proiectează tabloul de bord, iar fiecare participant intră de pe telefon cu un cod de 6 caractere.

## Ce include
- Cameră de joc creată de gazdă și cod de acces.
- Până la 50 de participanți.
- 12 runde despre aliaje, cu 15 secunde/rundă.
- Răspunsuri simultane de pe telefoane.
- Tablă proiectată cu poziția fiecărui participant.
- Panou live cu nume, progres, scor și răspunsul individual trimis.
- Clasament final.
- Corect = 100 puncte și avansare cu 1 sau 2 căsuțe.

Durată de joc: aproximativ 3–4 minute de întrebări, plus conectare și clasament. Gazda poate trece manual la runda următoare.

## Testare pe calculator
Necesită Node.js 18+.

```bash
npm install
npm start
```
Deschide http://localhost:3000. Creează o cameră într-o fereastră, apoi deschide aceeași adresă într-o fereastră incognito pentru a testa un participant.

## Folosire pe telefoane în aceeași rețea Wi-Fi
Pornește serverul pe laptop. Află IP-ul local al laptopului și deschide `http://IP-UL-LAPTOPULUI:3000` pe telefoane. Permite Node.js în firewall dacă este solicitat.

## Publicare online
Pentru ca elevii să intre de oriunde, publică proiectul pe un serviciu Node.js care suportă WebSockets (de exemplu Render sau Railway):
1. Încarcă folderul proiectului într-un repository GitHub.
2. Creează un serviciu Web Service din repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Deschide URL-ul HTTPS primit. Gazda și participanții folosesc același URL.

## Notă
Camerele și scorurile sunt păstrate în memoria serverului. Nu reporni serviciul în timpul jocului; la repornire camerele active se pierd. Nu sunt necesare conturi de elevi.
