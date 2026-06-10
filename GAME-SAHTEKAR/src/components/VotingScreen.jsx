import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Timer from "./Timer.jsx";
import PlayerCard from "./PlayerCard.jsx";
import EventBanner from "./EventBanner.jsx";
import { submitVote, finishVoting } from "../utils/firebaseHelpers.js";

export default function VotingScreen({ roomCode, room, myId }) {
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const players = room.players || {};
  const me = players[myId] || {};
  const game = room.game || {};
  const isHost = room.hostId === myId;
  const eliminated = !!me.isEliminated;
  const hasVoted = !!me.hasVoted;

  // Yalnızca hayatta olanlar oy verir ve oylanır.
  const aliveEntries = Object.entries(players).filter(([, p]) => !p.isEliminated);
  const votedCount = aliveEntries.filter(([, p]) => p.hasVoted).length;
  const total = aliveEntries.length;

  const confirmVote = async () => {
    if (!selected) return;
    setError("");
    setBusy(true);
    try {
      await submitVote(roomCode, myId, selected);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExpire = () => finishVoting(roomCode).catch(() => {});

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Oylama</span>
        <h2 className="section-title">Sahtekar kim?</h2>
      </div>

      <EventBanner event={game.lastEvent} />

      <Card glow className="stack center">
        <Timer endsAt={game.votingEndsAt} label="OYLAMA SÜRESİ" onExpire={handleExpire} />
        <div className="muted">{votedCount}/{total} oyuncu oy verdi</div>
      </Card>

      {eliminated ? (
        <div className="hint center">
          💀 Elendin, oy veremezsin. Sonucu bekle.
        </div>
      ) : (
        !hasVoted && (
          <div className="hint center">
            Sahtekar olduğunu düşündüğün oyuncuyu seç, sonra oyunu onayla. Onayladıktan
            sonra değiştiremezsin.
          </div>
        )
      )}

      <div className="player-grid">
        {aliveEntries.map(([id, p]) => {
          const isMe = id === myId;
          const canSelect = !eliminated && !hasVoted && !isMe;
          return (
            <PlayerCard
              key={id}
              player={p}
              isMe={isMe}
              showScore
              selectable={canSelect}
              selected={selected === id}
              onClick={() => canSelect && setSelected(id)}
              extra={
                <span className={`badge ${p.hasVoted ? "ready" : ""}`}>
                  {p.hasVoted ? "Oy verdi" : "Bekleniyor"}
                </span>
              }
            />
          );
        })}
      </div>

      {error && <div className="alert error">{error}</div>}

      {!eliminated && !hasVoted && (
        <Button onClick={confirmVote} disabled={!selected || busy}>
          Oyumu Onayla
        </Button>
      )}
      {!eliminated && hasVoted && (
        <div className="alert info center">
          Oyun kaydedildi. Diğer oyuncular bekleniyor...
        </div>
      )}

      {isHost && (
        <Button variant="ghost" size="small" onClick={() => finishVoting(roomCode)}>
          Oylamayı Erken Bitir
        </Button>
      )}
    </div>
  );
}
