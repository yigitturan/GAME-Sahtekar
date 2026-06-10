import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import WordCard from "./WordCard.jsx";
import ClueList from "./ClueList.jsx";
import TurnStrip from "./TurnStrip.jsx";
import EventBanner from "./EventBanner.jsx";
import { submitClue } from "../utils/firebaseHelpers.js";

export default function ClueScreen({ roomCode, room, myId }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const players = room.players || {};
  const me = players[myId] || {};
  const game = room.game || {};
  const isImpostor = me.role === "impostor";
  const isMyTurn = game.currentTurnPlayerId === myId;
  const currentName = players[game.currentTurnPlayerId]?.name || "?";

  const send = async () => {
    setError("");
    if (!text.trim()) return setError("Boş ipucu gönderilemez.");
    setBusy(true);
    try {
      await submitClue(roomCode, myId, text.trim());
      setText("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">
          İpucu Aşaması • Tur {game.currentRound}
        </span>
        <h2 className="section-title">Sırayla ipucu verin</h2>
      </div>

      <EventBanner event={game.lastEvent} />

      <TurnStrip room={room} myId={myId} />

      {isImpostor ? (
        <WordCard hidden category={game.category} />
      ) : (
        <WordCard word={game.secretWord} category={game.category} />
      )}

      <div className={`turn-banner ${isMyTurn ? "my-turn" : ""}`}>
        {isMyTurn ? (
          <span className="big">🎯 Sıra sende!</span>
        ) : (
          <span className="big">
            Sıra: <b>{currentName}</b>
          </span>
        )}
      </div>

      {isMyTurn && (
        <Card className="stack">
          <input
            className="input"
            placeholder="Kısa ipucu (max 40 karakter)"
            value={text}
            maxLength={40}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            autoFocus
          />
          <div className="faint">{text.length}/40</div>
          {error && <div className="alert error">{error}</div>}
          <Button onClick={send} disabled={busy}>
            İpucunu Gönder
          </Button>
          {isImpostor && (
            <div className="hint">
              Sen sahtekarsın — kelimeyi bilmiyorsun. Gruba uyum sağlamaya çalış!
            </div>
          )}
        </Card>
      )}

      <Card className="stack">
        <div className="section-title">İpuçları</div>
        <ClueList clues={room.clues} emptyText="İlk ipucu bekleniyor..." />
      </Card>
    </div>
  );
}
