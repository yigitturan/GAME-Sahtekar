// Skor tablosu — azalan sıralı. scoreboard: [{id,name,avatar,score}]
export default function Scoreboard({ scoreboard = [], myId, deltas = {} }) {
  if (!scoreboard.length) return null;
  const medal = ["🥇", "🥈", "🥉"];
  return (
    <div className="scoreboard">
      {scoreboard.map((p, i) => (
        <div
          key={p.id}
          className={`score-row rank-${i + 1} ${p.id === myId ? "me" : ""}`}
          style={{ animationDelay: `${i * 0.05}s` }}
        >
          <span className="score-rank">{medal[i] || i + 1}</span>
          <span className="score-avatar">{p.avatar || "🙂"}</span>
          <span className="score-name">
            {p.name} {p.id === myId && <span className="faint">(sen)</span>}
          </span>
          <span className="score-points">
            {p.score}
            {deltas[p.id] ? <span className="score-delta">+{deltas[p.id]}</span> : null}
          </span>
        </div>
      ))}
    </div>
  );
}
