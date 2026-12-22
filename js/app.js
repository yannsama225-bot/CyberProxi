// ============================================================================
// CYBERPROXI — POINT D'ENTRÉE & ROUTEUR PRINCIPAL (js/app.js)
// ============================================================================
// Orchestre :
// - L'initialisation du backend (Firebase réel OU Mode Démo local)
// - L'authentification & la mise à jour du header / navigation mobile
// - Le routage par hash (#/, #/resultats, #/fiche/:id, #/connexion,
//   #/proprietaire, #/formulaire, #/formulaire/:id, #/admin/:tab)
// ============================================================================

import { getCurrentUser, initAuth, onAuthChange, signOutUser } from "./auth.js";
import { IS_LIVE_FIREBASE, initBackend, resetDemoDb } from "./store.js";
import { renderAdminView } from "./ui-admin.js";
import { renderAuthView } from "./ui-auth.js";
import { renderCyberFormView, renderOwnerDashboard } from "./ui-owner.js";
import { renderDetailView, renderHomeView, renderResultsView } from "./ui-public.js";
import { ICONS, escapeHtml, getInitials, getLogoSvg, showToast } from "./utils.js";

function parseRoute() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart = ""] = raw.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  return {
    path: pathPart || "/",
    segments,
    query: new URLSearchParams(queryPart)
  };
}

function renderShellHeader(route) {
  const header = document.getElementById("site-header");
  const bottomNav = document.getElementById("bottom-nav");
  const banner = document.getElementById("mode-banner");
  const user = getCurrentUser();

  const isHome = route.segments.length === 0;
  const isResults = route.segments[0] === "resultats" || route.segments[0] === "fiche";
  const isOwner = route.segments[0] === "proprietaire" || route.segments[0] === "formulaire";
  const isAdmin = route.segments[0] === "admin";
  const isAuth = route.segments[0] === "connexion";

  // Bandeau d'information sur le mode actif :
  // - Firebase connecté (mode normal) : on le CACHE, les visiteurs n'ont pas à le voir.
  // - Mode démo local : on l'AFFICHE, pour ne jamais confondre démo et vraies données.
  if (IS_LIVE_FIREBASE) {
    banner.innerHTML = "";
    banner.style.display = "none";
  } else {
    banner.style.display = "";
    banner.className = "mode-banner";
    banner.innerHTML = `
      <span><strong>Mode Démo local</strong> — Configure tes clés dans <code>js/firebase-config.js</code> pour activer Firebase.</span>
      <button type="button" id="reset-demo-btn" class="btn btn-outline btn-sm" style="min-height:24px;padding:0 8px;font-size:0.74rem">Réinitialiser démo</button>
    `;
    banner.querySelector("#reset-demo-btn")?.addEventListener("click", () => {
      resetDemoDb();
      showToast("Données de démonstration réinitialisées.", "info");
      handleRoute();
    });
  }

  header.innerHTML = `
    <div class="container header-inner">
      <a href="#/" class="brand" aria-label="CyberProxi Accueil">
        ${getLogoSvg("brand-logo")}
        <span class="brand-wordmark">Cyber<span>Proxi</span></span>
      </a>

      <nav class="desktop-nav" aria-label="Navigation principale">
        <a href="#/" class="nav-link ${isHome ? "active" : ""}">${ICONS.home} Accueil</a>
        <a href="#/resultats" class="nav-link ${isResults ? "active" : ""}">${ICONS.map} Carte &amp; Liste</a>
        <a href="#/proprietaire" class="nav-link ${isOwner ? "active" : ""}">${ICONS.store} Espace proprio</a>
        ${user?.role === "admin" ? `<a href="#/admin/validations" class="nav-link ${isAdmin ? "active" : ""}">${ICONS.shield} Admin</a>` : ""}
      </nav>

      <div class="header-actions">
        ${
          user
            ? `
              <span class="user-chip desktop-only">
                <span class="user-avatar ${user.role === "admin" ? "admin" : "owner"}">${escapeHtml(getInitials(user.nom))}</span>
                <span>${escapeHtml(user.nom.split(" ")[0])}</span>
              </span>
              <button type="button" id="header-logout-btn" class="btn btn-outline btn-sm" title="Se déconnecter">
                ${ICONS.logout} <span class="desktop-only">Déconnexion</span>
              </button>
            `
            : `<a href="#/connexion" class="btn btn-primary btn-sm ${isAuth ? "active" : ""}">Connexion</a>`
        }
      </div>
    </div>
  `;

  header.querySelector("#header-logout-btn")?.addEventListener("click", async () => {
    await signOutUser();
    showToast("Tu es déconnecté.", "info");
    window.location.hash = "#/";
  });

  // Navigation mobile en bas (4 onglets clairs)
  const fourthHref = user?.role === "admin" ? "#/admin/validations" : user ? "#/proprietaire" : "#/connexion";
  const fourthLabel = user?.role === "admin" ? "Admin" : user ? "Compte" : "Connexion";
  const fourthIcon = user?.role === "admin" ? ICONS.shield : ICONS.user;
  const fourthActive = user?.role === "admin" ? isAdmin : isAuth;

  bottomNav.innerHTML = `
    <a href="#/" class="bottom-nav-item ${isHome ? "active" : ""}">
      ${ICONS.home}<span>Accueil</span>
    </a>
    <a href="#/resultats" class="bottom-nav-item ${isResults ? "active" : ""}">
      ${ICONS.map}<span>Carte</span>
    </a>
    <a href="#/proprietaire" class="bottom-nav-item ${isOwner ? "active" : ""}">
      ${ICONS.store}<span>Proprio</span>
    </a>
    <a href="${fourthHref}" class="bottom-nav-item ${fourthActive ? "active" : ""}">
      ${fourthIcon}<span>${fourthLabel}</span>
    </a>
  `;
}

function renderFooter() {
  const footer = document.getElementById("site-footer");
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="#/" class="brand">
            ${getLogoSvg("brand-logo")}
            <span class="brand-wordmark">Cyber<span>Proxi</span></span>
          </a>
          <p class="mt-2 text-sm text-secondary" style="max-width:40ch">
            Annuaire cartographique des cybercafés de proximité. Pilote lancé à Bouaké, pensé pour s'étendre à toute la Côte d'Ivoire.
          </p>
        </div>
        <div>
          <h3>Navigation</h3>
          <ul class="footer-links">
            <li><a href="#/">Accueil</a></li>
            <li><a href="#/resultats">Trouver un cybercafé</a></li>
            <li><a href="#/proprietaire">Espace propriétaire</a></li>
            <li><a href="#/connexion">Connexion / Inscription</a></li>
          </ul>
        </div>
        <div>
          <h3>À propos (V1)</h3>
          <ul class="footer-links">
            <li>Cartographie : OpenStreetMap &amp; Leaflet</li>
            <li>Hébergement : Vercel (gratuit)</li>
            <li>Base de données : Firebase Spark</li>
            <li>Photos, avis &amp; favoris : hors V1</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} CyberProxi — Projet pilote Bouaké, Côte d'Ivoire</span>
        <span>Développé par Yann (BTS IDA · HETEC Bouaké)</span>
      </div>
    </div>
  `;
}

async function handleRoute() {
  const route = parseRoute();
  const main = document.getElementById("app-main");
  renderShellHeader(route);

  try {
    const [first, second] = route.segments;
    if (!first) {
      await renderHomeView(main);
    } else if (first === "resultats") {
      await renderResultsView(main, route.query);
    } else if (first === "fiche" && second) {
      await renderDetailView(main, decodeURIComponent(second));
    } else if (first === "connexion") {
      renderAuthView(main);
    } else if (first === "proprietaire") {
      await renderOwnerDashboard(main);
    } else if (first === "formulaire") {
      await renderCyberFormView(main, second ? decodeURIComponent(second) : null);
    } else if (first === "admin") {
      await renderAdminView(main, second || "validations");
    } else {
      window.location.hash = "#/";
      return;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  } catch (err) {
    console.error("Erreur de navigation :", err);
    main.innerHTML = `
      <div class="container section">
        <div class="alert alert-danger">
          ${ICONS.alert}
          <div>
            <strong>Une erreur est survenue :</strong> ${escapeHtml(err.message || "Erreur inattendue.")}
            <br/><a href="#/" class="btn btn-outline btn-sm mt-2">Retour à l'accueil</a>
          </div>
        </div>
      </div>
    `;
  }
}

async function bootstrap() {
  renderFooter();
  try {
    await initBackend();
    await initAuth();
  } catch (err) {
    console.error("Erreur initialisation backend :", err);
    showToast("Impossible de contacter Firebase. Vérifie js/firebase-config.js.", "error", 6000);
  }

  onAuthChange(() => {
    renderShellHeader(parseRoute());
  });

  window.addEventListener("hashchange", handleRoute);
  await handleRoute();
}

bootstrap();