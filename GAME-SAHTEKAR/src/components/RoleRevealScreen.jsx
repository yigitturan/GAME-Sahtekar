import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import RoleCard from "./RoleCard.jsx";
import WordCard from "./WordCard.jsx";
import { markReadyAfterRole, maybeStartCluePhase } from "../utils/firebaseHelpers.js";

export default function RoleRevealScreen({ roomCode, room, myId }) {
  const [revealed, setRevealed] = useState(false);
  const players = room.players || {};
  const me = players[myId] || {};
  const isImpostor = me.role === "impostor";
  const game = room.game || {};

  const readyCount = Object.values(players).filter((p) => p.isReady).length;
  const total = Object.keys(players).length;

  const handleReady = async () => {
    await markReadyAfterRole(roomCode, myId);
    // Herkes hazırsa ipucu aşamasına geç (transaction guard ile güvenli).
    await maybeStartCluePhase(roomCode);
  };

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Rol Dağıtımı</span>
        <h2 className="section-title">Rolünü öğren</h2>
      </div>

      <RoleCard isImpostor={isImpostor} onRevealed={() => setRevealed(true)} />

      {revealed && !isImpostor && (
        <WordCard word={game.secretWord} category={game.category} />
      )}
      {revealed && isImpostor && (
        <WordCard hidden category={game.category} />
      )}

      {revealed && (
        <Card className="stack center">
          {me.isReady ? (
            <>
              <div className="badge ready">✓ Hazırsın</div>
              <div className="muted">
                Diğer oyuncular bekleniyor... ({readyCount}/{total})
              </div>
            </>
          ) : (
            <Button onClick={handleReady}>Hazırım</Button>
          )}
        </Card>
      )}

      {!revealed && (
        <div className="hint center">Karta dokunarak rolünü gör.</div>
      )}
    </div>
  );
}
