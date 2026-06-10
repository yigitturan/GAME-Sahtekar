import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import PlayerList from "./PlayerList.jsx";
import { categoryNames } from "../data/words.js";
import {
  toggleReady,
  updateSettings,
  startGame,
  leaveRoom,
} from "../utils/firebaseHelpers.js";

export default function Lobby({ roomCode, room, myId }) {
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const players = room.players || {};
  const me = players[myId] || {};
  const isHost = room.hostId === myId;
  const settings = room.settings || {};
  const playerCount = Object.keys(players).length;
  const allReady = Object.values(players).every((p) => p.isReady);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (_) {}
  };

  const changeSetting = (key, value) => {
    updateSettings(roomCode, { [key]: value }).catch(() => {});
  };

  const handleStart = async () => {
    setError("");
    try {
      await startGame(roomCode);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleLeave = () => {
    leaveRoom(roomCode, myId).catch(() => {});
    window.location.reload();
  };

  const num = (v, fallback) => {
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? fallback : n;
  };

  const maxImpostors = Math.max(1, playerCount - 1);

  return (
    <div className="stack">
      <div className="phase-header">
        <span className="phase-pill">Lobi</span>
        <h2 className="section-title">Oyuncular toplanıyor</h2>
      </div>

      <Card glow className="stack center">
        <div className="faint">ODA KODU</div>
        <div className="room-code-box">
          <span className="room-code">{roomCode}</span>
          <Button variant="secondary" size="small" onClick={copyCode}>
            {copied ? "Kopyalandı ✓" : "Kopyala"}
          </Button>
        </div>
        <div className="faint">Arkadaşların bu kodla katılabilir</div>
      </Card>

      <Card className="stack">
        <div className="row spread">
          <span className="section-title">Oyuncular ({playerCount})</span>
          <span className="faint">{allReady ? "Herkes hazır" : "Bekleniyor..."}</span>
        </div>
        <PlayerList players={players} myId={myId} />
      </Card>

      {isHost && (
        <Card className="stack">
          <div className="section-title">Oyun Ayarları (Host)</div>
          <div className="settings-grid">
            <label className="field">
              Sahtekar sayısı
              <select
                className="input"
                value={settings.impostorCount}
                onChange={(e) => changeSetting("impostorCount", num(e.target.value, 1))}
              >
                {Array.from({ length: maxImpostors }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>

            <label className="field">
              Maç tur sayısı
              <select
                className="input"
                value={settings.totalRounds}
                onChange={(e) => changeSetting("totalRounds", num(e.target.value, 3))}
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>

            <label className="field">
              İpucu turu sayısı
              <select
                className="input"
                value={settings.clueRounds}
                onChange={(e) => changeSetting("clueRounds", num(e.target.value, 1))}
              >
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>

            <label className="field">
              Tartışma süresi (sn)
              <input
                className="input"
                type="number"
                min="30"
                max="600"
                value={settings.discussionTimeSeconds}
                onChange={(e) => changeSetting("discussionTimeSeconds", num(e.target.value, 120))}
              />
            </label>

            <label className="field">
              Oylama süresi (sn)
              <input
                className="input"
                type="number"
                min="20"
                max="300"
                value={settings.votingTimeSeconds}
                onChange={(e) => changeSetting("votingTimeSeconds", num(e.target.value, 60))}
              />
            </label>

            <label className="field">
              Tahmin süresi (sn)
              <input
                className="input"
                type="number"
                min="15"
                max="180"
                value={settings.guessTimeSeconds}
                onChange={(e) => changeSetting("guessTimeSeconds", num(e.target.value, 45))}
              />
            </label>

            <label className="field">
              Doğrulama süresi (sn)
              <input
                className="input"
                type="number"
                min="15"
                max="180"
                value={settings.guessValidationTimeSeconds}
                onChange={(e) => changeSetting("guessValidationTimeSeconds", num(e.target.value, 45))}
              />
            </label>

            <label className="field" style={{ gridColumn: "1 / -1" }}>
              Kategori
              <select
                className="input"
                value={settings.category}
                onChange={(e) => changeSetting("category", e.target.value)}
              >
                {categoryNames.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <div className="toggle-row">
              <span>Sahtekar yakalanınca kelime tahmini hakkı</span>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={!!settings.impostorCanGuessWord}
                  onChange={(e) => changeSetting("impostorCanGuessWord", e.target.checked)}
                />
                <span className="track"></span>
                <span className="thumb"></span>
              </label>
            </div>
          </div>
        </Card>
      )}

      {error && <div className="alert error">{error}</div>}

      <div className="row" style={{ gap: 10 }}>
        <Button
          variant={me.isReady ? "good" : "secondary"}
          onClick={() => toggleReady(roomCode, myId, !me.isReady)}
        >
          {me.isReady ? "✓ Hazırım" : "Hazır Değilim"}
        </Button>
      </div>

      {isHost && (
        <Button onClick={handleStart} disabled={playerCount < 3 || !allReady}>
          Oyunu Başlat
        </Button>
      )}
      {!isHost && (
        <div className="hint center">
          Host oyunu başlatacak. {playerCount < 3 && "En az 3 oyuncu gerekli."}
        </div>
      )}

      <Button variant="ghost" size="small" onClick={handleLeave}>
        Odadan Ayrıl
      </Button>
    </div>
  );
}
