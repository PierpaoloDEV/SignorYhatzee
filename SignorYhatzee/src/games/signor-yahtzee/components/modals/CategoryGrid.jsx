export default function CategoryGrid({ categories, onSelect }) {
  return (
    <div className="choice-grid">
      {categories.map((c) => (
        <button key={c.key} className="choice-btn" onClick={() => onSelect(c.key)}>{c.label}</button>
      ))}
    </div>
  );
}
