// Scelta ciclica tra opzioni [{ v: valore, l: etichetta }].
export default function OptionPicker({ label, options, value, onChange, disabled }) {
  const current = options.findIndex((o) => o.v === value);
  const step = (dir) => onChange(options[(current + dir + options.length) % options.length].v);

  return (
    <div className="option">
      <span className="option-label">{label}</span>
      <div className="option-control">
        {!disabled && <button type="button" aria-label={`${label}: precedente`} onClick={() => step(-1)}>◀</button>}
        <span>{options[current]?.l}</span>
        {!disabled && <button type="button" aria-label={`${label}: successivo`} onClick={() => step(1)}>▶</button>}
      </div>
    </div>
  );
}
