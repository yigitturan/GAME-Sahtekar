import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Scoreboard from "./Scoreboard.jsx";
import Confetti from "./Confetti.jsx";
import { resetToLobby } from "../utils/firebaseHelpers.js";

// Maç sonu: nihai skor tablosu + kazanan(lar) + lobiye dön.
export default function ResultScreen({ roomCode, room, myId }) {
  const result = room.result || {};
  const isHost = room.hostId === myId;
  const scoreboard = result.scoreboard || [];
  const winners = result.winners || [];
  const iWon = winners.some((w) => w.id === myId);

  const goLobby = () => resetToLobby(roomCode).catch(() => {});

  const winnerText =
    winners.length === 0
      ? "Berabere!"
      : winners.length === 1
      ? `${winners[0].avatar || "🏆"} ${winners[0].name} kazandı!`
      : `Berabere: ${winners.map((w) => w.name).join(", ")}`;

  return (
    <div className="stack">
      {winners.length > 0 && <Confetti />}

      <div className="winner-banner civilians">
        <div className="round-tag">🏆 MAÇ BİTTİ • {result.totalRounds} TUR</div>
        <div className="who">{winnerText}</div>
        {iWon && <div className="reason">Tebrikler, sen kazandın! 🎉</div>}
      </div>

      <Card className="stack">
        <div className="section-title">🏅 Final Skor Tablosu</div>
        <Scoreboard scoreboard={scoreboard} myId={myId} />
      </Card>

      {isHost ? (
        <Button onClick={goLobby}>🔄 Yeni Maç / Lobiye Dön</Button>
      ) : (
        <div className="hint center">Host yeni maç başlatacak.</div>
      )}
    </div>
  );
}
