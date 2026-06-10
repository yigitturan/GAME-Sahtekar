import { useEffect, useState, useCallback } from "react";
import { isFirebaseConfigured } from "./firebase.js";
import {
  createRoom,
  joinRoom,
  subscribeRoom,
  setupPresence,
  heartbeat,
  loadPlayerSession,
  clearPlayerSession,
  rejoinIfPossible,
  leaveRoom,
} from "./utils/firebaseHelpers.js";

import Navbar from "./components/Navbar.jsx";
import GameSidebar from "./components/GameSidebar.jsx";
import PlayerNameForm from "./components/PlayerNameForm.jsx";
import Lobby from "./components/Lobby.jsx";
import RoleRevealScreen from "./components/RoleRevealScreen.jsx";
import ClueScreen from "./components/ClueScreen.jsx";
import DiscussionScreen from "./components/DiscussionScreen.jsx";
import VotingScreen from "./components/VotingScreen.jsx";
import GuessScreen from "./components/GuessScreen.jsx";
import GuessValidationScreen from "./components/GuessValidationScreen.jsx";
import RoundResultScreen from "./components/RoundResultScreen.jsx";
import ResultScreen from "./components/ResultScreen.jsx";

export default function App() {
  const [session, setSession] = useState(null); // { roomCode, playerId }
  const [room, setRoom] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);

  // Refresh sonrası kayıtlı oturuma bağlanmayı dene.
  useEffect(() => {
    const saved = loadPlayerSession();
    if (!saved?.roomCode || !saved?.playerId) {
      setLoadingSession(false);
      return;
    }
    rejoinIfPossible(saved.roomCode, saved.playerId)
      .then((ok) => {
        if (ok) setSession({ roomCode: saved.roomCode, playerId: saved.playerId });
        else clearPlayerSession();
      })
      .catch(() => clearPlayerSession())
      .finally(() => setLoadingSession(false));
  }, []);

  // Odaya abone ol + presence kur.
  useEffect(() => {
    if (!session) return;
    const { roomCode, playerId } = session;
    setupPresence(roomCode, playerId);
    const unsub = subscribeRoom(roomCode, (data) => {
      if (data === null) {
        // Oda silindi.
        clearPlayerSession();
        setSession(null);
        setRoom(null);
      } else if (!data.players || !data.players[playerId]) {
        // Oyuncu odadan çıkarılmış/silinmiş.
        clearPlayerSession();
        setSession(null);
        setRoom(null);
      } else {
        setRoom(data);
      }
    });
    const hb = setInterval(() => heartbeat(roomCode, playerId).catch(() => {}), 20000);
    return () => {
      unsub();
      clearInterval(hb);
    };
  }, [session]);

  const handleCreate = useCallback(async (name, avatar) => {
    setError("");
    setBusy(true);
    try {
      const s = await createRoom(name, avatar);
      setSession(s);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  const handleLeave = useCallback(async () => {
    if (!session) return;
    if (!window.confirm("Oyundan ayrılmak istediğine emin misin?")) return;
    try {
      await leaveRoom(session.roomCode, session.playerId);
    } catch (_) {}
    clearPlayerSession();
    setSession(null);
    setRoom(null);
  }, [session]);

  const handleJoin = useCallback(async (code, name, avatar) => {
    setError("");
    setBusy(true);
    try {
      const s = await joinRoom(code, name, avatar);
      setSession(s);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="app-shell">
        <div className="alert error">
          Firebase yapılandırması eksik. Proje kök dizininde <b>.env</b> dosyasını{" "}
          <b>.env.example</b>'a göre doldurun ve sayfayı yenileyin.
        </div>
      </div>
    );
  }

  if (loadingSession) {
    return (
      <div className="loading">
        <div className="spinner" />
        <div>Bağlanıyor...</div>
      </div>
    );
  }

  // Henüz odada değil -> ana ekran.
  if (!session) {
    return (
      <>
        <Navbar />
        <div className="app-shell">
          <PlayerNameForm onCreate={handleCreate} onJoin={handleJoin} busy={busy} />
          {error && <div className="alert error">{error}</div>}
        </div>
      </>
    );
  }

  // Oda verisi yükleniyor.
  if (!room) {
    return (
      <div className="loading">
        <div className="spinner" />
        <div>Oda yükleniyor...</div>
      </div>
    );
  }

  const { roomCode, playerId } = session;
  const props = { roomCode, room, myId: playerId };

  // Oyuncu odada değilse (efekt içinde temizleniyor) boş ekran.
  if (!room.players || !room.players[playerId]) {
    return (
      <div className="loading">
        <div className="spinner" />
        <div>Yönlendiriliyor...</div>
      </div>
    );
  }

  const screens = {
    lobby: <Lobby {...props} />,
    roleReveal: <RoleRevealScreen {...props} />,
    clue: <ClueScreen {...props} />,
    discussion: <DiscussionScreen {...props} />,
    voting: <VotingScreen {...props} />,
    guess: <GuessScreen {...props} />,
    guessValidation: <GuessValidationScreen {...props} />,
    roundResult: <RoundResultScreen {...props} />,
    result: <ResultScreen {...props} />,
  };

  const game = room.game || {};
  const settings = room.settings || {};
  const roundNo =
    room.status === "lobby" || room.status === "result"
      ? null
      : room.roundResult?.roundNumber || game.roundNumber || null;

  // Bu aşamalarda sağ panel (skor/oyuncu takibi) görünür.
  const sidebarStatuses = ["clue", "discussion", "voting", "guess", "guessValidation"];
  const showSidebar = sidebarStatuses.includes(room.status);

  const content =
    screens[room.status] ||
    (room.status === "resolving" ? (
      <div className="loading" style={{ height: "40vh" }}>
        <div className="spinner" />
        <div>Sonuç hesaplanıyor...</div>
      </div>
    ) : (
      <Lobby {...props} />
    ));

  return (
    <>
      <Navbar
        roomCode={roomCode}
        round={roundNo}
        totalRounds={settings.totalRounds}
        onLeave={handleLeave}
      />
      {showSidebar ? (
        <div className="game-layout">
          <div className="game-main">{content}</div>
          <GameSidebar room={room} myId={playerId} />
        </div>
      ) : (
        <div className="app-shell">{content}</div>
      )}
    </>
  );
}
