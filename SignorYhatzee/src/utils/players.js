// Toglie spazi e nomi vuoti e rende unici i doppioni ("Ada", "Ada 2"):
// statistiche e popup identificano i giocatori per nome.
export function uniqueNames(names) {
  const seen = new Set();
  return names
    .map((n) => (n || '').trim())
    .filter(Boolean)
    .map((name) => {
      let candidate = name;
      for (let i = 2; seen.has(candidate.toLowerCase()); i++) candidate = `${name} ${i}`;
      seen.add(candidate.toLowerCase());
      return candidate;
    });
}

export function shuffle(array) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
