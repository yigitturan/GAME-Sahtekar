import { useState } from "react";
import Card from "./Card.jsx";
import Button from "./Button.jsx";
import AvatarPicker from "./AvatarPicker.jsx";
import { randomAvatar } from "../data/avatars.js";

// Ana ekran: isim + karakter seç, oda oluştur veya oda koduna katıl.
export default function PlayerNameForm({ onCreate, onJoin, busy }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [avatar, setAvatar] = useState(() => randomAvatar());
  const [error, setError] = useState("");

  const handleCreate = () => {
    if (!name.trim()) return setError("Lütfen adını gir.");
    setError("");
    onCreate(name.trim(), avatar);
  };

  const handleJoin = () => {
    if (!name.trim()) return setError("Lütfen adını gir.");
    if (!code.trim()) return setError("Lütfen oda kodunu gir.");
    setError("");
    onJoin(code.trim().toUpperCase(), name.trim(), avatar);
  };

  return (
    <div className="stack">
      <div>
        <h1 className="app-title">SAHTEKAR</h1>
        <p className="subtitle">
          Arkadaş grubuyla oynanan sosyal çıkarım & kelime tahmin oyunu
        </p>
      </div>

      <Card glow className="stack">
        <AvatarPicker value={avatar} onChange={setAvatar} />

        <label className="field">
          Oyuncu adın
          <input
            className="input"
            placeholder="Adını yaz..."
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
        </label>

        {error && <div className="alert error">{error}</div>}

        <Button onClick={handleCreate} disabled={busy}>
          {busy ? "..." : "Oda Oluştur"}
        </Button>

        <hr className="divider" />

        <label className="field">
          Oda kodu ile katıl
          <input
            className="input code"
            placeholder="ABC123"
            value={code}
            maxLength={6}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          />
        </label>
        <Button variant="secondary" onClick={handleJoin} disabled={busy}>
          Odaya Katıl
        </Button>
      </Card>

      <Card className="stack">
        <div className="section-title">Nasıl oynanır?</div>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
          Her turda gizli bir kelime seçilir. Oyuncuların çoğu kelimeyi görür,
          ama aranızda gizli bir <b style={{ color: "var(--impostor)" }}>sahtekar</b>{" "}
          vardır ve kelimeyi bilmez. Sırayla ipucu verir, Discord'da tartışır ve
          oylama ile sahtekarı bulmaya çalışırsınız. Yanlış kişiyi elerseniz
          sahtekar puan kazanır; sahtekarı bulursanız siz kazanırsınız. En çok
          puanı toplayan maçı kazanır!
        </p>
        <div className="faint">Parti oyunu • 3+ oyuncu • Discord ile birlikte</div>
      </Card>
    </div>
  );
}
