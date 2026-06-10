import { useState } from "react";

// Flip animasyonlu rol kartı. Tıklayınca açılır.
export default function RoleCard({ isImpostor, onRevealed }) {
  const [flipped, setFlipped] = useState(false);

  const flip = () => {
    if (!flipped) {
      setFlipped(true);
      onRevealed && onRevealed();
    }
  };

  return (
    <div className="flip-scene" onClick={flip}>
      <div className={`flip-card ${flipped ? "flipped" : ""}`}>
        <div className="flip-face front">
          <div className="q">?</div>
          <div className="muted">Rolünü görmek için karta dokun</div>
        </div>
        <div className={`flip-face back ${isImpostor ? "impostor" : "civilian"}`}>
          {isImpostor ? (
            <>
              <div className="role-label impostor">SEN SAHTEKARSIN</div>
              <div className="muted">Kelimeyi bilmiyorsun.</div>
              <div className="faint">İpuçlarından kelimeyi anlamaya çalış.</div>
            </>
          ) : (
            <>
              <div className="role-label civilian">NORMAL OYUNCUSUN</div>
              <div className="muted">Kelimeyi aşağıda göreceksin.</div>
              <div className="faint">Kelimeyi direkt söyleme, dikkatli ipucu ver.</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
