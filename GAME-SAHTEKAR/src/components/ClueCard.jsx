export default function ClueCard({ clue, fresh = false }) {
  return (
    <div className={`clue-card ${fresh ? "fresh" : ""}`}>
      <div className="clue-head">
        <span>
          <span className="clue-avatar">{clue.avatar || "🙂"}</span>
          {clue.playerName}
        </span>
        <span>Tur {clue.cycle || clue.round}</span>
      </div>
      <div className="clue-text">{clue.text}</div>
    </div>
  );
}
