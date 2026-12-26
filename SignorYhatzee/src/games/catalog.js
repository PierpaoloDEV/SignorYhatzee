// I colori di ogni gioco stanno in App.css, sotto [data-game="<id>"].
// minPlayers, maxPlayers e slots (nomi sempre presenti, anche vuoti) servono nella stanza online.
export const GAMES = [
  { id: 'yahtzee', emoji: '🎲', name: 'Signor Yahtzee', tagline: 'Il classico gioco dei dadi', minPlayers: 2, maxPlayers: 8 },
  { id: 'drago', emoji: '🐉', name: 'Signor Drago', tagline: "Il gioco dell'oca", minPlayers: 2, maxPlayers: 10 },
  { id: 'ludo', emoji: '♟️', name: 'Signor Ludo', tagline: 'Il gioco da tavolo per 4 giocatori', minPlayers: 2, maxPlayers: 4, slots: 4 },
  { id: 'wheel', emoji: '🧰', name: 'Signor Case', tagline: 'Apri la cassa e tenta la fortuna', minPlayers: 2, maxPlayers: 8 },
  { id: 'maiale', emoji: '🐷', name: 'Signor Maiale', tagline: 'La corsa dove si muore', minPlayers: 2, maxPlayers: 10 },
  { id: 'quest', emoji: '🎯', name: 'Signor Quest', tagline: 'Missioni segrete per tutta la serata', minPlayers: 3, maxPlayers: 12 },
  { id: 'personaggio', emoji: '🎭', name: 'Signor Personaggio', tagline: 'Scopri chi sei, a forza di domande', minPlayers: 2, maxPlayers: 12 },
  { id: 'scacco', emoji: '👑', name: 'Signor Scacco', tagline: 'Scacchi e dama, uno contro uno', minPlayers: 2, maxPlayers: 2 },
  { id: 'roulette', emoji: '🦆', name: 'Signor Roulette', tagline: 'Quackshot Roulette', minPlayers: 2, maxPlayers: 6 },
];

export const getGame = (id) => GAMES.find((g) => g.id === id);
