// 6 karakterli, büyük harf + rakam karışık oda kodu üretir.
// Karışabilecek karakterler (0/O, 1/I) çıkarılmıştır.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 6) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

// Basit benzersiz playerId üretir.
export function generatePlayerId() {
  return (
    "p_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 8)
  );
}
