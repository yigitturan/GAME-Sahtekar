// Saf (yan etkisiz) oyun mantığı. Firebase'den bağımsızdır.
// Tur (round) bazlı, eleme + skor sistemine göre yeniden yazıldı.

import { wordCategories } from "../data/words.js";

export const DEFAULT_SETTINGS = {
  impostorCount: 1,
  clueRounds: 1,
  totalRounds: 3, // maçtaki tur (el) sayısı
  discussionTimeSeconds: 120,
  votingTimeSeconds: 60,
  guessTimeSeconds: 45,
  guessValidationTimeSeconds: 45,
  category: "Genel",
  impostorCanGuessWord: true,
};

// Puanlar
export const SCORE = {
  IMPOSTOR_PER_ELIMINATION: 1, // yanlış kişi elenince her sahtekara
  CIVILIAN_SURVIVE_WIN: 1, // tüm sahtekarlar elenince hayatta kalan masuma
  IMPOSTOR_FULL_WIN: 2, // sahtekar turu kazanınca / kelimeyi tam bilince
};

export const VALIDATION_THRESHOLD = 3; // "Doğru" için gereken oy

export function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function selectRandomWord(category) {
  const list = wordCategories[category] || wordCategories.Genel;
  return list[Math.floor(Math.random() * list.length)];
}

// Oyunculara rol dağıtır.
export function assignRoles(playerIds, impostorCount = 1) {
  const count = Math.min(
    Math.max(1, impostorCount),
    Math.max(1, playerIds.length - 1)
  );
  const shuffled = shuffle(playerIds);
  const impostorIds = shuffled.slice(0, count);
  const roles = {};
  playerIds.forEach((id) => {
    roles[id] = impostorIds.includes(id) ? "impostor" : "civilian";
  });
  return { impostorIds, roles };
}

// Hayatta olan (elenmemiş) oyuncu id'leri.
export function aliveIds(players) {
  return Object.entries(players || {})
    .filter(([, p]) => !p.isEliminated)
    .map(([id]) => id);
}

export function isImpostor(player) {
  return player?.role === "impostor";
}

// Hayatta kalan sahtekar / masum sayıları.
export function aliveCounts(players) {
  let impostors = 0;
  let civilians = 0;
  Object.values(players || {}).forEach((p) => {
    if (p.isEliminated) return;
    if (p.role === "impostor") impostors++;
    else civilians++;
  });
  return { impostors, civilians };
}

// Oylama sonucu (yalnızca hayatta olanların oyları sayılır).
export function calculateVotingResult(players) {
  const voteCounts = {};
  Object.entries(players || {}).forEach(([, p]) => {
    if (p.isEliminated) return;
    if (p.voteFor) voteCounts[p.voteFor] = (voteCounts[p.voteFor] || 0) + 1;
  });

  let maxVotes = 0;
  let leaders = [];
  Object.entries(voteCounts).forEach(([pid, count]) => {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [pid];
    } else if (count === maxVotes) {
      leaders.push(pid);
    }
  });

  if (leaders.length !== 1 || maxVotes === 0) {
    return { votedOutPlayerId: null, tie: true, voteCounts };
  }
  const votedOutPlayerId = leaders[0];
  return {
    votedOutPlayerId,
    votedOutIsImpostor: players[votedOutPlayerId]?.role === "impostor",
    tie: false,
    voteCounts,
  };
}

// Oy haritası (kim kime).
export function buildVoteMap(players) {
  const map = {};
  Object.entries(players || {}).forEach(([id, p]) => {
    if (p.isEliminated) return;
    map[id] = {
      voterName: p.name,
      voterAvatar: p.avatar || "🙂",
      votedPlayerId: p.voteFor || null,
      votedPlayerName: p.voteFor ? players[p.voteFor]?.name || "?" : null,
    };
  });
  return map;
}

// En az `minVoters` oyuncu "evet/hayır" verince çoğunluk karar verir.
// "Doğru" oyu "Yanlış"tan fazlaysa tahmin kabul edilir.
export function calculateGuessValidation(validationVotes, minVoters = VALIDATION_THRESHOLD) {
  let correctVoteCount = 0;
  let wrongVoteCount = 0;
  Object.values(validationVotes || {}).forEach((v) => {
    if (v.vote === "correct") correctVoteCount++;
    else if (v.vote === "wrong") wrongVoteCount++;
  });
  const totalVotes = correctVoteCount + wrongVoteCount;
  const isAccepted = totalVotes >= minVoters && correctVoteCount > wrongVoteCount;
  return { correctVoteCount, wrongVoteCount, totalVotes, isAccepted };
}

// Sıra düzeni — yalnızca hayatta olanlar.
export function buildTurnOrder(players) {
  return shuffle(aliveIds(players));
}

// Skor tablosu (azalan).
export function buildScoreboard(players) {
  return Object.entries(players || {})
    .map(([id, p]) => ({
      id,
      name: p.name,
      avatar: p.avatar || "🙂",
      score: p.score || 0,
    }))
    .sort((a, b) => b.score - a.score);
}
