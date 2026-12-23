# Signor Yahtzee

Giochi da tavolo alcolici per il telefono: Yahtzee (anche online), Drago, Ludo, Wheel e Maiale (la corsa dei maiali).
App React + Vite, impacchettata per Android con Capacitor.

## Avvio

```
npm install
npm run dev
```

Per il gioco online serve anche il server:

```
cd server
npm install
npm run dev
```

L'indirizzo del server si imposta con `VITE_BACKEND_URL` (vedi `.env.example`).

## Controlli

- `npm test`: regole dei giochi e stato della partita
- `npm run test:server`: server online
- `npm run lint`

## Online

L'host esegue le regole e invia lo stato agli altri; il server smista i messaggi.
Chi perde la connessione ha 2 minuti per rientrare: l'app lo fa da sola, usando
il token salvato sul telefono. Se cade l'host, il ruolo passa a un altro giocatore.

App e server vanno pubblicati insieme: le versioni precedenti non sono compatibili.
Variabili del server: `PORT` e `CORS_ORIGIN` (predefinito `*`).
