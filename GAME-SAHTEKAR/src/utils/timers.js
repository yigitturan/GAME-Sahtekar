// Zaman yardımcıları. Geri sayım her zaman Firebase'e yazılan bitiş timestamp'ine
// göre hesaplanır; client kendi başlangıç saatine göre saymaz.

// Verilen bitiş zamanına kalan saniyeyi döndürür (negatif olmaz).
export function secondsLeft(endsAt, now = Date.now()) {
  if (!endsAt) return 0;
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

// Bitiş zamanı geçmiş mi?
export function isExpired(endsAt, now = Date.now()) {
  if (!endsAt) return false;
  return now >= endsAt;
}

// Saniyeyi mm:ss formatına çevirir.
export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
