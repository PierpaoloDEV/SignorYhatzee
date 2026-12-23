// I colori di ogni gioco stanno in App.css, sotto [data-game="<id>"].
export const GAMES = [
  { id: 'yahtzee', emoji: '🎲', name: 'Signor Yahtzee', tagline: 'Il classico gioco dei dadi' },
  { id: 'drago', emoji: '🐉', name: 'Signor Drago', tagline: "Il gioco dell'oca" },
  { id: 'ludo', emoji: '♟️', name: 'Signor Ludo', tagline: 'Il gioco da tavolo per 4 giocatori' },
  { id: 'wheel', emoji: '🎡', name: 'Signor Wheel', tagline: 'La ruota della fortuna' },
  { id: 'maiale', emoji: '🐷', name: 'Signor Maiale', tagline: 'La corsa dove si muore' },
];

export const getGame = (id) => GAMES.find((g) => g.id === id);
