// ============================================================================
// CYBERPROXI — AUTHENTIFICATION (js/auth.js)
// ============================================================================
// - En mode Firebase réel : utilise Firebase Authentication (e-mail / mot de passe)
//   + profil stocké dans la collection `utilisateurs`.
//   Aucun mot de passe n'est jamais stocké dans notre code ni dans Firestore !
// - En mode démonstration : permet de tester les 3 profils (visiteur,
//   propriétaire, administrateur) sans aucun mot de passe.
// ============================================================================

import {
  IS_LIVE_FIREBASE,
  getFirebaseRefs,
  getUserProfile,
  listUsers,
  upsertUserProfile
} from "./store.js";
import { generateId } from "./utils.js";

const DEMO_SESSION_KEY = "cyberproxi_demo_user_uid";

let currentUser = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn(currentUser));
}

export function getCurrentUser() {
  return currentUser;
}

export function onAuthChange(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

/** Initialise l'écouteur de session au chargement de l'application. */
export async function initAuth() {
  if (!IS_LIVE_FIREBASE) {
    const savedUid = localStorage.getItem(DEMO_SESSION_KEY);
    if (savedUid) {
      currentUser = await getUserProfile(savedUid);
      if (!currentUser) localStorage.removeItem(DEMO_SESSION_KEY);
    }
    notifyListeners();
    return currentUser;
  }

  const { auth, modules } = getFirebaseRefs();
  const { authMod } = modules;

  return new Promise((resolve) => {
    let firstResolved = false;
    authMod.onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        let profile = await getUserProfile(fbUser.uid);
        if (!profile) {
          // Sécurité : un profil créé automatiquement n'est jamais admin
          profile = {
            uid: fbUser.uid,
            nom: fbUser.displayName || fbUser.email.split("@")[0],
            email: fbUser.email,
            telephone: "",
            role: "proprietaire",
            estCompteInterne: false,
            actif: true,
            creeLe: creationIso(fbUser)
          };
          await upsertUserProfile(profile);
        }
        currentUser = profile;
      } else {
        currentUser = null;
      }
      notifyListeners();
      if (!firstResolved) {
        firstResolved = true;
        resolve(currentUser);
      }
    });
  });
}

/** Traduit les codes d'erreur Firebase Auth en messages clairs en français. */
function mapAuthError(err) {
  const code = err?.code || "";
  const map = {
    "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
    "auth/wrong-password": "Mot de passe incorrect.",
    "auth/user-not-found": "Aucun compte trouvé avec cette adresse e-mail.",
    "auth/email-already-in-use": "Un compte existe déjà avec cette adresse e-mail.",
    "auth/weak-password": "Le mot de passe doit contenir au moins 6 caractères.",
    "auth/invalid-email": "Adresse e-mail invalide.",
    "auth/too-many-requests": "Trop de tentatives. Patiente quelques minutes et réessaie."
  };
  return map[code] || err?.message || "Erreur d'authentification.";
}

/** Connexion e-mail / mot de passe. */
export async function signInWithEmail(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!IS_LIVE_FIREBASE) {
    const users = await listUsers();
    const found = users.find((u) => (u.email || "").toLowerCase() === cleanEmail);
    if (!found) {
      throw new Error("En mode démo, utilise l'un des boutons de profil ci-dessous ou crée un compte.");
    }
    if (found.estCompteInterne) {
      throw new Error("Le compte responsable interne n'est pas accessible en connexion directe.");
    }
    localStorage.setItem(DEMO_SESSION_KEY, found.uid);
    currentUser = found;
    notifyListeners();
    return found;
  }

  try {
    const { auth, modules } = getFirebaseRefs();
    const cred = await modules.authMod.signInWithEmailAndPassword(auth, cleanEmail, password);
    let profile = await getUserProfile(cred.user.uid);
    // Si le compte a été créé directement dans la console Firebase Auth,
    // on crée automatiquement son profil Firestore minimal (rôle 'proprietaire').
    if (!profile) {
      profile = {
        uid: cred.user.uid,
        nom: cred.user.displayName || cleanEmail.split("@")[0],
        email: cred.user.email || cleanEmail,
        telephone: "",
        role: "proprietaire",
        estCompteInterne: false,
        actif: true,
        creeLe: creationIso(cred.user)
      };
      await upsertUserProfile(profile);
    }
    currentUser = profile;
    notifyListeners();
    return profile;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/**
 * Date de création du compte, lue sur le compte Firebase Authentication.
 * On l'utilise partout où on crée le profil Firestore : ainsi, si deux écritures
 * du même profil se croisent (connexion automatique + inscription), elles
 * contiennent exactement la même valeur et les règles de sécurité les acceptent.
 */
function creationIso(fbUser) {
  const t = fbUser && fbUser.metadata && fbUser.metadata.creationTime;
  const d = t ? new Date(t) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

/** Inscription d'un nouveau propriétaire / utilisateur (role = 'proprietaire'). */
export async function registerAccount({ nom, email, telephone, password }) {
  const cleanName = nom.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanTel = (telephone || "").trim();

  if (cleanName.length < 2) throw new Error("Indique ton nom complet (min. 2 caractères).");
  if (!cleanEmail.includes("@")) throw new Error("Adresse e-mail invalide.");

  if (!IS_LIVE_FIREBASE) {
    const users = await listUsers();
    if (users.some((u) => (u.email || "").toLowerCase() === cleanEmail)) {
      throw new Error("Un compte démo existe déjà avec cet e-mail.");
    }
    const profile = {
      uid: generateId("usr"),
      nom: cleanName,
      email: cleanEmail,
      telephone: cleanTel,
      role: "proprietaire",
      estCompteInterne: false,
      actif: true,
      creeLe: new Date().toISOString()
    };
    await upsertUserProfile(profile);
    localStorage.setItem(DEMO_SESSION_KEY, profile.uid);
    currentUser = profile;
    notifyListeners();
    return profile;
  }

  if (!password || password.length < 6) {
    throw new Error("Le mot de passe doit contenir au moins 6 caractères.");
  }

  try {
    const { auth, modules } = getFirebaseRefs();
    const cred = await modules.authMod.createUserWithEmailAndPassword(auth, cleanEmail, password);
    await modules.authMod.updateProfile(cred.user, { displayName: cleanName });
    const profile = {
      uid: cred.user.uid,
      nom: cleanName,
      email: cleanEmail,
      telephone: cleanTel,
      role: "proprietaire",
      estCompteInterne: false,
      actif: true,
      creeLe: creationIso(cred.user)
    };
    await upsertUserProfile(profile);
    currentUser = profile;
    notifyListeners();
    return profile;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/** Envoie un e-mail de réinitialisation de mot de passe (Firebase Auth). */
export async function sendPasswordReset(email) {
  if (!IS_LIVE_FIREBASE) {
    throw new Error("En mode démo local, aucun e-mail n'est envoyé. Connecte Firebase pour activer la réinitialisation.");
  }
  try {
    const { auth, modules } = getFirebaseRefs();
    await modules.authMod.sendPasswordResetEmail(auth, email.trim().toLowerCase());
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/** Connexion rapide en mode démo uniquement (aucun mot de passe). */
export async function signInDemoUser(uid) {
  if (IS_LIVE_FIREBASE) {
    throw new Error("La connexion rapide démo est désactivée en mode Firebase réel.");
  }
  const user = await getUserProfile(uid);
  if (!user) throw new Error("Compte démo introuvable.");
  localStorage.setItem(DEMO_SESSION_KEY, user.uid);
  currentUser = user;
  notifyListeners();
  return user;
}

/** Déconnexion propre. */
export async function signOutUser() {
  if (!IS_LIVE_FIREBASE) {
    localStorage.removeItem(DEMO_SESSION_KEY);
    currentUser = null;
    notifyListeners();
    return;
  }
  const { auth, modules } = getFirebaseRefs();
  await modules.authMod.signOut(auth);
  currentUser = null;
  notifyListeners();
}