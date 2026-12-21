// ============================================================================
// CYBERPROXI — CONFIGURATION FIREBASE (js/firebase-config.js)
// ============================================================================
// Connecté au projet Firebase : cyberproxi-v1 (plan Spark gratuit)
//
// ⚠️ SÉCURITÉ :
// - Ces valeurs sont les identifiants Web publics de ton application Firebase.
// - Aucun mot de passe ne doit JAMAIS être écrit ici.
// - La sécurité réelle des données repose sur le fichier `firestore.rules`
//   et sur Firebase Authentication (mots de passe chiffrés par Google).
// - Firebase Storage n'est PAS utilisé en V1 (pas de photos sur le plan Spark).
// ============================================================================

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCjr30gTCoZhvIzPBxOdn9Mkv5PXx9jhI4",
  authDomain: "cyberproxi-v1.firebaseapp.com",
  projectId: "cyberproxi-v1",
  storageBucket: "cyberproxi-v1.firebasestorage.app", // Non utilisé en V1 (pas de Storage)
  messagingSenderId: "370273223665",
  appId: "1:370273223665:web:504ec3b2f7c16184ecfa50"
};

// Version du SDK Firebase (modules ES chargés via CDN officiel Google)
export const FIREBASE_SDK_VERSION = "10.14.1";

// Détection automatique : retourne true dès que de vraies clés sont présentes
export function isFirebaseConfigured() {
  return (
    typeof FIREBASE_CONFIG.apiKey === "string" &&
    FIREBASE_CONFIG.apiKey.length > 10 &&
    !FIREBASE_CONFIG.apiKey.startsWith("A_REMPLACER") &&
    !FIREBASE_CONFIG.projectId.startsWith("A_REMPLACER")
  );
}

// Adresse du compte responsable interne (fiches créées par l'admin avant
// l'inscription du vrai propriétaire)
export const INTERNAL_MANAGER_EMAIL = "responsable-interne@cyberproxi.ci";
