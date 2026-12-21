// ============================================================================
// CYBERPROXI — COUCHE DE DONNÉES (js/store.js)
// ============================================================================
// Deux modes transparents avec la même interface :
// 1. MODE FIREBASE RÉEL (si js/firebase-config.js contient tes vraies clés)
//    -> Utilise uniquement Firebase Authentication + Cloud Firestore (plan Spark)
// 2. MODE DÉMONSTRATION LOCAL (par défaut avant configuration)
//    -> Utilise localStorage avec des données réalistes de Bouaké
//
// Mapping fidèle au MLD Merise :
// - utilisateurs       (UTILISATEUR)
// - cybers             (CYBER + services & horaires embarqués pour réduire les lectures)
// - services           (SERVICE)
// - signalements       (SIGNALEMENT)
// - historique_actions (HISTORIQUE_ACTION)
// - photo              (exclu en V1 : pas de Firebase Storage sur le plan Spark)
// ============================================================================

import {
  FIREBASE_CONFIG,
  FIREBASE_SDK_VERSION,
  INTERNAL_MANAGER_EMAIL,
  isFirebaseConfigured
} from "./firebase-config.js";
import {
  CYBERS_SEED,
  DEMO_USERS_SEED,
  HISTORIQUE_SEED,
  SERVICES_SEED,
  SIGNALEMENTS_SEED
} from "./data-seed.js";
import { generateId } from "./utils.js";

const STORAGE_KEY = "cyberproxi_demo_db_v1";

// Références Firebase (initialisées paresseusement si configuré)
let fbReady = false;
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbModules = null;

export const IS_LIVE_FIREBASE = isFirebaseConfigured();

/** Initialise Firebase SDK (uniquement si les vraies clés sont configurées). */
export async function initBackend() {
  if (!IS_LIVE_FIREBASE) {
    ensureDemoDb();
    return { mode: "demo" };
  }
  if (fbReady) return { mode: "firebase", app: fbApp, auth: fbAuth, db: fbDb };

  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);

  fbApp = appMod.initializeApp(FIREBASE_CONFIG);
  fbAuth = authMod.getAuth(fbApp);
  fbDb = fsMod.getFirestore(fbApp);
  fbModules = { appMod, authMod, fsMod };
  fbReady = true;
  return { mode: "firebase", app: fbApp, auth: fbAuth, db: fbDb };
}

export function getFirebaseRefs() {
  return { app: fbApp, auth: fbAuth, db: fbDb, modules: fbModules };
}

// ============================================================================
// BASE LOCALE DE DÉMONSTRATION (localStorage)
// ============================================================================
function ensureDemoDb() {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (existing) {
    try {
      return JSON.parse(existing);
    } catch {
      // Si corrompu, on réinitialise proprement
    }
  }
  const seed = {
    utilisateurs: DEMO_USERS_SEED,
    services: SERVICES_SEED,
    cybers: CYBERS_SEED,
    signalements: SIGNALEMENTS_SEED,
    historique_actions: HISTORIQUE_SEED
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function readDemoDb() {
  return ensureDemoDb();
}

function writeDemoDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDemoDb() {
  localStorage.removeItem(STORAGE_KEY);
  return ensureDemoDb();
}

// ============================================================================
// TABLE : SERVICE (référentiel)
// ============================================================================
export async function listServices() {
  if (!IS_LIVE_FIREBASE) {
    return [...readDemoDb().services];
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDocs(fsMod.collection(fbDb, "services"));
  if (snap.empty) {
    // Fallback propre si la collection `services` n'a pas encore été peuplée
    return [...SERVICES_SEED];
  }
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function getServiceLabel(serviceId, servicesList = SERVICES_SEED) {
  const found = servicesList.find((s) => s.id === serviceId);
  return found ? found.nom : serviceId;
}

/**
 * Peuple la collection `services` dans Firestore (plan Spark, 1 seule passe).
 * Réservé à l'administrateur connecté en mode Firebase réel.
 */
export async function seedServicesToFirestore(adminUser) {
  if (!adminUser || adminUser.role !== "admin") {
    throw new Error("Action réservée à l'administrateur.");
  }
  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    db.services = [...SERVICES_SEED];
    writeDemoDb(db);
    return SERVICES_SEED.length;
  }
  const { fsMod } = fbModules;
  const batch = fsMod.writeBatch(fbDb);
  SERVICES_SEED.forEach((srv) => {
    const ref = fsMod.doc(fbDb, "services", srv.id);
    batch.set(ref, { nom: srv.nom }, { merge: true });
  });
  await batch.commit();
  await logAction(
    adminUser,
    "INITIALISATION_SERVICES",
    "service",
    "batch",
    `${SERVICES_SEED.length} services de référence créés ou mis à jour dans Firestore.`
  );
  return SERVICES_SEED.length;
}

// ============================================================================
// TABLE : UTILISATEUR
// ============================================================================
export async function getUserProfile(uid) {
  if (!uid) return null;
  if (!IS_LIVE_FIREBASE) {
    return readDemoDb().utilisateurs.find((u) => u.uid === uid) || null;
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDoc(fsMod.doc(fbDb, "utilisateurs", uid));
  return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
}

export async function listUsers() {
  if (!IS_LIVE_FIREBASE) {
    return [...readDemoDb().utilisateurs];
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDocs(fsMod.collection(fbDb, "utilisateurs"));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function upsertUserProfile(profile) {
  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const idx = db.utilisateurs.findIndex((u) => u.uid === profile.uid);
    if (idx >= 0) {
      db.utilisateurs[idx] = { ...db.utilisateurs[idx], ...profile };
    } else {
      db.utilisateurs.push(profile);
    }
    writeDemoDb(db);
    return profile;
  }
  const { fsMod } = fbModules;
  await fsMod.setDoc(fsMod.doc(fbDb, "utilisateurs", profile.uid), profile, { merge: true });
  return profile;
}

/** Retrouve ou crée le compte responsable interne pour les fiches créées par l'admin. */
export async function getOrCreateInternalAccount(adminUser) {
  const users = await listUsers();
  const existing = users.find(
    (u) => u.estCompteInterne === true || u.email === INTERNAL_MANAGER_EMAIL
  );
  if (existing) return existing;

  const internalAccount = {
    uid: "usr_interne_001",
    nom: "Responsable interne CyberProxi",
    email: INTERNAL_MANAGER_EMAIL,
    telephone: "",
    role: "proprietaire",
    estCompteInterne: true,
    actif: true,
    creeLe: new Date().toISOString(),
    creePar: adminUser?.uid || null
  };
  await upsertUserProfile(internalAccount);
  return internalAccount;
}

// ============================================================================
// TABLE : CYBER
// ============================================================================
export async function listPublishedCybers() {
  if (!IS_LIVE_FIREBASE) {
    return readDemoDb()
      .cybers.filter((c) => c.statut === "publie")
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  }
  const { fsMod } = fbModules;
  const q = fsMod.query(
    fsMod.collection(fbDb, "cybers"),
    fsMod.where("statut", "==", "publie")
  );
  const snap = await fsMod.getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.nom || "").localeCompare(b.nom || "", "fr"));
}

export async function listOwnerCybers(ownerUid) {
  if (!ownerUid) return [];
  if (!IS_LIVE_FIREBASE) {
    return readDemoDb()
      .cybers.filter((c) => c.proprietaireId === ownerUid)
      .sort((a, b) => (b.modifieLe || "").localeCompare(a.modifieLe || ""));
  }
  const { fsMod } = fbModules;
  const q = fsMod.query(
    fsMod.collection(fbDb, "cybers"),
    fsMod.where("proprietaireId", "==", ownerUid)
  );
  const snap = await fsMod.getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.modifieLe || "").localeCompare(a.modifieLe || ""));
}

export async function listAllCybers() {
  if (!IS_LIVE_FIREBASE) {
    return [...readDemoDb().cybers].sort((a, b) =>
      (b.modifieLe || "").localeCompare(a.modifieLe || "")
    );
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDocs(fsMod.collection(fbDb, "cybers"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.modifieLe || "").localeCompare(a.modifieLe || ""));
}

export async function getCyberById(cyberId) {
  if (!cyberId) return null;
  if (!IS_LIVE_FIREBASE) {
    return readDemoDb().cybers.find((c) => c.id === cyberId) || null;
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDoc(fsMod.doc(fbDb, "cybers", cyberId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Crée ou met à jour une fiche cybercafé avec respect des règles métier V1. */
export async function saveCyber(payload, currentUser, existingId = null) {
  const now = new Date().toISOString();
  const isAdmin = currentUser?.role === "admin";

  // Validation métier commune (identique à firestore.rules)
  if (!payload.nom || payload.nom.trim().length < 2) {
    throw new Error("Le nom du cybercafé est obligatoire (min. 2 caractères).");
  }
  if (!payload.quartier || payload.quartier.trim().length < 2) {
    throw new Error("Le quartier est obligatoire.");
  }
  if (!payload.ville || payload.ville.trim().length < 2) {
    throw new Error("La ville est obligatoire.");
  }
  if (
    payload.latitude === null ||
    payload.longitude === null ||
    Number.isNaN(Number(payload.latitude)) ||
    Number.isNaN(Number(payload.longitude)) ||
    !payload.positionVerifiee
  ) {
    throw new Error("Veuillez placer le marqueur sur la carte et confirmer la position GPS.");
  }
  if (!Array.isArray(payload.services) || payload.services.length === 0) {
    throw new Error("Sélectionnez au moins un service proposé.");
  }

  let proprietId = payload.proprietaireId || currentUser.uid;
  let proprietaireNom = payload.proprietaireNom || currentUser.nom;
  let creeParAdmin = false;

  // Si l'admin crée une nouvelle fiche en mode interne, on la rattache au compte responsable interne
  if (!existingId && isAdmin && payload.rattacherCompteInterne) {
    const internal = await getOrCreateInternalAccount(currentUser);
    proprietId = internal.uid;
    proprietaireNom = internal.nom;
    creeParAdmin = true;
  }

  // Règle validée : validation obligatoire par l'admin avant publication
  const statutFinal = isAdmin
    ? payload.statut || "publie"
    : "en_attente";

  const record = {
    proprietaireId: proprietId,
    proprietaireNom,
    nom: payload.nom.trim(),
    categorie: "cybercafe", // Prévu pour évolution future (autres lieux numériques)
    description: (payload.description || "").trim(),
    ville: payload.ville.trim(),
    quartier: payload.quartier.trim(),
    adresse: (payload.adresse || "").trim(),
    latitude: Number(Number(payload.latitude).toFixed(6)),
    longitude: Number(Number(payload.longitude).toFixed(6)),
    positionVerifiee: true,
    telephone: (payload.telephone || "").trim(),
    whatsapp: (payload.whatsapp || "").trim(),
    emailContact: (payload.emailContact || "").trim(),
    nombrePostes: payload.nombrePostes ? Number(payload.nombrePostes) : null,
    connexion: (payload.connexion || "").trim(),
    tarifHeure: payload.tarifHeure ? Number(payload.tarifHeure) : null,
    statut: statutFinal,
    motifRefus: statutFinal === "refuse" ? (payload.motifRefus || "") : "",
    services: [...new Set(payload.services)],
    horaires: payload.horaires,
    creeParAdmin: existingId ? Boolean(payload.creeParAdmin) : creeParAdmin,
    modifieLe: now
  };

  if (existingId) {
    if (!IS_LIVE_FIREBASE) {
      const db = readDemoDb();
      const idx = db.cybers.findIndex((c) => c.id === existingId);
      if (idx === -1) throw new Error("Fiche introuvable.");
      const prev = db.cybers[idx];
      db.cybers[idx] = {
        ...prev,
        ...record,
        proprietaireId: isAdmin ? record.proprietaireId : prev.proprietaireId,
        proprietaireNom: isAdmin ? record.proprietaireNom : prev.proprietaireNom,
        creeParAdmin: prev.creeParAdmin,
        creeLe: prev.creeLe
      };
      writeDemoDb(db);
      if (isAdmin) {
        await logAction(currentUser, "MODIFICATION_FICHE", "cyber", existingId, `Modification admin de « ${record.nom} ».`);
      }
      return db.cybers[idx];
    }
    const { fsMod } = fbModules;
    const prev = await getCyberById(existingId);
    if (!prev) throw new Error("Fiche introuvable.");
    const updateData = {
      ...record,
      proprietaireId: isAdmin ? record.proprietaireId : prev.proprietaireId,
      proprietaireNom: isAdmin ? record.proprietaireNom : prev.proprietaireNom,
      creeParAdmin: prev.creeParAdmin,
      creeLe: prev.creeLe
    };
    await fsMod.updateDoc(fsMod.doc(fbDb, "cybers", existingId), updateData);
    if (isAdmin) {
      await logAction(currentUser, "MODIFICATION_FICHE", "cyber", existingId, `Modification admin de « ${record.nom} ».`);
    }
    return { id: existingId, ...updateData };
  }

  // Création
  const newDoc = {
    ...record,
    creeLe: now,
    valideLe: statutFinal === "publie" ? now : null,
    validePar: statutFinal === "publie" ? currentUser.uid : null
  };

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const id = generateId("cyber");
    const full = { id, ...newDoc };
    db.cybers.unshift(full);
    writeDemoDb(db);
    if (isAdmin) {
      await logAction(
        currentUser,
        creeParAdmin ? "CREATION_FICHE_INTERNE" : "CREATION_FICHE_ADMIN",
        "cyber",
        id,
        `Création de « ${record.nom} » (${record.quartier}, ${record.ville}).`
      );
    }
    return full;
  }

  const { fsMod } = fbModules;
  const ref = await fsMod.addDoc(fsMod.collection(fbDb, "cybers"), newDoc);
  if (isAdmin) {
    await logAction(
      currentUser,
      creeParAdmin ? "CREATION_FICHE_INTERNE" : "CREATION_FICHE_ADMIN",
      "cyber",
      ref.id,
      `Création de « ${record.nom} » (${record.quartier}, ${record.ville}).`
    );
  }
  return { id: ref.id, ...newDoc };
}

export async function deleteCyber(cyberId, currentUser) {
  const cyber = await getCyberById(cyberId);
  if (!cyber) return;
  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    db.cybers = db.cybers.filter((c) => c.id !== cyberId);
    writeDemoDb(db);
  } else {
    const { fsMod } = fbModules;
    await fsMod.deleteDoc(fsMod.doc(fbDb, "cybers", cyberId));
  }
  if (currentUser?.role === "admin") {
    await logAction(currentUser, "SUPPRESSION_FICHE", "cyber", cyberId, `Suppression de « ${cyber.nom} ».`);
  }
}

/** Changement de statut admin : valider / refuser / suspendre. */
export async function moderateCyber(cyberId, newStatus, adminUser, reason = "") {
  const now = new Date().toISOString();
  const cyber = await getCyberById(cyberId);
  if (!cyber) throw new Error("Fiche introuvable.");

  const patch = {
    statut: newStatus,
    motifRefus: newStatus === "refuse" ? reason.trim() : "",
    modifieLe: now
  };
  if (newStatus === "publie") {
    patch.valideLe = now;
    patch.validePar = adminUser.uid;
  }

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const idx = db.cybers.findIndex((c) => c.id === cyberId);
    if (idx !== -1) {
      db.cybers[idx] = { ...db.cybers[idx], ...patch };
      writeDemoDb(db);
    }
  } else {
    const { fsMod } = fbModules;
    await fsMod.updateDoc(fsMod.doc(fbDb, "cybers", cyberId), patch);
  }

  const actionLabel = {
    publie: "VALIDATION_FICHE",
    refuse: "REFUS_FICHE",
    suspendu: "SUSPENSION_FICHE",
    en_attente: "REMISE_EN_ATTENTE"
  }[newStatus] || "MODERATION_FICHE";

  const detail = reason
    ? `Statut « ${newStatus} » pour « ${cyber.nom} ». Motif : ${reason.trim()}`
    : `Statut « ${newStatus} » appliqué à « ${cyber.nom} ».`;
  await logAction(adminUser, actionLabel, "cyber", cyberId, detail);
}

/** Transfert d'une fiche (ex: créée par l'admin/interne) vers son vrai propriétaire. */
export async function transferCyberOwnership(cyberId, targetUserEmail, adminUser) {
  const emailClean = targetUserEmail.trim().toLowerCase();
  const users = await listUsers();
  const targetUser = users.find((u) => (u.email || "").toLowerCase() === emailClean);
  if (!targetUser) {
    throw new Error("Aucun compte trouvé avec cet e-mail. Le propriétaire doit d'abord créer son compte.");
  }
  const cyber = await getCyberById(cyberId);
  if (!cyber) throw new Error("Fiche introuvable.");

  const now = new Date().toISOString();
  const patch = {
    proprietaireId: targetUser.uid,
    proprietaireNom: targetUser.nom || targetUser.email,
    creeParAdmin: false,
    modifieLe: now
  };

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const idx = db.cybers.findIndex((c) => c.id === cyberId);
    if (idx !== -1) {
      db.cybers[idx] = { ...db.cybers[idx], ...patch };
      writeDemoDb(db);
    }
  } else {
    const { fsMod } = fbModules;
    await fsMod.updateDoc(fsMod.doc(fbDb, "cybers", cyberId), patch);
  }

  await logAction(
    adminUser,
    "TRANSFERT_PROPRIETE",
    "cyber",
    cyberId,
    `Fiche « ${cyber.nom} » transférée à ${targetUser.nom} (${targetUser.email}).`
  );
  return targetUser;
}

// ============================================================================
// TABLE : SIGNALEMENT
// ============================================================================
export async function createSignalement({ cyberId, cyberNom, motif, details }, currentUser) {
  if (!currentUser) {
    throw new Error("Vous devez être connecté pour envoyer un signalement.");
  }
  const newSig = {
    cyberId,
    cyberNom,
    auteurId: currentUser.uid,
    auteurEmail: currentUser.email,
    motif: motif.trim(),
    details: (details || "").trim(),
    statut: "nouveau",
    noteAdmin: "",
    creeLe: new Date().toISOString(),
    traiteLe: null,
    traitePar: null
  };

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const full = { id: generateId("sig"), ...newSig };
    db.signalements.unshift(full);
    writeDemoDb(db);
    return full;
  }
  const { fsMod } = fbModules;
  const ref = await fsMod.addDoc(fsMod.collection(fbDb, "signalements"), newSig);
  return { id: ref.id, ...newSig };
}

export async function listSignalements() {
  if (!IS_LIVE_FIREBASE) {
    return [...readDemoDb().signalements].sort((a, b) =>
      (b.creeLe || "").localeCompare(a.creeLe || "")
    );
  }
  const { fsMod } = fbModules;
  const snap = await fsMod.getDocs(fsMod.collection(fbDb, "signalements"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.creeLe || "").localeCompare(a.creeLe || ""));
}

export async function updateSignalement(sigId, statut, noteAdmin, adminUser) {
  const now = new Date().toISOString();
  const patch = {
    statut,
    noteAdmin: (noteAdmin || "").trim(),
    traiteLe: statut === "traite" || statut === "rejete" ? now : null,
    traitePar: adminUser.uid
  };

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    const idx = db.signalements.findIndex((s) => s.id === sigId);
    if (idx !== -1) {
      db.signalements[idx] = { ...db.signalements[idx], ...patch };
      writeDemoDb(db);
    }
  } else {
    const { fsMod } = fbModules;
    await fsMod.updateDoc(fsMod.doc(fbDb, "signalements", sigId), patch);
  }

  await logAction(
    adminUser,
    "TRAITEMENT_SIGNALEMENT",
    "signalement",
    sigId,
    `Signalement passé au statut « ${statut} ». ${noteAdmin ? "Note : " + noteAdmin : ""}`.trim()
  );
}

// ============================================================================
// TABLE : HISTORIQUE_ACTION (journal d'audit immuable)
// ============================================================================
export async function logAction(adminUser, action, cibleType, cibleId, details) {
  const entry = {
    auteurId: adminUser?.uid || "system",
    auteurNom: adminUser?.nom || adminUser?.email || "Système",
    action,
    cibleType,
    cibleId,
    details,
    creeLe: new Date().toISOString()
  };

  if (!IS_LIVE_FIREBASE) {
    const db = readDemoDb();
    db.historique_actions.unshift({ id: generateId("hist"), ...entry });
    writeDemoDb(db);
    return;
  }

  try {
    const { fsMod } = fbModules;
    await fsMod.addDoc(fsMod.collection(fbDb, "historique_actions"), entry);
  } catch (err) {
    console.warn("Journal d'audit non écrit :", err);
  }
}

export async function listHistorique() {
  if (!IS_LIVE_FIREBASE) {
    return [...readDemoDb().historique_actions].sort((a, b) =>
      (b.creeLe || "").localeCompare(a.creeLe || "")
    );
  }
  const { fsMod } = fbModules;
  const q = fsMod.query(
    fsMod.collection(fbDb, "historique_actions"),
    fsMod.orderBy("creeLe", "desc"),
    fsMod.limit(100)
  );
  const snap = await fsMod.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
