// ============================================================================
// CYBERPROXI — DONNÉES DE RÉFÉRENCE & DÉMONSTRATION (js/data-seed.js)
// ============================================================================
// Contient :
// 1. Le référentiel des services (table Merise : SERVICE)
// 2. La liste des villes de Côte d'Ivoire (pilote : Bouaké) et quartiers
// 3. Les données de démonstration réalistes à Bouaké (utilisées uniquement en
//    mode démo local tant que Firebase n'est pas configuré).
// ============================================================================

// Centre géographique de Bouaké (pour centrer la carte par défaut)
export const BOUAKE_CENTER = { lat: 7.6905, lng: -5.0303 };

// Villes disponibles (lancement pilote à Bouaké, extension CI prévue)
export const VILLES_CI = [
  "Bouaké",
  "Abidjan",
  "Yamoussoukro",
  "Korhogo",
  "San-Pédro",
  "Daloa",
  "Man",
  "Gagnoa",
  "Abengourou",
  "Bondoukou"
];

// Quartiers populaires de Bouaké (suggestions de saisie)
export const QUARTIERS_BOUAKE = [
  "Air France 1",
  "Air France 2",
  "Air France 3",
  "Commerce",
  "Dar-es-Salam",
  "Nimbo",
  "Belleville",
  "Koko",
  "Broukro",
  "Ahougnansou",
  "Ngattakro",
  "Kennedy",
  "Beaufort",
  "Zone Industrielle",
  "Campus / Université",
  "Sokoura",
  "Tia-Kouakoukro"
];

// Jours de la semaine (table Merise : HORAIRE)
export const JOURS_SEMAINE = [
  { key: "lundi", label: "Lundi", jsDay: 1 },
  { key: "mardi", label: "Mardi", jsDay: 2 },
  { key: "mercredi", label: "Mercredi", jsDay: 3 },
  { key: "jeudi", label: "Jeudi", jsDay: 4 },
  { key: "vendredi", label: "Vendredi", jsDay: 5 },
  { key: "samedi", label: "Samedi", jsDay: 6 },
  { key: "dimanche", label: "Dimanche", jsDay: 0 }
];

// Horaire par défaut d'un nouveau cybercafé
export function createDefaultHoraires(mode = "standard") {
  if (mode === "campus") {
    return {
      lundi: { ouvert: true, debut: "07:00", fin: "22:00" },
      mardi: { ouvert: true, debut: "07:00", fin: "22:00" },
      mercredi: { ouvert: true, debut: "07:00", fin: "22:00" },
      jeudi: { ouvert: true, debut: "07:00", fin: "22:00" },
      vendredi: { ouvert: true, debut: "07:00", fin: "22:00" },
      samedi: { ouvert: true, debut: "08:00", fin: "21:00" },
      dimanche: { ouvert: true, debut: "10:00", fin: "20:00" }
    };
  }
  return {
    lundi: { ouvert: true, debut: "08:00", fin: "21:00" },
    mardi: { ouvert: true, debut: "08:00", fin: "21:00" },
    mercredi: { ouvert: true, debut: "08:00", fin: "21:00" },
    jeudi: { ouvert: true, debut: "08:00", fin: "21:00" },
    vendredi: { ouvert: true, debut: "08:00", fin: "21:00" },
    samedi: { ouvert: true, debut: "08:30", fin: "20:00" },
    dimanche: { ouvert: false, debut: "10:00", fin: "18:00" }
  };
}

// Motifs de signalement prédéfinis
export const MOTIFS_SIGNALEMENT = [
  "Cybercafé définitivement fermé",
  "Position GPS inexacte sur la carte",
  "Numéro de téléphone incorrect",
  "Horaires inexacts",
  "Services ou tarifs erronés",
  "Fiche en doublon",
  "Autre problème"
];

// Référentiel des services (table Merise : SERVICE)
export const SERVICES_SEED = [
  { id: "internet_fibre", nom: "Internet Fibre" },
  { id: "wifi", nom: "Wi-Fi" },
  { id: "impression_nb", nom: "Impression N&B" },
  { id: "impression_couleur", nom: "Impression couleur" },
  { id: "photocopie", nom: "Photocopie" },
  { id: "scan", nom: "Scan / Numérisation" },
  { id: "reliure", nom: "Reliure & Plastification" },
  { id: "saisie_cv", nom: "Saisie / CV / Rapports" },
  { id: "bureautique", nom: "Suite Bureautique" },
  { id: "inscriptions_ligne", nom: "Inscriptions en ligne" },
  { id: "formation_info", nom: "Formation informatique" },
  { id: "climatisation", nom: "Salle climatisée" },
  { id: "gaming", nom: "Jeux en réseau" },
  { id: "visio", nom: "Webcam / Visioconférence" },
  { id: "mobile_money", nom: "Point Mobile Money" },
  { id: "pao_graphisme", nom: "Graphisme / PAO" }
];

// Comptes de démonstration (aucun mot de passe réel stocké ici !)
// En mode Firebase réel, tu créeras tes propres comptes avec tes propres mots de passe.
export const DEMO_USERS_SEED = [
  {
    uid: "usr_interne_001",
    nom: "Responsable interne CyberProxi",
    email: "responsable-interne@cyberproxi.ci",
    telephone: "+225 07 00 00 00 00",
    role: "proprietaire",
    estCompteInterne: true,
    actif: true,
    creeLe: "2026-11-01T09:00:00.000Z"
  },
  {
    uid: "usr_owner_001",
    nom: "Kouassi Konan (Démo Proprio)",
    email: "kouassi.demo@cyberproxi.ci",
    telephone: "+225 07 48 12 34 56",
    role: "proprietaire",
    estCompteInterne: false,
    actif: true,
    creeLe: "2026-11-10T10:30:00.000Z"
  },
  {
    uid: "usr_owner_002",
    nom: "Aïcha Traoré (Démo Proprio)",
    email: "aicha.demo@cyberproxi.ci",
    telephone: "+225 05 71 22 90 11",
    role: "proprietaire",
    estCompteInterne: false,
    actif: true,
    creeLe: "2026-11-18T14:15:00.000Z"
  },
  {
    uid: "usr_admin_001",
    nom: "Admin CyberProxi (Démo)",
    email: "admin.demo@cyberproxi.ci",
    telephone: "+225 01 00 00 00 00",
    role: "admin",
    estCompteInterne: false,
    actif: true,
    creeLe: "2026-11-01T08:00:00.000Z"
  }
];

// Fiches cybercafés réalistes à Bouaké (données fictives pour la démo)
export const CYBERS_SEED = [
  {
    id: "cyber_bk_001",
    proprietaireId: "usr_owner_001",
    proprietaireNom: "Kouassi Konan (Démo Proprio)",
    nom: "Cyber Académie HETEC",
    categorie: "cybercafe",
    description: "Espace calme dédié aux étudiants pour les recherches, la saisie de mémoires, les impressions rapides et les inscriptions en ligne. Fibre optique stable et postes récents.",
    ville: "Bouaké",
    quartier: "Air France 1",
    adresse: "Rue des Écoles, à 150 m du carrefour Air France 1",
    latitude: 7.6845,
    longitude: -5.0368,
    positionVerifiee: true,
    telephone: "+225 07 48 12 34 56",
    whatsapp: "+225 07 48 12 34 56",
    emailContact: "contact@cyber-hetec-demo.ci",
    nombrePostes: 18,
    connexion: "Fibre optique",
    tarifHeure: 300,
    statut: "publie",
    motifRefus: "",
    services: ["internet_fibre", "wifi", "impression_nb", "impression_couleur", "photocopie", "scan", "reliure", "saisie_cv", "bureautique", "inscriptions_ligne"],
    horaires: createDefaultHoraires("campus"),
    creeParAdmin: false,
    creeLe: "2026-11-12T09:15:00.000Z",
    modifieLe: "2026-12-01T11:20:00.000Z",
    valideLe: "2026-11-13T08:40:00.000Z",
    validePar: "usr_admin_001"
  },
  {
    id: "cyber_bk_002",
    proprietaireId: "usr_interne_001",
    proprietaireNom: "Responsable interne CyberProxi",
    nom: "Espace Numérique du Commerce",
    categorie: "cybercafe",
    description: "Cybercafé climatisé au cœur du quartier Commerce. Idéal pour les professionnels : impression grand format A3/A4, scan de dossiers et bureautique.",
    ville: "Bouaké",
    quartier: "Commerce",
    adresse: "Avenue Félix Houphouët-Boigny, face à la pharmacie centrale",
    latitude: 7.6938,
    longitude: -5.0312,
    positionVerifiee: true,
    telephone: "+225 05 44 21 80 09",
    whatsapp: "",
    emailContact: "",
    nombrePostes: 14,
    connexion: "Fibre optique",
    tarifHeure: 400,
    statut: "publie",
    motifRefus: "",
    services: ["internet_fibre", "impression_nb", "impression_couleur", "photocopie", "scan", "reliure", "climatisation", "pao_graphisme"],
    horaires: createDefaultHoraires("standard"),
    creeParAdmin: true,
    creeLe: "2026-11-15T10:00:00.000Z",
    modifieLe: "2026-11-15T10:00:00.000Z",
    valideLe: "2026-11-15T10:05:00.000Z",
    validePar: "usr_admin_001"
  },
  {
    id: "cyber_bk_003",
    proprietaireId: "usr_owner_002",
    proprietaireNom: "Aïcha Traoré (Démo Proprio)",
    nom: "NetPro Nimbo",
    categorie: "cybercafe",
    description: "Accueil rapide, accompagnement pour les concours et démarches administratives en ligne (ONI, bourses, bac, BTS). Point Mobile Money sur place.",
    ville: "Bouaké",
    quartier: "Nimbo",
    adresse: "Boulevard principal de Nimbo, près du rond-point",
    latitude: 7.6762,
    longitude: -5.0254,
    positionVerifiee: true,
    telephone: "+225 05 71 22 90 11",
    whatsapp: "+225 05 71 22 90 11",
    emailContact: "",
    nombrePostes: 10,
    connexion: "4G+ Pro / Fibre",
    tarifHeure: 250,
    statut: "publie",
    motifRefus: "",
    services: ["wifi", "impression_nb", "photocopie", "scan", "saisie_cv", "inscriptions_ligne", "mobile_money"],
    horaires: createDefaultHoraires("standard"),
    creeParAdmin: false,
    creeLe: "2026-11-20T16:10:00.000Z",
    modifieLe: "2026-11-21T09:00:00.000Z",
    valideLe: "2026-11-21T10:12:00.000Z",
    validePar: "usr_admin_001"
  },
  {
    id: "cyber_bk_004",
    proprietaireId: "usr_interne_001",
    proprietaireNom: "Responsable interne CyberProxi",
    nom: "Campus Connect Belleville",
    categorie: "cybercafe",
    description: "Ouvert tôt le matin et tard le soir pour les étudiants de l'Université Alassane Ouattara et des grandes écoles. Cabine visioconférence disponible.",
    ville: "Bouaké",
    quartier: "Belleville",
    adresse: "Carrefour Belleville, voie menant au campus",
    latitude: 7.7042,
    longitude: -5.0418,
    positionVerifiee: true,
    telephone: "+225 01 42 55 18 70",
    whatsapp: "+225 01 42 55 18 70",
    emailContact: "",
    nombrePostes: 22,
    connexion: "Fibre optique",
    tarifHeure: 250,
    statut: "publie",
    motifRefus: "",
    services: ["internet_fibre", "wifi", "impression_nb", "impression_couleur", "photocopie", "scan", "reliure", "bureautique", "visio", "climatisation"],
    horaires: createDefaultHoraires("campus"),
    creeParAdmin: true,
    creeLe: "2026-11-22T08:30:00.000Z",
    modifieLe: "2026-11-22T08:30:00.000Z",
    valideLe: "2026-11-22T08:35:00.000Z",
    validePar: "usr_admin_001"
  },
  {
    id: "cyber_bk_005",
    proprietaireId: "usr_interne_001",
    proprietaireNom: "Responsable interne CyberProxi",
    nom: "Koko Digital Service",
    categorie: "cybercafe",
    description: "Services bureautiques, saisie de courriers, impression couleur et formation de base en Word/Excel.",
    ville: "Bouaké",
    quartier: "Koko",
    adresse: "Non loin du grand marché de Koko",
    latitude: 7.6881,
    longitude: -5.0189,
    positionVerifiee: true,
    telephone: "+225 07 63 09 41 28",
    whatsapp: "",
    emailContact: "",
    nombrePostes: 8,
    connexion: "Box 4G",
    tarifHeure: 300,
    statut: "publie",
    motifRefus: "",
    services: ["impression_nb", "impression_couleur", "photocopie", "saisie_cv", "bureautique", "formation_info"],
    horaires: createDefaultHoraires("standard"),
    creeParAdmin: true,
    creeLe: "2026-11-25T13:00:00.000Z",
    modifieLe: "2026-11-25T13:00:00.000Z",
    valideLe: "2026-11-25T13:10:00.000Z",
    validePar: "usr_admin_001"
  },
  {
    id: "cyber_bk_006",
    proprietaireId: "usr_owner_001",
    proprietaireNom: "Kouassi Konan (Démo Proprio)",
    nom: "Cyber Zone Gaming Dar-es-Salam",
    categorie: "cybercafe",
    description: "Postes performants pour jeux en réseau, montage léger et navigation haut débit. Salle ventilée et climatisée.",
    ville: "Bouaké",
    quartier: "Dar-es-Salam",
    adresse: "Rue de la Mosquée, secteur 2",
    latitude: 7.7011,
    longitude: -5.0195,
    positionVerifiee: true,
    telephone: "+225 07 48 12 34 57",
    whatsapp: "+225 07 48 12 34 57",
    emailContact: "",
    nombrePostes: 16,
    connexion: "Fibre optique",
    tarifHeure: 500,
    statut: "en_attente",
    motifRefus: "",
    services: ["internet_fibre", "wifi", "gaming", "climatisation", "pao_graphisme"],
    horaires: createDefaultHoraires("campus"),
    creeParAdmin: false,
    creeLe: "2026-12-18T15:40:00.000Z",
    modifieLe: "2026-12-18T15:40:00.000Z",
    valideLe: null,
    validePar: null
  },
  {
    id: "cyber_bk_007",
    proprietaireId: "usr_owner_002",
    proprietaireNom: "Aïcha Traoré (Démo Proprio)",
    nom: "Broukro Express Web",
    categorie: "cybercafe",
    description: "Petit espace de quartier pour impressions urgentes, photocopies et consultation de courriels.",
    ville: "Bouaké",
    quartier: "Broukro",
    adresse: "Face à l'école primaire publique Broukro 1",
    latitude: 7.6798,
    longitude: -5.0442,
    positionVerifiee: true,
    telephone: "+225 05 71 22 90 12",
    whatsapp: "",
    emailContact: "",
    nombrePostes: 6,
    connexion: "Box 4G",
    tarifHeure: 200,
    statut: "refuse",
    motifRefus: "Merci de préciser les horaires du samedi et de vérifier la position exacte du marqueur sur la rue principale.",
    services: ["impression_nb", "photocopie", "scan"],
    horaires: createDefaultHoraires("standard"),
    creeParAdmin: false,
    creeLe: "2026-12-10T11:20:00.000Z",
    modifieLe: "2026-12-11T09:05:00.000Z",
    valideLe: null,
    validePar: "usr_admin_001"
  }
];

export const SIGNALEMENTS_SEED = [
  {
    id: "sig_001",
    cyberId: "cyber_bk_002",
    cyberNom: "Espace Numérique du Commerce",
    auteurId: "usr_owner_001",
    auteurEmail: "kouassi.demo@cyberproxi.ci",
    motif: "Horaires inexacts",
    details: "Le samedi ils ferment plutôt à 18h30 en ce moment d'après mon passage.",
    statut: "nouveau",
    noteAdmin: "",
    creeLe: "2026-12-19T10:15:00.000Z",
    traiteLe: null,
    traitePar: null
  }
];

export const HISTORIQUE_SEED = [
  {
    id: "hist_001",
    auteurId: "usr_admin_001",
    auteurNom: "Admin CyberProxi (Démo)",
    action: "VALIDATION_FICHE",
    cibleType: "cyber",
    cibleId: "cyber_bk_001",
    details: "Publication validée pour « Cyber Académie HETEC » (Air France 1, Bouaké).",
    creeLe: "2026-11-13T08:40:00.000Z"
  },
  {
    id: "hist_002",
    auteurId: "usr_admin_001",
    auteurNom: "Admin CyberProxi (Démo)",
    action: "CREATION_FICHE_INTERNE",
    cibleType: "cyber",
    cibleId: "cyber_bk_002",
    details: "Fiche créée par l'admin et rattachée au responsable interne : « Espace Numérique du Commerce ».",
    creeLe: "2026-11-15T10:05:00.000Z"
  },
  {
    id: "hist_003",
    auteurId: "usr_admin_001",
    auteurNom: "Admin CyberProxi (Démo)",
    action: "REFUS_FICHE",
    cibleType: "cyber",
    cibleId: "cyber_bk_007",
    details: "Refus de « Broukro Express Web » : vérification position GPS et horaires demandée.",
    creeLe: "2026-12-11T09:05:00.000Z"
  }
];
