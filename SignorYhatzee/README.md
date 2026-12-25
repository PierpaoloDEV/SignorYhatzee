# Signor Yahtzee

Giochi da tavolo alcolici per il telefono: Yahtzee, Drago, Ludo, Wheel, Maiale (la corsa dei maiali), Quest (missioni segrete) e Personaggio (indovina chi sei).
Si gioca su un telefono solo o online, ognuno col suo.
Dalla home si può accendere la modalità astemio: stessi giochi, senza le regole sul bere (vedi `src/utils/sober.js`).
I suoni sono generati dal codice, senza file audio (`src/utils/sounds.js`): con l'app avviata si ascoltano tutti su `/suoni.html`.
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

## App Android

Servono JDK 21 o successivo e l'SDK Android 36 (`JAVA_HOME` e `ANDROID_HOME`).
La cartella `android/` non è nel repo: la crea il secondo comando, solo la prima volta.

```
npm run build
npx cap add android
npx capacitor-assets generate --android
npx cap sync android
cd android
./gradlew assembleDebug
```

Il file da installare è `android/app/build/outputs/apk/debug/app-debug.apk`.
Per l'online, `VITE_BACKEND_URL` va impostato prima di `npm run build`.

## GitHub Pages

A ogni push su `dev` il workflow `.github/workflows/pages.yml` esegue i test, compila l'app e la pubblica.
In Settings → Pages la sorgente deve essere "GitHub Actions".
Per l'online serve la variabile Actions `VITE_BACKEND_URL` con l'indirizzo `https://` del server.

## Controlli

- `npm test`: regole dei giochi e stato della partita
- `npm run test:server`: server online
- `npm run lint`

## Online

Dalla home si crea una stanza col suo codice (fino a 12 persone) e da lì l'host
sceglie i giochi. Signor Quest sta su un canale a parte e resta attivo mentre si
gioca ad altro. L'host esegue le regole, controlla le mosse e invia lo stato agli
altri; il server smista i messaggi e non conosce i giochi (vedi `src/online`).
Chi perde la connessione conserva il posto per 3 ore: l'app rientra da sola,
usando il token salvato sul telefono, e intanto gioca l'host al posto suo. Se cade l'host, il ruolo passa a un altro giocatore.

App e server vanno pubblicati insieme: le versioni precedenti non sono compatibili.
Variabili del server: `PORT` e `CORS_ORIGIN` (predefinito `*`).

La stanza tiene anche la classifica della serata (`src/online/evening.js`): ogni gioco
dice sorsi e posizioni con `result`, l'host li somma e li passa a tutti nel canale
`evening`. Serve un server aggiornato, altrimenti la vede solo l'host.
