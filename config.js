// Konfigurace Firebase pro vaši aplikaci.
// Tyto údaje získáte ve své Firebase konzoli (https://console.firebase.google.com/)
// Vytvořte si projekt, zapněte Firestore Database (nebo Realtime Database) a zkopírujte konfiguraci sem.

const firebaseConfig = {
  apiKey: "AIzaSyAhWkxKL_a6h6hBeGEOpp58iECeTbEex5E",
  authDomain: "skylife-crypto.firebaseapp.com",
  projectId: "skylife-crypto",
  storageBucket: "skylife-crypto.firebasestorage.app",
  messagingSenderId: "996543103093",
  appId: "1:996543103093:web:f8f6abed6a33dffc9eb83c"
};

// Pokud ponecháte hodnoty výchozí (obsahující "VASE_" nebo "VAS_"), 
// aplikace poběží v offline/localStorage režimu pro snadné otestování!
const isFirebaseConfigured = () => {
    return firebaseConfig.apiKey && 
           !firebaseConfig.apiKey.includes("VASE_") && 
           firebaseConfig.apiKey !== "";
};
