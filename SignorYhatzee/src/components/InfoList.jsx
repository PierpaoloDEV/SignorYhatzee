// Elenco di regole o effetti: [{ key, title, text, note, color }]
export default function InfoList({ items, color }) {
  return (
    <div className="info-list">
      {items.map((item) => (
        <div key={item.key ?? item.title} className="info-item" style={{ '--item-color': item.color ?? color }}>
          {item.title && <strong>{item.title}</strong>}{item.title && item.text && ': '}{item.text}
          {item.note && <small>{item.note}</small>}
        </div>
      ))}
    </div>
  );
}
