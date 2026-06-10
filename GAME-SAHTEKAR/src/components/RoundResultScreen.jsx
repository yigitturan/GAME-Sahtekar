import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Scoreboard from "./Scoreboard.jsx";
import { nextRound } from "../utils/firebaseHelpers.js";

// Bir tur (el) bittiğinde: kazanan + skor tablosu + sonraki tura geç.
export default function RoundResultScreen({ roomCode, room, myId }) {
  const r = room.roundResult || {};
  const players = room.players || {};
  const isHost = room.hostId === myId;
  const impostorIds = Object.keys(r.impostors || {});
  const civWin = r.winner === "civilians";
  const isLast = (r.roundNumber || 1) >= (r.totalRounds || 1);

  const go = () => nextRound(roomCode).catch(() => {});

  return (
    <div className="stack">
      <div className={`winner-banner ${r.winner}`}>
        <div className="round-tag">
          Tur {r.roundNumber}/{r.totalRounds} bitti
        </div>
        <div className="who">
          {civWin ? "🎉 Masumlar Kazandı!" : "🕵️ Sahtekar Kazandı!"}
        </div>
        <div className="reason">{r.reason}</div>
      </div>

      <Card className="stack center">
        <div className="faint">GİZLİ KELİME</div>
        <div className="word-card" style={{ width: "100%" }}>
          <div className="word">{r.secretWord}</div>
          {r.category && <div className="cat">Kategori: {r.category}</div>}
        </div>
        <div className="muted">
          Sahtekar{impostorIds.length > 1 ? "lar" : ""}:{" "}
          <b style={{ color: "var(--impostor)" }}>
            {impostorIds.map((id) => r.impostors[id].avatar + " " + r.impostors[id].name).join(", ")}
          </b>
        </div>
      </Card>

      {r.wordGuess && (
        <Card className="stack">
          <div className="section-title">Sahtekarın Tahmini</div>
          <div className="row spread">
            <span className="muted">"{r.wordGuess.guessText}"</span>
            <span className={`badge ${r.guessAccepted ? "ready" : "danger"}`}>
              {r.guessAccepted ? "Kabul edildi ✓" : "Reddedildi ✗"}
            </span>
          </div>
        </Card>
      )}

      <Card className="stack">
        <div className="section-title">⭐ Skor Tablosu</div>
        <Scoreboard scoreboard={r.scoreboard} myId={myId} deltas={r.scoreDeltas} />
      </Card>

      {r.voteMap && Object.keys(r.voteMap).length > 0 && (
        <Card className="stack">
          <div className="section-title">Bu turun oyları</div>
          <div className="vote-result-list">
            {Object.entries(r.voteMap).map(([id, v]) => (
              <div className="vote-line" key={id}>
                <span>{v.voterAvatar || "🙂"} {v.voterName}</span>
                <span className="muted">→ {v.votedPlayerName || "Oy vermedi"}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {isHost ? (
        <Button onClick={go}>
          {isLast ? "🏆 Maçı Bitir ve Sonuçları Gör" : "➡️ Sonraki Tura Geç"}
        </Button>
      ) : (
        <div className="hint center">
          {isLast ? "Host maçı bitirecek." : "Host sonraki turu başlatacak."}
        </div>
      )}
    </div>
  );
}
