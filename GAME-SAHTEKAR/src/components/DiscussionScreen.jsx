import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Timer from "./Timer.jsx";
import WordCard from "./WordCard.jsx";
import ClueList from "./ClueList.jsx";
import PlayerList from "./PlayerList.jsx";
import EventBanner from "./EventBanner.jsx";
import { startVoting } from "../utils/firebaseHelpers.js";

export default function DiscussionScreen({ roomCode, room, myId }) {
  const players = room.players || {};
  const me = players[myId] || {};
  const game = room.game || {};
  const isHost = room.hostId === myId;
  const isImpostor = me.role === "impostor";
  const eliminated = !!me.isEliminated;

  const aliveCount = Object.values(players).filter((p) => !p.isEliminated).length;

  // Süre bitince oylamaya geç (transaction guard fonksiyonun içinde).
  const handleExpire = () => startVoting(roomCode).catch(() => {});

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Tartışma</span>
        <h2 className="section-title">Discord'da tartışın</h2>
      </div>

      <EventBanner event={game.lastEvent} />

      {eliminated && (
        <div className="hint center">
          💀 Bu turda elendin — izleyici modundasın. Sonraki turda geri döneceksin.
        </div>
      )}

      <Card glow className="stack center">
        <Timer
          endsAt={game.discussionEndsAt}
          label="OYLAMAYA KALAN"
          onExpire={handleExpire}
        />
        <div className="muted">
          {aliveCount} oyuncu hayatta. Süre bitince oylama otomatik başlar.
        </div>
      </Card>

      {isImpostor ? (
        <WordCard hidden category={game.category} />
      ) : (
        <WordCard word={game.secretWord} category={game.category} />
      )}

      <Card className="stack">
        <div className="section-title">İpuçları</div>
        <ClueList clues={room.clues} />
      </Card>

      <Card className="stack">
        <div className="section-title">Oyuncular</div>
        <PlayerList players={players} myId={myId} showScore />
      </Card>

      {isHost && (
        <Button onClick={() => startVoting(roomCode)}>
          Tartışmayı Bitir ve Oylamaya Geç
        </Button>
      )}
    </div>
  );
}
