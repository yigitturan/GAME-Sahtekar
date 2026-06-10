import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import Timer from "./Timer.jsx";
import {
  submitGuessValidationVote,
  finishGuessValidation,
} from "../utils/firebaseHelpers.js";

export default function GuessValidationScreen({ roomCode, room, myId }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const game = room.game || {};
  const players = room.players || {};
  const isHost = room.hostId === myId;
  const guess = room.wordGuess || {};
  const myVote = room.validationVotes?.[myId]?.vote;

  const caughtId = game.caughtImpostorId;
  const amCaught = myId === caughtId;

  const correctCount = Object.values(room.validationVotes || {}).filter(
    (v) => v.vote === "correct"
  ).length;
  const wrongCount = Object.values(room.validationVotes || {}).filter(
    (v) => v.vote === "wrong"
  ).length;
  const votedCount = Object.keys(room.validationVotes || {}).length;
  // Yakalanan sahtekar hariç oy verebilenler.
  const eligible = Object.keys(players).filter((id) => id !== caughtId).length;
  const minVoters = Math.min(3, eligible);

  const vote = async (choice) => {
    setError("");
    setBusy(true);
    try {
      await submitGuessValidationVote(roomCode, myId, choice);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExpire = () => finishGuessValidation(roomCode).catch(() => {});

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Tahmin Doğrulama</span>
        <h2 className="section-title">Tahmin doğru mu?</h2>
      </div>

      <Card glow className="stack center">
        <Timer endsAt={game.validationEndsAt} label="DOĞRULAMA SÜRESİ" onExpire={handleExpire} />
        <div className="muted">
          ✅ {correctCount} Doğru • ❌ {wrongCount} Yanlış
        </div>
        <div className="faint">
          En az {minVoters} oyuncu oylamalı — çoğunluk karar verir
        </div>
      </Card>

      <div className="row" style={{ gap: 12 }}>
        <div className="word-card" style={{ flex: 1 }}>
          <div className="cat">Gizli Kelime</div>
          <div className="word">{game.secretWord}</div>
        </div>
        <div className="word-card" style={{ flex: 1 }}>
          <div className="cat">Sahtekarın Tahmini</div>
          <div className="word">{guess.guessText}</div>
        </div>
      </div>

      <Card className="stack center">
        <div className="section-title">Sahtekarın tahmini doğru kabul edilsin mi?</div>
        {amCaught ? (
          <div className="hint">
            Tahminini yaptın. Dürüst olun — kelimeyi bulup bulmadığına oyuncular karar veriyor...
          </div>
        ) : myVote ? (
          <div className={`badge ${myVote === "correct" ? "ready" : "danger"}`}>
            Oyun: {myVote === "correct" ? "Doğru kabul" : "Yanlış kabul"}
          </div>
        ) : (
          <div className="row" style={{ gap: 10 }}>
            <Button variant="good" onClick={() => vote("correct")} disabled={busy}>
              Doğru kabul et
            </Button>
            <Button variant="danger" onClick={() => vote("wrong")} disabled={busy}>
              Yanlış kabul et
            </Button>
          </div>
        )}
        {error && <div className="alert error">{error}</div>}
        <div className="faint">{votedCount}/{eligible} oyuncu oyladı</div>
      </Card>

      {isHost && (
        <Button variant="ghost" size="small" onClick={() => finishGuessValidation(roomCode)}>
          Doğrulamayı Erken Bitir
        </Button>
      )}
    </div>
  );
}
