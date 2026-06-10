import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Timer from "./Timer.jsx";
import { submitWordGuess, timeoutGuess } from "../utils/firebaseHelpers.js";

export default function GuessScreen({ roomCode, room, myId }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const game = room.game || {};
  const players = room.players || {};
  const caughtId = game.caughtImpostorId;
  const isCaughtImpostor = caughtId === myId;
  const caughtName = players[caughtId]?.name || "Sahtekar";

  const send = async () => {
    setError("");
    if (!text.trim()) return setError("Boş tahmin gönderilemez.");
    setBusy(true);
    try {
      await submitWordGuess(roomCode, myId, text.trim());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExpire = () => timeoutGuess(roomCode).catch(() => {});

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Sahtekar Tahmini</span>
        <h2 className="section-title">{caughtName} yakalandı!</h2>
      </div>

      <Card glow className="stack center">
        <Timer endsAt={game.guessEndsAt} label="TAHMİN SÜRESİ" onExpire={handleExpire} />
      </Card>

      {isCaughtImpostor ? (
        <Card className="stack">
          <div className="muted">
            Yakalandın! Gizli kelimeyi doğru tahmin edersen kazanabilirsin.
          </div>
          <input
            className="input"
            placeholder="Gizli kelime tahminin (max 40)"
            value={text}
            maxLength={40}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            autoFocus
          />
          <div className="faint">{text.length}/40</div>
          {error && <div className="alert error">{error}</div>}
          <Button onClick={send} disabled={busy}>
            Tahminimi Gönder
          </Button>
        </Card>
      ) : (
        <Card className="stack center">
          <div className="big" style={{ fontSize: "1.2rem", fontWeight: 700 }}>
            🤔 Sahtekar kelimeyi tahmin ediyor...
          </div>
          <div className="muted">Tahminini bekleyin.</div>
        </Card>
      )}
    </div>
  );
}
