// Salvataggi in localStorage. Aumentare VERSION quando cambia la forma dei
// dati: i salvataggi vecchi vengono ignorati invece di rompere il gioco.
const VERSION = 1;
const key = (name) => `signor:${name}`;

export function load(name) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(name)));
    return saved?.version === VERSION ? saved.data : null;
  } catch {
    return null;
  }
}

export function save(name, data) {
  try {
    localStorage.setItem(key(name), JSON.stringify({ version: VERSION, data }));
  } catch {
    // Spazio esaurito o storage disabilitato: si gioca senza salvataggio.
  }
}

export function clear(name) {
  try {
    localStorage.removeItem(key(name));
  } catch {
    // Vedi sopra.
  }
}
