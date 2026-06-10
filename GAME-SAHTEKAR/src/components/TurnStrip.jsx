// İpucu sırası şeridi: rastgele oluşturulmuş sıra görsel olarak.
// O an ipucu veren parlar (ışıklı), verenler işaretli, bekleyenler sönük.
export default function TurnStrip({ room, myId }) {
  const players = room.players || {};
  const game = room.game || {};
  const order = game.turnOrder || [];
  const activeIdx = game.currentTurnIndex ?? 0;

  if (!order.length) return null;

  return (
    <div className="turn-strip">
      <div className="turn-strip-title">🎲 İpucu Sırası</div>
      <div className="turn-track">
        {order.map((pid, i) => {
          const p = players[pid] || {};
          const state = i < activeIdx ? "done" : i === activeIdx ? "active" : "todo";
          const me = pid === myId;
          return (
            <div key={pid} className={`turn-node ${state}`} title={p.name}>
              <span className="t-pos">{i + 1}</span>
              <span className="t-av">{p.avatar || "🙂"}</span>
              <span className="t-name">{me ? "Sen" : p.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
