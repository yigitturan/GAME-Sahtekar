import ClueCard from "./ClueCard.jsx";

// clues: { [id]: clue } -> oluşturulma zamanına göre sıralı liste
export default function ClueList({ clues, emptyText = "Henüz ipucu yok." }) {
  const list = Object.entries(clues || {})
    .map(([id, c]) => ({ id, ...c }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (list.length === 0) {
    return <div className="hint">{emptyText}</div>;
  }
  return (
    <div className="clue-list">
      {list.map((c, i) => (
        <ClueCard key={c.id || i} clue={c} fresh={i === list.length - 1} />
      ))}
    </div>
  );
}
