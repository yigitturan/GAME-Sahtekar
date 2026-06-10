# 🕵️ SAHTEKAR — Gerçek Zamanlı Çok Oyunculu Kelime Oyunu

Arkadaş grubuyla oynanan sosyal çıkarım / kelime tahmin oyunu. Oyuncular Discord'da
konuşur, **resmi masa** (oda oluşturma, rol dağıtma, ipucu, oylama, tahmin, sonuç) ise
bu web uygulamasında çalışır.

**Stack:** React + Vite • Firebase Realtime Database • Firebase Hosting

---

## 🎮 Oyun Akışı

1. Oyuncu ismini girer → **oda oluşturur** (6 haneli kod) veya **oda koduyla katılır**.
2. Lobide oyuncular **hazır** olur, host ayarları yapar ve oyunu başlatır (min. 3 oyuncu).
3. Gizli kelime seçilir, rastgele **sahtekar(lar)** atanır. Herkes kendi rol kartını görür
   (normal oyuncular kelimeyi görür, sahtekar görmez).
4. Oyuncular **sırayla ipucu** verir (ayarlanan tur sayısı kadar).
5. **Tartışma** süresi (Discord) → süre bitince otomatik oylama.
6. **Oylama**: kart seçip sahtekarı bulmaya çalışırsınız.
7. Yanlış kişi/eşitlik → sahtekar kazanır. Sahtekar yakalanırsa:
   - Tahmin hakkı kapalıysa → normal oyuncular kazanır.
   - Açıksa → sahtekar **kelimeyi tahmin eder**.
8. **Doğrulama**: tahmin doğru kabul edilsin mi diye oylanır (≥3 "doğru" oyu → kabul).
9. **Sonuç** ekranı: kazanan, gizli kelime, sahtekar, oy haritası ve tahmin sonucu.

---

## 📁 Proje Yapısı

```
src/
  main.jsx              # Giriş noktası
  App.jsx               # Oturum + oda aboneliği + faz yönlendirme
  firebase.js           # Firebase init (.env'den config)
  data/words.js         # 7 kategori, her birinde 30+ Türkçe kelime
  utils/
    roomCode.js         # Oda kodu + playerId üretimi
    gameLogic.js        # Saf oyun mantığı (rol, oy, doğrulama hesapları)
    timers.js           # Timestamp tabanlı geri sayım yardımcıları
    firebaseHelpers.js  # Tüm Realtime DB işlemleri (createRoom, joinRoom, ...)
  components/
    PlayerNameForm, Lobby, RoleRevealScreen, ClueScreen,
    DiscussionScreen, VotingScreen, GuessScreen,
    GuessValidationScreen, ResultScreen,
    PlayerList, PlayerCard, RoleCard, WordCard,
    ClueCard, ClueList, Timer, Button, Card, Badge
  styles/global.css     # Koyu tema, kart sistemi, animasyonlar, mobil
```

Yeni kelime kategorisi eklemek için sadece `src/data/words.js` içindeki `wordCategories`
objesine yeni bir anahtar ekleyin — UI otomatik olarak yeni kategoriyi gösterir.

---

## 🚀 Kurulum ve Çalıştırma

```bash
# 1) Bağımlılıkları yükle
npm install

# 2) .env dosyasını oluştur (örnekten kopyala) ve Firebase config'ini doldur
cp .env.example .env

# 3) Geliştirme sunucusu
npm run dev          # http://localhost:5173

# 4) Üretim derlemesi
npm run build        # dist/ klasörünü üretir
npm run preview      # derlemeyi yerelde test et
```

> **Not:** `.env` dosyası bu projede `game-sahtekar` Firebase projesinin değerleriyle
> hazır gelir. Kendi projenizi kullanacaksanız `.env` içindeki `VITE_FIREBASE_*`
> değerlerini güncelleyin.

---

## 🔥 Firebase Kurulumu

1. [Firebase Console](https://console.firebase.google.com) → **Add project**.
2. **Build → Realtime Database → Create Database** (test veya kilitli mod).
3. **Project Settings → Your apps → Web (</>)** ile bir web app ekleyin; config
   değerlerini `.env` dosyasına yazın:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=https://<proje>-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

---

## ☁️ Firebase Hosting'e Deploy

```bash
npm install -g firebase-tools     # Firebase CLI (bir kez)
firebase login
firebase use --add                # game-sahtekar projesini seç (veya .firebaserc'yi düzenle)

npm run build                     # dist/ üret
firebase deploy                   # hosting + database rules deploy
```

`firebase.json` zaten yapılandırılmıştır:
- **hosting.public** → `dist`
- SPA için tüm yollar `index.html`'e yönlendirilir
- **database.rules** → `database.rules.json`

Sadece hosting veya sadece kuralları deploy etmek için:
```bash
firebase deploy --only hosting
firebase deploy --only database
```

---

## 🔐 Realtime Database Security Rules

MVP için `database.rules.json` oda bazlı okuma/yazmaya izin verir (oyun anonim ve
davet kodu tabanlı olduğundan). Üretim için önerilen güçlendirmeler:

```jsonc
{
  "rules": {
    "rooms": {
      "$roomCode": {
        // Oda kodunu bilen okuyabilsin/yazabilsin
        ".read": true,
        ".write": true,

        // Oyuncular yalnızca kendi alanlarını değiştirsin (auth eklenirse):
        // "players": {
        //   "$playerId": {
        //     ".write": "auth != null && auth.uid === $playerId"
        //   }
        // },

        // Host'a özel alanlar (status, settings) için ileride:
        // ".write": "data.child('hostId').val() === auth.uid"
        "status": { ".validate": "newData.isString()" }
      }
    }
  }
}
```

**İleride güçlendirme yolu:** Firebase **Anonymous Auth** ekleyip `playerId` yerine
`auth.uid` kullanmak; böylece her oyuncu yalnızca kendi `players/$uid` düğümünü, host
ise oda düzeyindeki alanları yazabilir. MVP'de basit tutulmuştur.

---

## ⏱️ Zaman Sistemi

Tüm geri sayımlar Firebase'e yazılan **bitiş timestamp'ine** göre hesaplanır
(`discussionEndsAt`, `votingEndsAt`, `guessEndsAt`, `validationEndsAt`). Client kendi
başlangıç saatine göre saymaz, böylece farklı cihazlar senkron kalır. Faz geçişleri
`runTransaction` **guard**'ı ile korunur; aynı geçiş birden fazla client tarafından
tetiklense bile yalnızca bir kez uygulanır.

---

## 🔁 Refresh / Bağlantı Kopması

`playerId` ve oda kodu `localStorage`'da saklanır. Sayfa yenilenince oyuncu aynı kimlikle
geri bağlanır. Online/offline durumu Firebase `onDisconnect` ile basit presence olarak
yönetilir; her 20 sn'de bir heartbeat gönderilir.

---

## 🧩 Genişletme Fikirleri

- Sahte sonuçta "Yeni Tur" ile lobiye dönmeden direkt yeni rol dağıtımı
- Skor/puan takibi (turlar arası)
- Birden fazla sahtekarın ayrı kazanma koşulları
- Anonymous Auth ile sıkı güvenlik kuralları
- Ses/efekt ve daha zengin animasyonlar
