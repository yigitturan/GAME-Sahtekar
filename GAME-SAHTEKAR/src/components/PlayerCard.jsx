import Badge from "./Badge.jsx";

export default function PlayerCard({
  player,
  isMe = false,
  selectable = false,
  selected = false,
  impostorHighlight = false,
  showScore = false,
  onClick,
  extra,
}) {
  const offline = player.isOnline === false;
  const eliminated = !!player.isEliminated;
  const cls = [
    "player-card",
    selectable ? "selectable" : "",
    selected ? "selected" : "",
    impostorHighlight ? "impostor-highlight" : "",
    isMe ? "is-me" : "",
    offline ? "offline-card" : "",
    eliminated ? "eliminated-card" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls} onClick={selectable ? onClick : undefined}>
      <div className="avatar">{player.avatar || "🙂"}</div>
      <div className="pname">
        {player.name} {isMe && <span className="faint">(sen)</span>}
      </div>
      <div className="badges">
        {player.isHost && <Badge variant="host">★ Host</Badge>}
        {showScore && <span className="score-tag">⭐ {player.score || 0}</span>}
        {eliminated && <span className="elim-tag">💀 Elendi</span>}
        {!eliminated && player.isReady && <Badge variant="ready">✓ Hazır</Badge>}
        {!eliminated && (
          <Badge variant={offline ? "offline" : "online"}>
            {offline ? "● Çevrimdışı" : "● Çevrimiçi"}
          </Badge>
        )}
        {extra}
      </div>
    </div>
  );
}
