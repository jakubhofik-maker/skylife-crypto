// Konfigurace Firebase pro vaši aplikaci.
// Tyto údaje získáte ve své Firebase konzoli (https://console.firebase.google.com/)
// Vytvořte si projekt, zapněte Firestore Database (nebo Realtime Database) a zkopírujte konfiguraci sem.

const firebaseConfig = {
    apiKey: "VASE_API_KEY",
    authDomain: "VAS_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://VAS_PROJECT_ID-default-rtdb.firebaseio.com", // pokud používáte Realtime Database
    projectId: "VAS_PROJECT_ID",
    storageBucket: "VAS_PROJECT_ID.appspot.com",
    messagingSenderId: "VAS_MESSAGING_SENDER_ID",
    appId: "VAS_APP_ID"
};

// Pokud ponecháte hodnoty výchozí (obsahující "VASE_" nebo "VAS_"), 
// aplikace poběží v offline/localStorage režimu pro snadné otestování!
const isFirebaseConfigured = () => {
    return firebaseConfig.apiKey && 
           !firebaseConfig.apiKey.includes("VASE_") && 
           firebaseConfig.apiKey !== "";
};
