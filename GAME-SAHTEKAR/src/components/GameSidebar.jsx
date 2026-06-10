// Oyun boyunca sağda (masaüstü) / üstte (mobil) duran panel.
// Skorlar + oyuncu durumu (online / elenmiş) takip için.
import { buildScoreboard } from "../utils/gameLogic.js";

const ONLINE_WINDOW = 45000; // ms — son heartbeat bu süre içindeyse "online"

export default function GameSidebar({ room, myId }) {
  const players = room.players || {};
  const board = buildScoreboard(players); // skora göre azalan
  const now = Date.now();
  const aliveTotal = board.filter((p) => !players[p.id]?.isEliminated).length;

  return (
    <aside className="game-side">
      <div className="side-panel">
        <div className="side-title">
          🏅 Skorlar
          <span className="pill-count">{aliveTotal} aktif</span>
        </div>
        <div className="side-scores">
          {board.map((p, i) => {
            const pl = players[p.id] || {};
            const elim = !!pl.isEliminated;
            const online = pl.isOnline && (!pl.lastSeen || now - pl.lastSeen < ONLINE_WINDOW);
            const me = p.id === myId;
            const rankClass = i === 0 && p.score > 0 ? "rank-1" : "";
            return (
              <div
                key={p.id}
                className={`side-row ${me ? "me" : ""} ${rankClass} ${elim ? "is-elim" : ""}`}
              >
                <span className="side-rank">{i + 1}</span>
                <span className="side-av">
                  {p.avatar}
                  <span className={`dot ${online ? "on" : ""}`} />
                </span>
                <span className="side-name">
                  {p.name}
                  {me && <span className="you">sen</span>}
                  {elim && <span className="side-mini-tag"> · 💀 elendi</span>}
                </span>
                <span className="side-pts">{p.score}</span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
