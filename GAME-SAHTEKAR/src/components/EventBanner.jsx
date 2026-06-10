// game.lastEvent'i gösteren bilgi şeridi (eleme / eşitlik mesajları).
export default function EventBanner({ event }) {
  if (!event) return null;
  const kind = event.type === "tie" ? "tie" : event.role === "impostor" ? "impostor" : "civilian";
  const emoji = event.type === "tie" ? "⚖️" : event.role === "impostor" ? "🎉" : "💀";
  return (
    <div className={`event-banner ${kind}`}>
      <div className="ev-emoji">
        {emoji} {event.avatar || ""}
      </div>
      <div>{event.message}</div>
    </div>
  );
}
