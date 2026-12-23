// Per chi non è di turno: aspetta la scelta di un altro giocatore.
export default function WaitingFor({ state, children }) {
  return <p className="subtitle">⏳ In attesa di <b>{state.players[state.player] ?? "..."}</b> {children}...</p>;
}
