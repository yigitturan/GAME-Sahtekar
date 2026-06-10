// Firebase başlatma. Tüm config bilgileri .env dosyasından (VITE_ önekli) alınır.
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Config eksikse erken ve net uyarı ver.
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL
);

if (!isFirebaseConfigured) {
  // eslint-disable-next-line no-console
  console.warn(
    "[Sahtekar] Firebase yapılandırması eksik. .env dosyasını .env.example'a göre doldurun."
  );
}

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
