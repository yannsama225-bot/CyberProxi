# CyberProxi — Application Web V1

Application web responsive pour localiser des cybercafés proches de soi (pilote à **Bouaké**, extensible à toute la Côte d'Ivoire).

- **Stack 100 % gratuite** : HTML / CSS / JavaScript (ES Modules), **Firebase** (Authentication + Cloud Firestore, plan Spark gratuit — **pas de Storage / pas de photos en V1**), **Leaflet + OpenStreetMap**, hébergement **Vercel**.
- **Aucun mot de passe n'est stocké dans ce dépôt.** Tu crées toi-même tes mots de passe dans Firebase Authentication.

---

## Écrans inclus (les 8 maquettes + outils admin)

1. **Accueil (`#/`)** : recherche par ville / quartier / nom, bouton « Autour de moi » (GPS), aperçu carte, fiches récentes.
2. **Résultats (`#/resultats`)** : vue liste + carte interactive (bascule mobile Liste/Carte), filtres ville / quartier / service / ouvert maintenant, tri par distance, bouton Itinéraire externe gratuit (OpenStreetMap).
3. **Fiche détaillée (`#/fiche/:id`)** : statut ouvert/fermé, carte GPS vérifiée, itinéraire OpenStreetMap & Google Maps, services, horaires du jour surlignés, bouton « Signaler » (compte connecté obligatoire).
4. **Connexion / Inscription (`#/connexion`)** : e-mail / mot de passe Firebase Auth + mot de passe oublié (+ accès démo local avant config Firebase).
5. **Espace propriétaire (`#/proprietaire`)** : tableau de bord multi-établissements (publiés, en attente, refusés avec motif).
6. **Formulaire création / modification (`#/formulaire`)** : nom, quartier, ville, placement manuel du marqueur GPS sur la carte + case de confirmation, services obligatoires, horaires lundi→dimanche, option admin « compte responsable interne ».
7. **Admin — Validations (`#/admin/validations`)** : valider/publier, refuser avec motif obligatoire, suspendre, modifier, supprimer.
8. **Admin — Signalements (`#/admin/signalements`)** : traiter / suivre les signalements utilisateurs avec note admin.
9. **Bonus Admin** : **Transferts internes (`#/admin/transferts`)** (transférer une fiche créée par l'admin au vrai propriétaire à son inscription) et **Historique (`#/admin/historique`)** (journal d'audit immuable).

---

## Structure du projet

```text
CyberProxi/
├── index.html                  # Point d'entrée unique
├── favicon.svg                 # Logo écran + repère GPS
├── vercel.json                 # Config déploiement Vercel + en-têtes sécurité
├── firestore.rules             # Règles de sécurité Firestore (visiteur/proprio/admin)
├── firestore.indexes.json      # Index composites Firestore
├── .gitignore
├── css/
│   ├── styles.css              # Design system sobre (fond blanc, bleu accent modéré)
│   └── components.css          # Styles des 8 écrans
└── js/
    ├── firebase-config.js      # SEUL fichier à remplir avec tes clés Firebase
    ├── data-seed.js            # Services, villes CI, quartiers & données démo Bouaké
    ├── store.js                # Couche données (mode démo localStorage OU Firestore réel)
    ├── auth.js                 # Authentification Firebase Auth (OU session démo)
    ├── map.js                  # Carte Leaflet/OSM + carte SVG locale si hors ligne
    ├── utils.js                # Distance Haversine, horaires, XSS escape, modals, toasts
    ├── ui-public.js            # Écrans 1, 2, 3
    ├── ui-auth.js              # Écran 4
    ├── ui-owner.js             # Écrans 5, 6
    ├── ui-admin.js             # Écrans 7, 8 + transferts + historique
    └── app.js                  # Routeur et layout
```

---

## Tester immédiatement en local (PowerShell — Windows)

L'application fonctionne tout de suite en **Mode Démo local** (avant même de configurer Firebase) :

```powershell
# Depuis le dossier du projet
python -m http.server 8000
```

Puis ouvre `http://localhost:8000` dans ton navigateur.  
*(Ou utilise l'extension **Live Server** dans VS Code : clic droit sur `index.html` → Open with Live Server).*

---

## Connecter ton vrai Firebase (Plan gratuit Spark)

1. Va sur [https://console.firebase.google.com/](https://console.firebase.google.com/) et crée le projet **CyberProxi** (laisse le plan **Spark** gratuit).
2. **Authentication** → *Commencer* → active **Adresse e-mail/Mot de passe**.
3. **Firestore Database** → *Créer une base de données* → mode **production** → choisis une région proche (ex. `eur3` Europe).
4. **Règles de sécurité** : dans Firestore → onglet *Règles*, copie-colle tout le contenu de `firestore.rules` puis clique **Publier**.
5. **Récupérer tes clés Web** : Paramètres du projet → *Tes applications* → icône Web `</>` → copie l'objet `firebaseConfig`.
6. Colle ces valeurs dans **`js/firebase-config.js`** à la place des `"A_REMPLACER_..."`.
   - Dès que tu enregistres ce fichier, l'application bascule automatiquement du **Mode Démo** vers **Firebase réel** !

---

## Créer tes mots de passe et ton compte Admin

1. Lance l'app connectée à Firebase, va sur **`#/connexion`** → onglet **Inscription**, et crée **ton propre compte** avec **ton propre mot de passe** (jamais écrit dans le code !).
2. Dans la console Firebase → **Firestore Database** → collection `utilisateurs` → ouvre le document correspondant à ton `uid`.
3. Change le champ `role` de `"proprietaire"` à **`"admin"`** et enregistre.
   - *Pourquoi ?* Les règles `firestore.rules` interdisent volontairement à un utilisateur de se mettre `admin` lui-même depuis le navigateur.
4. *(Optionnel mais recommandé)* Crée un second compte `responsable-interne@cyberproxi.ci` (ou via le bouton de création de fiche interne) pour rattacher les premières fiches de Bouaké que tu saisiras toi-même avant l'inscription des vrais gérants.

---

## Envoyer sur GitHub et déployer sur Vercel (PowerShell)

```powershell
git add .
git commit -m "Version complete V1 CyberProxi"
git push -u origin main
```

Sur [https://vercel.com/](https://vercel.com/) (plan gratuit Hobby) :
1. **Add New → Project** → importe `yannsama225-bot/CyberProxi`.
2. **Framework Preset** : `Other` (aucune commande de build, dossier racine `.`).
3. Clique **Deploy**.
4. Dans **Firebase Console → Authentication → Settings → Authorized domains**, ajoute le domaine `*.vercel.app` généré par Vercel.

---

## Rappel des règles de sécurité Firestore (`firestore.rules`)

| Collection | Visiteur | Propriétaire connecté | Administrateur |
| :--- | :--- | :--- | :--- |
| `services` | Lecture | Lecture | Lecture + Écriture |
| `cybers` | Lecture des fiches `publie` uniquement | Lecture de ses fiches + création/modif (statut forcé `en_attente`) | Tout accès (validation, refus, transfert) |
| `utilisateurs` | Aucun | Lecture/modif de son profil (rôle verrouillé) | Lecture + gestion |
| `signalements` | Aucun | Création (statut forcé `nouveau`) + lecture des siens | Lecture + traitement |
| `historique_actions` | Aucun | Aucun | Lecture + ajout (immuable) |
