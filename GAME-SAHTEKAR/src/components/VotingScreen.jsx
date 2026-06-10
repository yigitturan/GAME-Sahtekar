import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Timer from "./Timer.jsx";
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

  // Her aday için canlı oy verenler (oy verilir verilmez görünür).
  const votersFor = {};
  aliveEntries.forEach(([id, p]) => {
    if (p.voteFor) {
      (votersFor[p.voteFor] = votersFor[p.voteFor] || []).push({ id, ...p });
    }
  });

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
        <div className="hint center">💀 Elendin, oy veremezsin. Sonucu izle.</div>
      ) : (
        !hasVoted && (
          <div className="hint center">
            Sahtekar olduğunu düşündüğün kişiye tıkla, sonra oyunu onayla. Onayladıktan
            sonra değiştiremezsin. Oylar verildikçe altlarında canlı görünür.
          </div>
        )
      )}

      <div className="vote-board">
        {aliveEntries.map(([id, p]) => {
          const isMe = id === myId;
          const canSelect = !eliminated && !hasVoted && !isMe;
          const voters = votersFor[id] || [];
          const isMyVote = me.voteFor === id;
          const picked = selected === id;
          return (
            <div
              key={id}
              className={`vote-cand ${canSelect ? "clickable" : ""} ${
                isMyVote || (picked && !hasVoted) ? "my-vote" : ""
              } ${isMe ? "is-me" : ""}`}
              onClick={() => canSelect && setSelected(id)}
            >
              <div className="vote-cand-head">
                <span className="vote-cand-av">{p.avatar || "🙂"}</span>
                <span className="vote-cand-name">
                  {p.name}
                  {isMe && <span className="me-tag">sen</span>}
                </span>
                <span className={`vote-count ${voters.length ? "has" : ""}`}>
                  🗳️ {voters.length}
                </span>
              </div>
              <div className="voter-strip">
                {voters.length === 0 ? (
                  <span className="voter-empty">Henüz oy yok</span>
                ) : (
                  voters.map((v) => (
                    <span
                      key={v.id}
                      className={`voter-chip ${v.id === myId ? "is-me" : ""}`}
                    >
                      <span className="vc-av">{v.avatar || "🙂"}</span>
                      {v.id === myId ? "Sen" : v.name}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && <div className="alert error">{error}</div>}

      {!eliminated && !hasVoted && (
        <Button onClick={confirmVote} disabled={!selected || busy}>
          {selected ? `Oyumu Onayla → ${players[selected]?.name || ""}` : "Önce birini seç"}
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
