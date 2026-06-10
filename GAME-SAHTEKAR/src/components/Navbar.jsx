// Üst gezinme çubuğu — oyun logosu + (varsa) oda/tur bilgisi + çıkış.
export default function Navbar({ roomCode, round, totalRounds, onLeave }) {
  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span className="nav-logo">🕵️</span>
        <span>
          <span className="nav-title">SAHTEKAR</span>
          <div className="nav-sub">SOSYAL ÇIKARIM OYUNU</div>
        </span>
      </div>
      <div className="nav-right">
        {round ? (
          <span className="nav-chip">🎯 Tur {round}/{totalRounds || "?"}</span>
        ) : null}
        {roomCode ? <span className="nav-chip">🔑 {roomCode}</span> : null}
        {onLeave ? (
          <button className="nav-leave" onClick={onLeave} title="Oyundan ayrıl">
            🚪 Çıkış
          </button>
        ) : null}
      </div>
    </nav>
  );
}
