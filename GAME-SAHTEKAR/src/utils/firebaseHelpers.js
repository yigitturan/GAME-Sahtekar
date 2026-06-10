// Tüm Firebase Realtime Database işlemleri. Tur (round) + eleme + skor sistemi.

import {
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp,
  runTransaction,
} from "firebase/database";
import { db } from "../firebase.js";
import { generateRoomCode, generatePlayerId } from "./roomCode.js";
import { randomAvatar } from "../data/avatars.js";
import {
  DEFAULT_SETTINGS,
  SCORE,
  VALIDATION_THRESHOLD,
  assignRoles,
  selectRandomWord,
  buildTurnOrder,
  calculateVotingResult,
  calculateGuessValidation,
  buildVoteMap,
  buildScoreboard,
  aliveCounts,
} from "./gameLogic.js";

// ---------- localStorage ----------
export function savePlayerSession(roomCode, playerId, name) {
  try {
    localStorage.setItem("sahtekar_session", JSON.stringify({ roomCode, playerId, name }));
  } catch (_) {}
}
export function loadPlayerSession() {
  try {
    const raw = localStorage.getItem("sahtekar_session");
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}
export function clearPlayerSession() {
  try {
    localStorage.removeItem("sahtekar_session");
  } catch (_) {}
}

// ---------- Dinleyici ----------
export function subscribeRoom(roomCode, callback) {
  return onValue(ref(db, `rooms/${roomCode}`), (snap) => callback(snap.val()));
}

// ---------- Presence ----------
export function setupPresence(roomCode, playerId) {
  const onlineRef = ref(db, `rooms/${roomCode}/players/${playerId}/isOnline`);
  const lastSeenRef = ref(db, `rooms/${roomCode}/players/${playerId}/lastSeen`);
  set(onlineRef, true);
  set(lastSeenRef, serverTimestamp());
  onDisconnect(onlineRef).set(false);
  onDisconnect(lastSeenRef).set(serverTimestamp());
}
export async function heartbeat(roomCode, playerId) {
  await update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
    isOnline: true,
    lastSeen: serverTimestamp(),
  });
}

// ---------- Oda oluşturma ----------
export async function createRoom(playerName, avatar) {
  const name = (playerName || "").trim();
  if (!name) throw new Error("Lütfen adını gir.");

  let roomCode = generateRoomCode();
  for (let i = 0; i < 5; i++) {
    const existing = await get(ref(db, `rooms/${roomCode}`));
    if (!existing.exists()) break;
    roomCode = generateRoomCode();
  }

  const playerId = generatePlayerId();
  const now = serverTimestamp();

  await set(ref(db, `rooms/${roomCode}`), {
    hostId: playerId,
    status: "lobby",
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    players: {
      [playerId]: {
        name,
        avatar: avatar || randomAvatar(),
        isHost: true,
        isReady: false,
        hasSeenRole: false,
        isOnline: true,
        isEliminated: false,
        score: 0,
        joinedAt: now,
        lastSeen: now,
      },
    },
  });
  savePlayerSession(roomCode, playerId, name);
  return { roomCode, playerId };
}

// ---------- Odaya katılma ----------
export async function joinRoom(roomCode, playerName, avatar) {
  const code = (roomCode || "").trim().toUpperCase();
  const name = (playerName || "").trim();
  if (!name) throw new Error("Lütfen adını gir.");
  if (!code) throw new Error("Lütfen oda kodunu gir.");

  const snap = await get(ref(db, `rooms/${code}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  if (room.status !== "lobby") throw new Error("Bu oyun başlamış, artık katılamazsın.");

  const playerId = generatePlayerId();
  const now = serverTimestamp();
  await update(ref(db, `rooms/${code}/players/${playerId}`), {
    name,
    avatar: avatar || randomAvatar(),
    isHost: false,
    isReady: false,
    hasSeenRole: false,
    isOnline: true,
    isEliminated: false,
    score: 0,
    joinedAt: now,
    lastSeen: now,
  });
  await update(ref(db, `rooms/${code}`), { updatedAt: now });
  savePlayerSession(code, playerId, name);
  return { roomCode: code, playerId };
}

export async function rejoinIfPossible(roomCode, playerId) {
  const snap = await get(ref(db, `rooms/${roomCode}/players/${playerId}`));
  if (!snap.exists()) return false;
  await update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
    isOnline: true,
    lastSeen: serverTimestamp(),
  });
  return true;
}

// ---------- Odadan ayrılma ----------
export async function leaveRoom(roomCode, playerId) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) {
    clearPlayerSession();
    return;
  }
  const room = snap.val();
  const players = room.players || {};
  delete players[playerId];
  const remaining = Object.keys(players);

  if (remaining.length === 0) {
    await remove(ref(db, `rooms/${roomCode}`));
    clearPlayerSession();
    return;
  }
  const updates = {};
  updates[`rooms/${roomCode}/players/${playerId}`] = null;
  if (room.hostId === playerId) {
    const newHostId = remaining[0];
    updates[`rooms/${roomCode}/hostId`] = newHostId;
    updates[`rooms/${roomCode}/players/${newHostId}/isHost`] = true;
  }
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  await update(ref(db), updates);
  clearPlayerSession();
}

// ---------- Lobi ----------
export async function toggleReady(roomCode, playerId, isReady) {
  await update(ref(db, `rooms/${roomCode}/players/${playerId}`), { isReady: !!isReady });
}
export async function updateSettings(roomCode, settings) {
  await update(ref(db, `rooms/${roomCode}/settings`), settings);
}
export async function markReadyAfterRole(roomCode, playerId) {
  await update(ref(db, `rooms/${roomCode}/players/${playerId}`), {
    hasSeenRole: true,
    isReady: true,
  });
}

// ---------- Tur başlatma (ortak) ----------
function buildRoundStart(room, roundNumber) {
  const players = room.players || {};
  const playerIds = Object.keys(players);
  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
  const secretWord = selectRandomWord(settings.category);
  const { impostorIds, roles } = assignRoles(playerIds, settings.impostorCount);
  // Tur başında herkes canlı; sıra düzeni tüm oyuncular.
  const revivePlayers = {};
  playerIds.forEach((id) => (revivePlayers[id] = { ...players[id], isEliminated: false }));
  const turnOrder = buildTurnOrder(revivePlayers);

  const impostorMap = {};
  impostorIds.forEach((id) => (impostorMap[id] = true));

  const updates = {};
  updates[`status`] = "roleReveal";
  updates[`updatedAt`] = serverTimestamp();
  updates[`clues`] = null;
  updates[`votes`] = null;
  updates[`wordGuess`] = null;
  updates[`validationVotes`] = null;
  updates[`roundResult`] = null;
  updates[`game`] = {
    secretWord,
    category: settings.category,
    impostorIds: impostorMap,
    turnOrder,
    currentTurnIndex: 0,
    currentTurnPlayerId: turnOrder[0],
    currentRound: 1, // ipucu turu
    roundNumber, // maç turu (el)
    cycle: 1, // oylama döngüsü
    phaseStartedAt: serverTimestamp(),
  };
  playerIds.forEach((id) => {
    updates[`players/${id}/role`] = roles[id];
    updates[`players/${id}/isEliminated`] = false;
    updates[`players/${id}/hasSeenRole`] = false;
    updates[`players/${id}/isReady`] = false;
    updates[`players/${id}/voteFor`] = null;
    updates[`players/${id}/hasVoted`] = false;
  });
  return updates;
}

function prefix(roomCode, updates) {
  const out = {};
  Object.entries(updates).forEach(([k, v]) => (out[`rooms/${roomCode}/${k}`] = v));
  return out;
}

// ---------- Oyunu başlat ----------
export async function startGame(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  const playerIds = Object.keys(room.players || {});
  if (playerIds.length < 3) throw new Error("En az 3 oyuncu gerekli.");
  if (!playerIds.every((id) => room.players[id].isReady))
    throw new Error("Tüm oyuncular hazır değil.");

  const updates = buildRoundStart(room, 1);
  // Maç başında skorları sıfırla.
  playerIds.forEach((id) => (updates[`players/${id}/score`] = 0));
  await update(ref(db), prefix(roomCode, updates));
}

export async function maybeStartCluePhase(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) return;
  const room = snap.val();
  if (room.status !== "roleReveal") return;
  const ids = Object.keys(room.players || {});
  if (!ids.every((id) => room.players[id].isReady)) return;
  await runTransaction(ref(db, `rooms/${roomCode}/status`), (c) =>
    c === "roleReveal" ? "clue" : c
  );
}

// ---------- İpucu ----------
export async function submitClue(roomCode, playerId, clueText) {
  const text = (clueText || "").trim();
  if (!text) throw new Error("Boş ipucu gönderilemez.");
  if (text.length > 40) throw new Error("İpucu en fazla 40 karakter olabilir.");

  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  if (room.status !== "clue") throw new Error("Şu an ipucu aşamasında değil.");
  if (room.game?.currentTurnPlayerId !== playerId) throw new Error("Sıra sende değil.");

  const cycle = room.game.cycle || 1;
  const clueId = `${cycle}_${room.game.currentRound}_${playerId}_${Date.now()}`;
  const updates = {};
  updates[`rooms/${roomCode}/clues/${clueId}`] = {
    playerId,
    playerName: room.players[playerId]?.name || "?",
    avatar: room.players[playerId]?.avatar || "🙂",
    text,
    round: room.game.currentRound,
    cycle, // hangi tur (eleme döngüsü) — birikmiş ipuçlarını gruplamak için
    createdAt: serverTimestamp(),
  };

  const turnOrder = room.game.turnOrder || [];
  const nextIndex = room.game.currentTurnIndex + 1;
  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };

  if (nextIndex < turnOrder.length) {
    updates[`rooms/${roomCode}/game/currentTurnIndex`] = nextIndex;
    updates[`rooms/${roomCode}/game/currentTurnPlayerId`] = turnOrder[nextIndex];
  } else {
    const nextRound = room.game.currentRound + 1;
    if (nextRound <= settings.clueRounds) {
      updates[`rooms/${roomCode}/game/currentRound`] = nextRound;
      updates[`rooms/${roomCode}/game/currentTurnIndex`] = 0;
      updates[`rooms/${roomCode}/game/currentTurnPlayerId`] = turnOrder[0];
    } else {
      updates[`rooms/${roomCode}/status`] = "discussion";
      updates[`rooms/${roomCode}/game/discussionEndsAt`] =
        Date.now() + settings.discussionTimeSeconds * 1000;
      updates[`rooms/${roomCode}/game/phaseStartedAt`] = serverTimestamp();
    }
  }
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  await update(ref(db), updates);
}

// ---------- Oylamaya geç ----------
export async function startVoting(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) return;
  const settings = { ...DEFAULT_SETTINGS, ...(snap.val().settings || {}) };
  await runTransaction(ref(db, `rooms/${roomCode}`), (cur) => {
    if (!cur || cur.status !== "discussion") return cur;
    cur.status = "voting";
    cur.game = cur.game || {};
    cur.game.votingEndsAt = Date.now() + settings.votingTimeSeconds * 1000;
    cur.game.phaseStartedAt = Date.now();
    Object.keys(cur.players || {}).forEach((id) => {
      if (!cur.players[id].isEliminated) {
        cur.players[id].voteFor = null;
        cur.players[id].hasVoted = false;
      }
    });
    cur.updatedAt = Date.now();
    return cur;
  });
}

// ---------- Oy ver ----------
export async function submitVote(roomCode, voterId, targetId) {
  if (voterId === targetId) throw new Error("Kendine oy veremezsin.");
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  if (room.status !== "voting") throw new Error("Şu an oylama aşamasında değil.");
  if (room.players[voterId]?.isEliminated) throw new Error("Elendin, oy veremezsin.");
  if (room.players[targetId]?.isEliminated) throw new Error("Bu oyuncu zaten elenmiş.");
  if (room.players[voterId]?.hasVoted) throw new Error("Zaten oy verdin.");

  await update(ref(db, `rooms/${roomCode}/players/${voterId}`), {
    voteFor: targetId,
    hasVoted: true,
  });

  const after = (await get(ref(db, `rooms/${roomCode}`))).val();
  const aliveVoters = Object.values(after.players || {}).filter((p) => !p.isEliminated);
  if (aliveVoters.every((p) => p.hasVoted)) {
    await finishVoting(roomCode);
  }
}

// ---------- Yardımcı: yeni "tur"a devam (AYNI kelime, AYNI sahtekar, İPUCU fazı) ----------
// Sahtekar henüz bulunmadıysa oyun yeni kelimeyle DEĞİL aynı kelimeyle, elenenler
// olmadan ipucu vermeyle devam eder. addDeltas gizli (pending) skor olarak birikir;
// oyunculara turun sonuna kadar GÖSTERİLMEZ (sahtekar belli olmasın diye).
function continueWithCluePhase(roomCode, room, lastEvent, addDeltas = {}, eliminatedId = null) {
  // Elemeyi uygula (sıra düzenini buna göre kur).
  const afterPlayers = {};
  Object.entries(room.players || {}).forEach(([id, p]) => {
    afterPlayers[id] = {
      ...p,
      isEliminated: eliminatedId === id ? true : !!p.isEliminated,
    };
  });
  const aliveOrder = buildTurnOrder(afterPlayers); // hayatta olanların rastgele sırası

  // Gizli puanları biriktir.
  const pending = { ...(room.game?.pendingDeltas || {}) };
  Object.entries(addDeltas || {}).forEach(([id, d]) => {
    pending[id] = (pending[id] || 0) + d;
  });

  const updates = {};
  if (eliminatedId) {
    updates[`rooms/${roomCode}/players/${eliminatedId}/isEliminated`] = true;
  }
  updates[`rooms/${roomCode}/status`] = "clue";
  // Eski ipuçları EKRANDA KALIR (sahtekar bulunana dek aynı kelime sürüyor).
  // Yalnızca yeni round (yeni kelime) başlayınca temizlenirler.
  updates[`rooms/${roomCode}/game/cycle`] = (room.game?.cycle || 1) + 1;
  updates[`rooms/${roomCode}/game/currentRound`] = 1; // ipucu alt-turu sıfırlanır
  updates[`rooms/${roomCode}/game/turnOrder`] = aliveOrder;
  updates[`rooms/${roomCode}/game/currentTurnIndex`] = 0;
  updates[`rooms/${roomCode}/game/currentTurnPlayerId`] = aliveOrder[0] || null;
  updates[`rooms/${roomCode}/game/pendingDeltas`] = pending;
  updates[`rooms/${roomCode}/game/lastEvent`] = lastEvent;
  updates[`rooms/${roomCode}/game/phaseStartedAt`] = serverTimestamp();
  // Canlı oyuncuların oylarını sıfırla.
  Object.keys(afterPlayers).forEach((id) => {
    if (!afterPlayers[id].isEliminated) {
      updates[`rooms/${roomCode}/players/${id}/voteFor`] = null;
      updates[`rooms/${roomCode}/players/${id}/hasVoted`] = false;
    }
  });
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  return updates;
}

// ---------- Yardımcı: turu bitir (gizli + son skorları uygula + roundResult) ----------
function endRoundUpdates(roomCode, room, { winner, reason, scoreDeltas, extra = {} }) {
  const updates = {};
  // Tur boyunca biriken gizli puanlar + bu turun son puanlarını birleştir.
  const pending = room.game?.pendingDeltas || {};
  const finalDeltas = { ...pending };
  Object.entries(scoreDeltas || {}).forEach(([id, d]) => {
    finalDeltas[id] = (finalDeltas[id] || 0) + d;
  });

  // Skorları şimdi (turun sonunda) uygula — artık herkese gösterilebilir.
  Object.entries(finalDeltas).forEach(([id, delta]) => {
    const cur = room.players[id]?.score || 0;
    updates[`rooms/${roomCode}/players/${id}/score`] = cur + delta;
  });
  // Gizli birikimi temizle.
  updates[`rooms/${roomCode}/game/pendingDeltas`] = null;

  const impostorIds = Object.keys(room.game?.impostorIds || {});
  const impostors = {};
  impostorIds.forEach((id) => {
    impostors[id] = {
      name: room.players[id]?.name || "?",
      avatar: room.players[id]?.avatar || "🙂",
    };
  });
  // Skor tablosunu güncel haliyle hesapla (tüm deltaları yansıt).
  const projected = {};
  Object.entries(room.players || {}).forEach(([id, p]) => {
    projected[id] = { ...p, score: (p.score || 0) + (finalDeltas[id] || 0) };
  });

  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
  updates[`rooms/${roomCode}/status`] = "roundResult";
  updates[`rooms/${roomCode}/roundResult`] = {
    winner,
    reason,
    secretWord: room.game?.secretWord || null,
    category: room.game?.category || null,
    impostors,
    roundNumber: room.game?.roundNumber || 1,
    totalRounds: settings.totalRounds,
    voteMap: room.game?.lastVoteMap || {},
    scoreboard: buildScoreboard(projected),
    scoreDeltas: finalDeltas,
    ...extra,
  };
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  return updates;
}

// ---------- Oylamayı sonuçlandır ----------
export async function finishVoting(roomCode) {
  // Guard: yalnızca bir client işlesin.
  const guard = await runTransaction(ref(db, `rooms/${roomCode}/status`), (c) =>
    c === "voting" ? "resolving" : c
  );
  if (guard.snapshot.val() !== "resolving") return;

  const room = (await get(ref(db, `rooms/${roomCode}`))).val();
  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
  const result = calculateVotingResult(room.players);
  const voteMap = buildVoteMap(room.players);
  // Sonradan kullanmak için sakla.
  room.game = room.game || {};
  room.game.lastVoteMap = voteMap;
  await update(ref(db, `rooms/${roomCode}/game`), { lastVoteMap: voteMap });

  // Eşitlik / oy yok -> kimse elenmez. Sahtekar gizlice kazanmış sayılır (+1),
  // puan gösterilmeden yeni ipucu turuna geçilir.
  if (result.tie) {
    const tieDeltas = {};
    Object.entries(room.players).forEach(([id, p]) => {
      if (!p.isEliminated && p.role === "impostor") {
        tieDeltas[id] = (tieDeltas[id] || 0) + SCORE.IMPOSTOR_PER_ELIMINATION;
      }
    });
    const updates = continueWithCluePhase(
      roomCode,
      room,
      {
        type: "tie",
        message: "Eşitlik! Kimse elenmedi — sahtekar gizlice puan kazandı. Yeni ipucu turu.",
      },
      tieDeltas,
      null
    );
    await update(ref(db), updates);
    return;
  }

  const outId = result.votedOutPlayerId;
  const outPlayer = room.players[outId];

  if (!result.votedOutIsImpostor) {
    // Masum elendi -> bu eleme için her canlı sahtekara +1 (GİZLİ).
    const elimDeltas = {};
    Object.entries(room.players).forEach(([id, p]) => {
      if (!p.isEliminated && p.role === "impostor") {
        elimDeltas[id] = (elimDeltas[id] || 0) + SCORE.IMPOSTOR_PER_ELIMINATION;
      }
    });

    // Eleme sonrası canlı sayıları (outId artık elendi).
    const after = { ...room.players, [outId]: { ...outPlayer, isEliminated: true } };
    const { impostors, civilians } = aliveCounts(after);

    if (civilians <= impostors) {
      // 1'e 1 kaldı -> sahtekar turu TAM kazandı: ek +2. Tur biter, puanlar açıklanır.
      const fullDeltas = { ...elimDeltas };
      Object.entries(after).forEach(([id, p]) => {
        if (!p.isEliminated && p.role === "impostor") {
          fullDeltas[id] = (fullDeltas[id] || 0) + SCORE.IMPOSTOR_FULL_WIN;
        }
      });
      const updates = {};
      updates[`rooms/${roomCode}/players/${outId}/isEliminated`] = true;
      const endU = endRoundUpdates(roomCode, room, {
        winner: "impostors",
        reason: `${outPlayer?.name} elendi (masumdu). Sahtekar 1'e 1 kalıp turu kazandı!`,
        scoreDeltas: fullDeltas,
        extra: {
          eliminated: {
            name: outPlayer?.name,
            avatar: outPlayer?.avatar,
            role: "civilian",
          },
        },
      });
      await update(ref(db), { ...updates, ...endU });
    } else {
      // Sahtekar daha bulunmadı -> aynı kelimeyle, elenenler olmadan yeni ipucu turu.
      // Puan GİZLİ (pendingDeltas) birikir, gösterilmez.
      const cont = continueWithCluePhase(
        roomCode,
        room,
        {
          type: "eliminated",
          role: "civilian",
          name: outPlayer?.name,
          avatar: outPlayer?.avatar,
          message: `${outPlayer?.name} elendi ama sahtekar değildi! Sahtekar gizlice puan kazandı. Aynı kelimeyle yeni ipucu turu.`,
        },
        elimDeltas,
        outId
      );
      await update(ref(db), cont);
    }
    return;
  }

  // Sahtekar yakalandı.
  if (settings.impostorCanGuessWord) {
    // Tahmin aşamasına geç (henüz elenmedi).
    const updates = {};
    updates[`rooms/${roomCode}/status`] = "guess";
    updates[`rooms/${roomCode}/game/caughtImpostorId`] = outId;
    updates[`rooms/${roomCode}/game/votedOutPlayerName`] = outPlayer?.name;
    updates[`rooms/${roomCode}/game/guessEndsAt`] =
      Date.now() + settings.guessTimeSeconds * 1000;
    updates[`rooms/${roomCode}/game/phaseStartedAt`] = serverTimestamp();
    updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
    await update(ref(db), updates);
  } else {
    // Tahmin kapalı -> sahtekar elenir.
    await resolveImpostorEliminated(roomCode, room, outId, "Sahtekar yakalandı!");
  }
}

// ---------- Sahtekar elendiğinde (tahmin yok / yanlış) ----------
async function resolveImpostorEliminated(roomCode, room, impostorId, reasonPrefix) {
  const updates = {};
  updates[`rooms/${roomCode}/players/${impostorId}/isEliminated`] = true;
  const after = {
    ...room.players,
    [impostorId]: { ...room.players[impostorId], isEliminated: true },
  };
  const { impostors } = aliveCounts(after);

  if (impostors === 0) {
    // Tüm sahtekarlar elendi -> hayatta kalan masumlar +1.
    const scoreDeltas = {};
    Object.entries(after).forEach(([id, p]) => {
      if (!p.isEliminated && p.role === "civilian") {
        scoreDeltas[id] = SCORE.CIVILIAN_SURVIVE_WIN;
      }
    });
    const endU = endRoundUpdates(roomCode, room, {
      winner: "civilians",
      reason: `${reasonPrefix} Masumlar kazandı!`,
      scoreDeltas,
      extra: {
        eliminated: {
          name: room.players[impostorId]?.name,
          avatar: room.players[impostorId]?.avatar,
          role: "impostor",
        },
      },
    });
    await update(ref(db), { ...updates, ...endU });
  } else {
    // Hâlâ sahtekar var -> aynı kelimeyle yeni ipucu turu.
    const cont = continueWithCluePhase(
      roomCode,
      room,
      {
        type: "eliminated",
        role: "impostor",
        name: room.players[impostorId]?.name,
        avatar: room.players[impostorId]?.avatar,
        message: `${reasonPrefix} Bir sahtekar elendi ama hâlâ aranızda sahtekar var!`,
      },
      {},
      impostorId
    );
    await update(ref(db), cont);
  }
}

// ---------- Sahtekar kelime tahmini ----------
export async function submitWordGuess(roomCode, playerId, guessText) {
  const text = (guessText || "").trim();
  if (!text) throw new Error("Boş tahmin gönderilemez.");
  if (text.length > 40) throw new Error("Tahmin en fazla 40 karakter olabilir.");

  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  if (room.status !== "guess") throw new Error("Şu an tahmin aşamasında değil.");
  if (room.game?.caughtImpostorId !== playerId)
    throw new Error("Tahmini sadece yakalanan sahtekar yapabilir.");

  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
  const updates = {};
  updates[`rooms/${roomCode}/wordGuess`] = {
    guessText: text,
    guessedByPlayerId: playerId,
    guessedByPlayerName: room.players[playerId]?.name || "?",
    avatar: room.players[playerId]?.avatar || "🙂",
    createdAt: serverTimestamp(),
  };
  updates[`rooms/${roomCode}/status`] = "guessValidation";
  updates[`rooms/${roomCode}/game/validationEndsAt`] =
    Date.now() + settings.guessValidationTimeSeconds * 1000;
  updates[`rooms/${roomCode}/game/phaseStartedAt`] = serverTimestamp();
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  await update(ref(db), updates);
}

// Tahmin süresi doldu (gönderilmedi) -> sahtekar elenir (yanlış sayılır).
export async function timeoutGuess(roomCode) {
  const guard = await runTransaction(ref(db, `rooms/${roomCode}/status`), (c) =>
    c === "guess" ? "resolving" : c
  );
  if (guard.snapshot.val() !== "resolving") return;
  const room = (await get(ref(db, `rooms/${roomCode}`))).val();
  await resolveImpostorEliminated(
    roomCode,
    room,
    room.game.caughtImpostorId,
    "Sahtekar süresinde tahmin yapamadı."
  );
}

// ---------- Doğrulama oyu ----------
export async function submitGuessValidationVote(roomCode, playerId, vote) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) throw new Error("Oda bulunamadı.");
  const room = snap.val();
  if (room.status !== "guessValidation") throw new Error("Şu an doğrulama aşamasında değil.");
  // Yakalanan sahtekar kendi tahminini oylayamaz.
  if (room.game?.caughtImpostorId === playerId)
    throw new Error("Yakalanan sahtekar oy veremez, oyuncular karar verir.");

  await update(ref(db, `rooms/${roomCode}/validationVotes/${playerId}`), {
    vote: vote === "correct" ? "correct" : "wrong",
    createdAt: serverTimestamp(),
  });

  // Tüm uygun oyuncular (yakalanan sahtekar hariç) oyladıysa sonuçlandır.
  const after = (await get(ref(db, `rooms/${roomCode}`))).val();
  const caughtId = after.game?.caughtImpostorId;
  const eligible = Object.keys(after.players || {}).filter((id) => id !== caughtId);
  const votedCount = Object.keys(after.validationVotes || {}).length;
  if (votedCount >= eligible.length) {
    await finishGuessValidation(roomCode);
  }
}

// ---------- Doğrulamayı sonuçlandır ----------
export async function finishGuessValidation(roomCode) {
  const guard = await runTransaction(ref(db, `rooms/${roomCode}/status`), (c) =>
    c === "guessValidation" ? "resolving" : c
  );
  if (guard.snapshot.val() !== "resolving") return;

  const room = (await get(ref(db, `rooms/${roomCode}`))).val();
  const caughtId = room.game.caughtImpostorId;
  // Yakalanan sahtekar hariç en az 3 oyuncu (ya da hepsi) oylamalı; çoğunluk karar verir.
  const eligibleCount = Object.keys(room.players || {}).filter((id) => id !== caughtId).length;
  const minVoters = Math.min(VALIDATION_THRESHOLD, eligibleCount);
  const { correctVoteCount, wrongVoteCount, isAccepted } = calculateGuessValidation(
    room.validationVotes,
    minVoters
  );

  if (isAccepted) {
    // Sahtekar kelimeyi bildi -> +2, tur biter, sahtekar kazanır.
    const scoreDeltas = { [caughtId]: SCORE.IMPOSTOR_FULL_WIN };
    const endU = endRoundUpdates(roomCode, room, {
      winner: "impostors",
      reason: "Sahtekar kelimeyi doğru bildi! Tam puan kazandı.",
      scoreDeltas,
      extra: {
        wordGuess: room.wordGuess,
        guessAccepted: true,
        correctVoteCount,
        wrongVoteCount,
        validationVotes: room.validationVotes || {},
        eliminated: {
          name: room.players[caughtId]?.name,
          avatar: room.players[caughtId]?.avatar,
          role: "impostor",
        },
      },
    });
    await update(ref(db), endU);
  } else {
    // Bilemedi -> sahtekar elenir; tur devam/bitebilir.
    const extra = {
      wordGuess: room.wordGuess,
      guessAccepted: false,
      correctVoteCount,
      wrongVoteCount,
      validationVotes: room.validationVotes || {},
    };
    // resolveImpostorEliminated içinde roundResult/continue belirlenecek;
    // doğrulama detayını eklemek için elle çağırıyoruz.
    await resolveImpostorEliminatedWithExtra(
      roomCode,
      room,
      caughtId,
      "Sahtekarın tahmini kabul edilmedi.",
      extra
    );
  }
}

async function resolveImpostorEliminatedWithExtra(roomCode, room, impostorId, reasonPrefix, extra) {
  const updates = {};
  updates[`rooms/${roomCode}/players/${impostorId}/isEliminated`] = true;
  const after = {
    ...room.players,
    [impostorId]: { ...room.players[impostorId], isEliminated: true },
  };
  const { impostors } = aliveCounts(after);

  if (impostors === 0) {
    const scoreDeltas = {};
    Object.entries(after).forEach(([id, p]) => {
      if (!p.isEliminated && p.role === "civilian") scoreDeltas[id] = SCORE.CIVILIAN_SURVIVE_WIN;
    });
    const endU = endRoundUpdates(roomCode, room, {
      winner: "civilians",
      reason: `${reasonPrefix} Masumlar kazandı!`,
      scoreDeltas,
      extra: {
        ...extra,
        eliminated: {
          name: room.players[impostorId]?.name,
          avatar: room.players[impostorId]?.avatar,
          role: "impostor",
        },
      },
    });
    await update(ref(db), { ...updates, ...endU });
  } else {
    const cont = continueWithCluePhase(
      roomCode,
      room,
      {
        type: "eliminated",
        role: "impostor",
        name: room.players[impostorId]?.name,
        avatar: room.players[impostorId]?.avatar,
        message: `${reasonPrefix} Bir sahtekar elendi ama hâlâ aranızda sahtekar var!`,
      },
      {},
      impostorId
    );
    await update(ref(db), cont);
  }
}

// ---------- Sonraki tur / maç sonu ----------
export async function nextRound(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) return;
  const room = snap.val();
  const settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
  const currentRoundNumber = room.roundResult?.roundNumber || room.game?.roundNumber || 1;

  if (currentRoundNumber >= settings.totalRounds) {
    await finalizeMatch(roomCode);
    return;
  }
  const updates = buildRoundStart(room, currentRoundNumber + 1);
  await update(ref(db), prefix(roomCode, updates));
}

export async function finalizeMatch(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) return;
  const room = snap.val();
  const scoreboard = buildScoreboard(room.players);
  const top = scoreboard[0]?.score ?? 0;
  const winners = scoreboard.filter((s) => s.score === top && top > 0);

  await update(ref(db, `rooms/${roomCode}`), {
    status: "result",
    result: {
      matchOver: true,
      scoreboard,
      winners,
      totalRounds: { ...DEFAULT_SETTINGS, ...(room.settings || {}) }.totalRounds,
    },
    updatedAt: serverTimestamp(),
  });
}

// ---------- Lobiye dön (skorları sıfırla) ----------
export async function resetToLobby(roomCode) {
  const snap = await get(ref(db, `rooms/${roomCode}`));
  if (!snap.exists()) return;
  const room = snap.val();
  const updates = {};
  updates[`rooms/${roomCode}/status`] = "lobby";
  updates[`rooms/${roomCode}/game`] = null;
  updates[`rooms/${roomCode}/clues`] = null;
  updates[`rooms/${roomCode}/votes`] = null;
  updates[`rooms/${roomCode}/wordGuess`] = null;
  updates[`rooms/${roomCode}/validationVotes`] = null;
  updates[`rooms/${roomCode}/roundResult`] = null;
  updates[`rooms/${roomCode}/result`] = null;
  updates[`rooms/${roomCode}/updatedAt`] = serverTimestamp();
  Object.keys(room.players || {}).forEach((id) => {
    updates[`rooms/${roomCode}/players/${id}/isReady`] = false;
    updates[`rooms/${roomCode}/players/${id}/hasSeenRole`] = false;
    updates[`rooms/${roomCode}/players/${id}/role`] = null;
    updates[`rooms/${roomCode}/players/${id}/voteFor`] = null;
    updates[`rooms/${roomCode}/players/${id}/hasVoted`] = false;
    updates[`rooms/${roomCode}/players/${id}/isEliminated`] = false;
    updates[`rooms/${roomCode}/players/${id}/score`] = 0;
  });
  await update(ref(db), updates);
}
