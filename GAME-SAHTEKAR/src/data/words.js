// Kelime havuzu. Yeni kategori eklemek için sadece bu objeye yeni bir anahtar ekleyin.
// Her kategoride en az 30 Türkçe kelime bulunur.

export const wordCategories = {
  Genel: [
    "telefon", "kalem", "tatil", "anahtar", "ayna", "pencere", "saat", "şemsiye",
    "merdiven", "yastık", "battaniye", "gözlük", "cüzdan", "çanta", "defter",
    "bardak", "tabak", "kaşık", "çatal", "bıçak", "havlu", "sabun", "fırça",
    "ampul", "priz", "kablo", "şarj", "kumanda", "klima", "perde", "halı",
    "koltuk", "masa", "sandalye", "dolap",
  ],
  Hayvanlar: [
    "kedi", "köpek", "aslan", "kaplan", "fil", "zürafa", "maymun", "tavşan",
    "kaplumbağa", "yılan", "kartal", "baykuş", "penguen", "yunus", "balina",
    "köpekbalığı", "ahtapot", "yengeç", "kelebek", "arı", "karınca", "örümcek",
    "at", "inek", "koyun", "keçi", "tavuk", "horoz", "ördek", "kaz",
    "domuz", "kurt", "tilki", "ayı", "geyik",
  ],
  Yemek: [
    "pizza", "makarna", "baklava", "kebap", "lahmacun", "pide", "döner",
    "köfte", "çorba", "pilav", "mantı", "börek", "simit", "poğaça", "menemen",
    "dolma", "sarma", "kısır", "humus", "salata", "hamburger", "patates",
    "tavuk", "balık", "kuru fasulye", "nohut", "mercimek", "yoğurt", "peynir",
    "zeytin", "reçel", "bal", "dondurma", "kek", "kurabiye",
  ],
  Şehirler: [
    "İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Adana", "Konya",
    "Gaziantep", "Trabzon", "Samsun", "Eskişehir", "Kayseri", "Mersin",
    "Diyarbakır", "Erzurum", "Van", "Mardin", "Bodrum", "Çeşme", "Marmaris",
    "Paris", "Londra", "Roma", "Berlin", "Madrid", "Amsterdam", "Tokyo",
    "Newyork", "Dubai", "Barselona", "Viyana", "Prag", "Atina", "Lizbon",
    "Moskova",
  ],
  Filmler: [
    "Titanik", "Avatar", "Matrix", "Gladyatör", "Yüzüklerin Efendisi",
    "Esaretin Bedeli", "Başlangıç", "Joker", "Yıldız Savaşları", "Jurassic Park",
    "Forrest Gump", "Karayip Korsanları", "Buz Devri", "Aslan Kral", "Nemo",
    "Şrek", "Toy Story", "Harry Potter", "Babam ve Oğlum", "Eşkıya",
    "Hababam Sınıfı", "Vizontele", "Recep İvedik", "Kurtlar Vadisi", "Cinayet",
    "Karanlık Şövalye", "Demir Adam", "Örümcek Adam", "Süpermen", "Batman",
    "İnterstellar", "Yüzüncü Maymun", "Çağrı", "Pulp Fiction", "Sıkı Dostlar",
  ],
  Meslekler: [
    "doktor", "öğretmen", "mühendis", "avukat", "hemşire", "polis", "itfaiyeci",
    "aşçı", "garson", "berber", "kuaför", "terzi", "marangoz", "elektrikçi",
    "tesisatçı", "şoför", "pilot", "kaptan", "çiftçi", "balıkçı", "madenci",
    "gazeteci", "yazar", "ressam", "müzisyen", "oyuncu", "sporcu", "hakem",
    "eczacı", "veteriner", "mimar", "muhasebeci", "bankacı", "pazarlamacı",
    "programcı",
  ],
  Eşyalar: [
    "buzdolabı", "çamaşır makinesi", "bulaşık makinesi", "fırın", "mikrodalga",
    "ütü", "süpürge", "televizyon", "bilgisayar", "klavye", "fare", "monitör",
    "yazıcı", "hoparlör", "kulaklık", "mikrofon", "kamera", "projeksiyon",
    "saç kurutma makinesi", "tıraş makinesi", "diş fırçası", "tarak",
    "kettle", "tost makinesi", "blender", "mikser", "terazi", "çakı",
    "çekiç", "tornavida", "pense", "matkap", "testere", "merdane", "kürek",
  ],
};

// Tüm kategori isimlerini döndürür (UI'da seçim için).
export const categoryNames = Object.keys(wordCategories);
