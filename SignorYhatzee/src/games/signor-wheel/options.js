import { forMode } from '../../utils/sober';

// Come nelle casse di Counter-Strike, dalla più comune alla più rara
export const RARITIES = {
  common: { name: 'Comune', color: '#4b69ff' },
  rare: { name: 'Rara', color: '#8847ff' },
  epic: { name: 'Epica', color: '#d32ce6' },
  legendary: { name: 'Leggendaria', color: '#eb4b4b' },
  special: { name: '★ Speciale', color: '#ffc94d' }, // sulla striscia resta coperta
};

// Quanto spesso, insieme a una carta qualsiasi, c'è anche un'altra cassa da dare a chi si vuole
export const BONUS_CHANCE = 0.07;

// Le carte della cassa: hanno tutte la stessa probabilità, le rarità alte escono
// meno perché hanno meno carte. `sips` è chi beve di sicuro, vedi plannedSips. `sober` è la versione per astemi.
const ALL_OPTIONS = [
  { label: 'Bevi 1', sips: { me: 1 }, rarity: 'common', icon: '🍺', text: 'Bevi 1 sorso!',
    sober: { label: 'Barzelletta', icon: '🤡', text: "Racconta una barzelletta. Se non ride nessuno, raccontane un'altra." } },
  { label: 'Bevi 2', sips: { me: 2 }, rarity: 'common', icon: '🍻', text: 'Bevi 2 sorsi!',
    sober: { label: 'Scioglilingua', icon: '👅', text: "Di' uno scioglilingua tre volte di fila senza sbagliare." } },
  { label: 'Bevi 3', sips: { me: 3 }, rarity: 'rare', icon: '🥃', text: 'Bevi 3 sorsi!',
    sober: { label: 'Obbligo', icon: '🎬', text: 'Il gruppo sceglie qualcosa da farti fare subito.' } },
  { label: 'Dai 1', rarity: 'common', icon: '🎯', text: 'Distribuisci 1 sorso!',
    sober: { label: 'Domanda', icon: '❓', text: 'Fai una domanda a chi vuoi: deve rispondere sinceramente.' } },
  { label: 'Dai 2', rarity: 'common', icon: '🏹', text: 'Distribuisci 2 sorsi!',
    sober: { label: 'Duello', icon: '✂️', text: 'Sfida chi vuoi a sasso-carta-forbice, al meglio di tre.' } },
  { label: 'Dai 3', rarity: 'rare', icon: '🔫', text: 'Distribuisci 3 sorsi!',
    sober: { label: 'Comando', icon: '🫡', text: 'Dai un ordine a chi vuoi: deve eseguirlo subito.' } },
  { label: 'Sinistra', rarity: 'common', icon: '👈', text: 'Beve il giocatore alla tua sinistra!',
    sober: "Fai un complimento al giocatore alla tua sinistra." },
  { label: 'Destra', rarity: 'common', icon: '👉', text: 'Beve il giocatore alla tua destra!',
    sober: "Imita il giocatore alla tua destra finché qualcuno non ride." },
  { label: 'Occhi Serpente', rarity: 'epic', icon: '🐍', text: 'Adesso hai gli occhi di serpente. Se incroci lo sguardo con un partecipante, lui/lei deve bere. Dura finché non li riceve un altro.', type: 'snake',
    sober: "Adesso hai gli occhi di serpente. Se incroci lo sguardo con un partecipante, resta di pietra per 10 secondi. Dura finché non li riceve un altro." },
  { label: 'Re del Pollice', rarity: 'epic', icon: '👍', text: 'Sei il re del pollice. Metti il pollice sul tavolo quando vuoi: l\'ultimo a farlo beve! Resti re finché non lo diventa un altro.', type: 'thumb',
    sober: "Sei il re del pollice. Metti il pollice sul tavolo quando vuoi: l'ultimo a farlo ha perso! Resti re finché non lo diventa un altro." },
  { label: 'Bomba', rarity: 'legendary', icon: '💣', text: 'Tieni gli occhi chiusi mentre gli altri partecipanti si passano la bomba l\'un l\'altro. Urla \'BOMBA\' in qualsiasi momento per far esplodere la bomba. Chi la stava tenendo in quel momento beve.',
    sober: "Tieni gli occhi chiusi mentre gli altri partecipanti si passano la bomba l'un l'altro. Urla 'BOMBA' in qualsiasi momento per far esplodere la bomba. Chi la stava tenendo in quel momento ha perso." },
  { label: 'Cambio Nome', rarity: 'legendary', icon: '📛', text: 'Scegli un nuovo nome. D\'ora in poi chiunque ti chiami col tuo vecchio nome deve bere (segnalo nelle regole extra, questo rimane attivo per tutta la partita e per tutti i giocatori a cui esce).', type: 'nameChange',
    sober: "Scegli un nuovo nome. D'ora in poi chiunque ti chiami col tuo vecchio nome deve chiederti scusa. Vale per tutta la partita." },
  { label: 'Categorie', rarity: 'common', icon: '📝', text: 'Scegli una categoria, iniziando da te scegli un elemento di quella categoria e a turno continuate. Il primo che sbaglia o ripete beve.',
    sober: "Scegli una categoria, iniziando da te scegli un elemento di quella categoria e a turno continuate. Il primo che sbaglia o ripete ha perso." },
  { label: 'Chi è più', rarity: 'common', icon: '👆', text: 'Di\' qualcosa che inizi con "chi è più". Tutti i partecipanti devono indicare la persona che corrisponde di più alla domanda. Chi ha più dita puntate beve.',
    sober: "Di' qualcosa che inizi con \"chi è più\". Tutti i partecipanti devono indicare la persona che corrisponde di più alla domanda." },
  { label: 'Gemelli', rarity: 'epic', icon: '👯', text: 'Devi diventare il gemello del giocatore dopo di te fino al tuo prossimo turno. Devi ripetere ogni singolo movimento che sta facendo. Bevi ogni volta che non ripeti un movimento (segnalo nel riepilogo e ricorda dura fino al prossimo turno del giocatore a cui è uscito).', type: 'twin',
    sober: "Devi diventare il gemello del giocatore dopo di te fino al tuo prossimo turno. Devi ripetere ogni singolo movimento che sta facendo." },
  { label: 'Non ho mai', rarity: 'common', icon: '🙅‍♂️', text: 'Di\' qualcosa che non hai mai fatto. Chi l\'ha fatto deve bere.',
    sober: "Di' qualcosa che non hai mai fatto. Chi l'ha fatto alza la mano e racconta." },
  { label: 'Social', sips: { all: 1 }, rarity: 'rare', icon: '🥂', text: 'Brindisi collettivo! Bevono tutti.',
    sober: { label: 'Abbraccio', icon: '🫂', text: 'Abbraccio collettivo. Ne avete bisogno tutti.' } },
  { label: 'Vero o Falso', rarity: 'common', icon: '🎭', text: 'Di\' qualcosa, gli altri partecipanti devono indovinare se è vero o falso. Chi sbaglia beve.',
    sober: "Di' qualcosa, gli altri partecipanti devono indovinare se è vero o falso." },
  { label: 'Zen', rarity: 'epic', icon: '🧘', text: 'Tieni gli occhi chiusi fino al tuo prossimo turno. Devi bere ogni volta che li apri (segnalo nel riepilogo e ricorda: dura fino al tuo prossimo turno).', type: 'zen',
    sober: "Tieni gli occhi chiusi fino al tuo prossimo turno." },
  { label: 'Testa o Croce', rarity: 'rare', icon: '💰', text: 'Lancia una moneta (o usa un\'app) e chiama testa o croce. Se sbagli bevi tu, se indovini bevono tutti gli altri!',
    sober: "Lancia una moneta (o usa un'app) e chiama testa o croce. Se sbagli fai una penitenza, se indovini la fa chi vuoi tu!" },
  { label: 'Swing', rarity: 'rare', icon: '💃', text: 'Fai un passo di danza o un gesto. A turno bisogna ripetere tutti i movimenti fatti dai giocatori precedenti e aggiungerne uno nuovo. Il primo che sbaglia o dimentica un movimento beve!',
    sober: "Fai un passo di danza o un gesto. A turno bisogna ripetere tutti i movimenti fatti dai giocatori precedenti e aggiungerne uno nuovo. Il primo che sbaglia o dimentica un movimento ha perso!" },
  { label: 'Straniero', rarity: 'epic', icon: '🌎', text: 'Cambia lingua o accento fino al tuo prossimo turno. Se sbagli a parlare o te ne dimentichi, bevi!', type: 'foreigner',
    sober: "Cambia lingua o accento fino al tuo prossimo turno." },
  { label: 'Karaoke', rarity: 'legendary', icon: '🎤', text: 'Inizia a cantare una canzone. Gli altri devono cantare con te la stessa canzone. Chi non canta o non la conosce beve!',
    sober: "Inizia a cantare una canzone. Gli altri devono cantare con te la stessa canzone." },
  { label: 'Frase', rarity: 'rare', icon: '💬', text: 'Di\' una parola. Il prossimo deve aggiungere una parola per formare una frase, e così via. Il primo che non trova una parola valida beve!',
    sober: "Di' una parola. Il prossimo deve aggiungere una parola per formare una frase, e così via. Il primo che non trova una parola valida ha perso!" },
  { label: 'Buzz', rarity: 'rare', icon: '🐝', text: 'Scegli un numero e inizia a contare. Invece di dire il numero 4 (o numeri che lo contengono) bisogna dire "BUZZ". Chi sbaglia beve!',
    sober: "Scegli un numero e inizia a contare. Invece di dire il numero 4 (o numeri che lo contengono) bisogna dire \"BUZZ\". Chi sbaglia ha perso!" },
  { label: 'Pasta', rarity: 'epic', icon: '🍝', text: 'Fino al tuo prossimo turno devi inserire almeno un formato di pasta in ogni tua frase. Se sbagli o te ne dimentichi, bevi!', type: 'pasta',
    sober: "Fino al tuo prossimo turno devi inserire almeno un formato di pasta in ogni tua frase." },
  { label: 'Regola', rarity: 'special', icon: '📜', text: 'Crea una nuova regola! Chi non la rispetta deve bere. Scrivi la tua regola nel box qui sotto.', type: 'customRule',
    sober: "Crea una nuova regola, valida per tutti fino a fine partita! Scrivila nel box qui sotto." },
];

const cards = (sober) => forMode(ALL_OPTIONS, sober).map((card) => ({ ...card, color: RARITIES[card.rarity].color }));
const OPTIONS = cards(false);
const SOBER_OPTIONS = cards(true);
export const optionsFor = (sober) => (sober ? SOBER_OPTIONS : OPTIONS);
