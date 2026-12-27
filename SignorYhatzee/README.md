# Signor Yahtzee

Giochi da tavolo alcolici per il telefono: Yahtzee, Drago, Ludo, Case (le casse da aprire, nel codice `wheel`), Maiale (la corsa dei maiali), Quest (missioni segrete), Personaggio (indovina chi sei), Scacco (scacchi e dama, in due) e Roulette (la roulette russa, ma con una papera).
Si gioca su un telefono solo o online, ognuno col suo.
Dalla home si può accendere la modalità astemio: stessi giochi, senza le regole sul bere (vedi `src/utils/sober.js`).
I suoni sono generati dal codice, senza file audio (`src/utils/sounds.js`): con l'app avviata si ascoltano tutti su `/suoni.html`.
App React + Vite, impacchettata per Android e iPhone con Capacitor.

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

In sviluppo l'app usa `http://localhost:3001`, compilata usa il server pubblico (vedi
`src/online/useRoom.js`). `VITE_BACKEND_URL` li sostituisce entrambi (vedi `.env.example`).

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
Per usare un altro server online, `VITE_BACKEND_URL` va impostato prima di `npm run build`.

## App iPhone

Il progetto Xcode è in `ios/`. Il workflow `.github/workflows/ios.yml` lo compila a ogni
modifica della parte iOS; lanciato a mano (Actions > App iPhone > Run workflow)
firma l'app e la carica su TestFlight. Per lanciarlo a mano deve essere su `main`.
Il primo di ogni mese ricarica da solo la versione di `main`, perché su TestFlight le
build scadono dopo 90 giorni. Dopo 60 giorni senza attività nel repo GitHub sospende
i lanci automatici: si riattivano da Actions > App iPhone > Enable workflow.

Servono l'app creata su App Store Connect con ID `it.signoryahtzee.app` e questi valori
in Settings > Secrets and variables > Actions:

- secret `ASC_KEY_P8`: contenuto del file `.p8` della chiave API (ruolo Admin)
- secret `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`
- variabile `VITE_BACKEND_URL`, facoltativa: un server online diverso da quello pubblico, in `https`

Con un Mac: `npm run build`, `npx cap sync ios`, `npx cap open ios`.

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
