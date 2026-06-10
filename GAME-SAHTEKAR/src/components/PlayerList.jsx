import PlayerCard from "./PlayerCard.jsx";

// players: { [id]: player }  -> kart grid'i
export default function PlayerList({ players, myId, renderExtra, showScore = false }) {
  const entries = Object.entries(players || {});
  return (
    <div className="player-grid">
      {entries.map(([id, p]) => (
        <PlayerCard
          key={id}
          player={p}
          isMe={id === myId}
          showScore={showScore}
          extra={renderExtra ? renderExtra(id, p) : null}
        />
      ))}
    </div>
  );
}
