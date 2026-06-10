export default function ClueCard({ clue }) {
  return (
    <div className="clue-card">
      <div className="clue-head">
        <span>
          <span className="clue-avatar">{clue.avatar || "🙂"}</span>
          {clue.playerName}
        </span>
        <span>Tur {clue.round}</span>
      </div>
      <div className="clue-text">{clue.text}</div>
    </div>
  );
}
