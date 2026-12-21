// ============================================================================
// CYBERPROXI — ÉCRANS PUBLICS (js/ui-public.js)
// ============================================================================
// Couvre les 3 écrans publics des maquettes :
// 1. Accueil (#/)
// 2. Résultats : carte + liste (#/resultats)
// 3. Fiche détaillée + signalement (#/fiche/:id)
//
// Décisions V1 respectées :
// - Pas d'avis ni de favoris
// - Pas de photos (pas de Firebase Storage sur le plan Spark)
// - Bouton « Itinéraire » vers une carte externe gratuite (OpenStreetMap)
// - Compte connecté obligatoire pour envoyer un signalement
// ============================================================================

import { MOTIFS_SIGNALEMENT, JOURS_SEMAINE, QUARTIERS_BOUAKE, VILLES_CI } from "./data-seed.js";
import { getCurrentUser } from "./auth.js";
import { renderResultsMap, renderSingleMarkerMap } from "./map.js";
import {
  createSignalement,
  getCyberById,
  getServiceLabel,
  listPublishedCybers,
  listServices
} from "./store.js";
import {
  ICONS,
  closeModal,
  distanceKm,
  escapeHtml,
  formatDistance,
  formatFcfa,
  getDirectionsUrl,
  getOpenStatus,
  getTodayKey,
  openModal,
  renderStatusBadge,
  showToast
} from "./utils.js";

// Position GPS mémorisée durant la session (si l'utilisateur accepte la géolocalisation)
let cachedUserPos = null;

/** Demande la géolocalisation du navigateur (100% gratuit). */
export function requestGeolocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("La géolocalisation n'est pas disponible sur ce navigateur."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        cachedUserPos = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        };
        resolve(cachedUserPos);
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error("Autorisation de localisation refusée. Utilise la recherche par ville ou quartier."));
        } else {
          reject(new Error("Impossible d'obtenir ta position GPS pour le moment."));
        }
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  });
}

function enrichWithDistance(cybers) {
  return cybers.map((c) => ({
    ...c,
    _distanceKm: cachedUserPos
      ? distanceKm(cachedUserPos.lat, cachedUserPos.lng, c.latitude, c.longitude)
      : null
  }));
}

/** Carte réutilisable d'un cybercafé (utilisée sur Accueil et Résultats). */
function renderCyberCardHtml(cyber, servicesList, { showSelect = false, selectedId = null, index = null } = {}) {
  const open = getOpenStatus(cyber.horaires);
  const serviceTags = (cyber.services || [])
    .slice(0, 4)
    .map((id) => `<span class="tag">${escapeHtml(getServiceLabel(id, servicesList))}</span>`)
    .join("");
  const extraCount = (cyber.services || []).length > 4 ? cyber.services.length - 4 : 0;

  return `
    <article class="cyber-card ${selectedId === cyber.id ? "selected" : ""}" data-cyber-card="${escapeHtml(cyber.id)}">
      <div class="cyber-card-top">
        <div>
          <h3 class="cyber-card-title">
            ${index !== null ? `<span style="color:var(--primary);margin-right:4px">${index + 1}.</span>` : ""}
            <a href="#/fiche/${encodeURIComponent(cyber.id)}">${escapeHtml(cyber.nom)}</a>
          </h3>
          <div class="cyber-card-meta mt-1">
            <span class="meta-item">${ICONS.pin} ${escapeHtml(cyber.quartier)}, ${escapeHtml(cyber.ville)}</span>
            ${cyber._distanceKm != null ? `<span class="badge badge-teal">${formatDistance(cyber._distanceKm)}</span>` : ""}
          </div>
        </div>
        <span class="badge ${open.isOpen === true ? "badge-success" : open.isOpen === false ? "badge-danger" : "badge-neutral"}">
          <span class="badge-dot"></span>${open.isOpen === true ? "Ouvert" : open.isOpen === false ? "Fermé" : "Horaires"}
        </span>
      </div>

      <div class="tags-row">
        ${serviceTags}
        ${extraCount > 0 ? `<span class="tag">+${extraCount}</span>` : ""}
      </div>

      <div class="cyber-card-actions">
        <span class="price-pill">${escapeHtml(formatFcfa(cyber.tarifHeure))}</span>
        <div class="flex gap-1 items-center">
          ${showSelect ? `<button type="button" class="btn btn-ghost btn-sm" data-focus-map="${escapeHtml(cyber.id)}">${ICONS.map} Carte</button>` : ""}
          <a href="${escapeHtml(getDirectionsUrl(cyber.latitude, cyber.longitude, cachedUserPos))}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
            ${ICONS.route} Itinéraire
          </a>
          <a href="#/fiche/${encodeURIComponent(cyber.id)}" class="btn btn-dark btn-sm">Fiche</a>
        </div>
      </div>
    </article>
  `;
}

// ============================================================================
// ÉCRAN 1 : ACCUEIL
// ============================================================================
export async function renderHomeView(container) {
  const [cybers, services] = await Promise.all([listPublishedCybers(), listServices()]);
  const enriched = enrichWithDistance(cybers);
  const featured = enriched.slice(0, 6);
  const quartiersSet = new Set(cybers.map((c) => c.quartier).filter(Boolean));
  const villesSet = new Set(cybers.map((c) => c.ville).filter(Boolean));

  const quickQuartiers = QUARTIERS_BOUAKE.slice(0, 6);

  container.innerHTML = `
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="hero-eyebrow">${ICONS.pin} Pilote actif à Bouaké · Extension Côte d'Ivoire</div>
          <h1>Trouvez un cybercafé ouvert près de vous, sans détour.</h1>
          <p class="lead">
            Recherchez par géolocalisation, quartier ou service (impression, fibre, saisie, scan).
            Consultez les horaires fiables et lancez l'itinéraire en un clic.
          </p>

          <form id="home-search-form" class="search-box" role="search">
            <div class="search-box-row">
              <div class="input-icon-wrap">
                ${ICONS.search}
                <input
                  type="search"
                  id="home-query"
                  class="input"
                  placeholder="Nom ou quartier (ex: Air France, Nimbo…)"
                  aria-label="Rechercher par nom ou quartier"
                />
              </div>
              <select id="home-ville" class="select" aria-label="Choisir une ville">
                <option value="">Toutes les villes</option>
                ${VILLES_CI.map((v) => `<option value="${escapeHtml(v)}" ${v === "Bouaké" ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
              </select>
              <button type="submit" class="btn btn-primary btn-lg">Rechercher</button>
            </div>
            <div class="hero-quick-actions">
              <button type="button" id="home-locate-btn" class="btn btn-teal btn-sm">
                ${ICONS.locate} Autour de moi
              </button>
              <span class="text-xs text-muted">Quartiers :</span>
              ${quickQuartiers
                .map((q) => `<button type="button" class="chip-btn" data-quick-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
                .join("")}
            </div>
          </form>
        </div>

        <aside class="hero-stats-card">
          <div class="flex items-center justify-between">
            <h3>Aperçu de la carte</h3>
            <a href="#/resultats" class="text-sm" style="font-weight:600">Ouvrir la carte →</a>
          </div>
          <div class="hero-mini-map" id="home-preview-map"></div>
          <div class="stats-strip">
            <div class="stat-tile">
              <div class="num">${cybers.length}</div>
              <div class="lbl">Fiches vérifiées</div>
            </div>
            <div class="stat-tile">
              <div class="num">${quartiersSet.size}</div>
              <div class="lbl">Quartiers</div>
            </div>
            <div class="stat-tile">
              <div class="num">${villesSet.size}</div>
              <div class="lbl">Ville${villesSet.size > 1 ? "s" : ""}</div>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <div>
            <h2>Cybercafés publiés récemment</h2>
            <p class="text-sm text-secondary mt-1">Toutes les fiches affichées sont vérifiées avant publication.</p>
          </div>
          <a href="#/resultats" class="btn btn-outline btn-sm">Voir tous les résultats (${cybers.length})</a>
        </div>

        ${
          featured.length > 0
            ? `<div class="grid-cards cols-3">
                ${featured.map((c) => renderCyberCardHtml(c, services)).join("")}
               </div>`
            : `<div class="empty-state">
                ${ICONS.monitor}
                <h3>Aucun cybercafé publié pour l'instant</h3>
                <p class="text-sm text-muted">Les fiches apparaîtront ici dès leur validation par l'administrateur.</p>
               </div>`
        }
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header">
          <h2>Comment fonctionne CyberProxi ?</h2>
        </div>
        <div class="steps-grid">
          <div class="step-card">
            <span class="step-num s1">1</span>
            <h3>Localisez un espace</h3>
            <p class="text-sm text-secondary mt-1">Utilisez votre position GPS ou filtrez par ville, quartier et service disponible.</p>
          </div>
          <div class="step-card">
            <span class="step-num s2">2</span>
            <h3>Vérifiez avant de partir</h3>
            <p class="text-sm text-secondary mt-1">Consultez les horaires du jour, les équipements (postes, fibre, imprimante) et les tarifs indicatifs.</p>
          </div>
          <div class="step-card">
            <span class="step-num s3">3</span>
            <h3>Rejoignez l'établissement</h3>
            <p class="text-sm text-secondary mt-1">Cliquez sur « Itinéraire » pour ouvrir gratuitement le trajet dans OpenStreetMap ou Google Maps.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="card card-pad" style="background:var(--bg-soft);border-color:var(--border-strong);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px">
          <div>
            <h2>Vous gérez un cybercafé ?</h2>
            <p class="text-sm text-secondary mt-1">Référencez gratuitement votre établissement pour être trouvé par les étudiants, particuliers et professionnels.</p>
          </div>
          <div class="flex gap-2 flex-wrap">
            <a href="#/proprietaire" class="btn btn-dark">${ICONS.store} Espace propriétaire</a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Mini-carte interactive sur l'accueil
  const miniMapEl = container.querySelector("#home-preview-map");
  renderResultsMap(miniMapEl, enriched, {
    userPos: cachedUserPos,
    onSelectCyber: (id) => {
      window.location.hash = `#/fiche/${encodeURIComponent(id)}`;
    }
  });

  // Recherche
  container.querySelector("#home-search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = container.querySelector("#home-query").value.trim();
    const ville = container.querySelector("#home-ville").value;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (ville) params.set("ville", ville);
    window.location.hash = `#/resultats${params.toString() ? "?" + params.toString() : ""}`;
  });

  // Quartiers rapides
  container.querySelectorAll("[data-quick-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const quartier = btn.getAttribute("data-quick-q");
      const params = new URLSearchParams({ q: quartier, ville: "Bouaké" });
      window.location.hash = `#/resultats?${params.toString()}`;
    });
  });

  // Géolocalisation
  container.querySelector("#home-locate-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await requestGeolocation();
      showToast("Position détectée ! Tri par proximité activé.", "success");
      window.location.hash = "#/resultats?tri=distance";
    } catch (err) {
      showToast(err.message, "warning");
    } finally {
      btn.disabled = false;
    }
  });
}

// ============================================================================
// ÉCRAN 2 : RÉSULTATS (CARTE + LISTE)
// ============================================================================
export async function renderResultsView(container, queryParams) {
  const [allPublished, services] = await Promise.all([listPublishedCybers(), listServices()]);

  const state = {
    q: queryParams.get("q") || "",
    ville: queryParams.get("ville") || "",
    service: queryParams.get("service") || "",
    onlyOpen: queryParams.get("ouvert") === "1",
    mobileTab: "liste",
    selectedId: null
  };

  let mapController = { focusCyber: () => {} };

  container.innerHTML = `
    <div class="page-header">
      <div class="container">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2>Cybercafés disponibles</h2>
            <p class="text-sm text-muted" id="results-count">Chargement…</p>
          </div>
          <div class="view-toggle" role="tablist" aria-label="Mode d'affichage">
            <button type="button" data-tab="liste" class="active">Liste</button>
            <button type="button" data-tab="carte">Carte</button>
          </div>
        </div>

        <form id="results-filter-form" class="filter-bar">
          <div class="filter-bar-inputs">
            <div class="input-icon-wrap">
              ${ICONS.search}
              <input id="res-q" type="search" class="input" placeholder="Nom, quartier, service…" value="${escapeHtml(state.q)}" />
            </div>
            <select id="res-ville" class="select" aria-label="Ville">
              <option value="">Toutes les villes</option>
              ${VILLES_CI.map((v) => `<option value="${escapeHtml(v)}" ${v === state.ville ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
            </select>
            <select id="res-service" class="select" aria-label="Service">
              <option value="">Tous les services</option>
              ${services.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === state.service ? "selected" : ""}>${escapeHtml(s.nom)}</option>`).join("")}
            </select>
            <button type="button" id="res-locate-btn" class="btn btn-teal">
              ${ICONS.locate} ${cachedUserPos ? "GPS actif" : "Près de moi"}
            </button>
          </div>
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" id="res-open-toggle" class="chip-btn ${state.onlyOpen ? "active" : ""}">
                ${ICONS.clock} Ouvert maintenant
              </button>
              <button type="button" id="res-reset-btn" class="btn btn-ghost btn-sm">Réinitialiser</button>
            </div>
            <span class="text-xs text-muted">${cachedUserPos ? "Trié par distance depuis votre position GPS." : "Tri alphabétique (activez le GPS pour trier par proximité)."}</span>
          </div>
        </form>
      </div>
    </div>

    <div class="container">
      <div class="results-layout">
        <div class="results-list-col" id="results-list-col"></div>
        <div class="results-map-col" id="results-map-col">
          <div class="map-frame results-map" id="results-map"></div>
        </div>
      </div>
    </div>
  `;

  const listCol = container.querySelector("#results-list-col");
  const mapCol = container.querySelector("#results-map-col");
  const mapEl = container.querySelector("#results-map");
  const countEl = container.querySelector("#results-count");

  function syncMobileVisibility() {
    const isDesktop = window.innerWidth >= 960;
    if (isDesktop) {
      listCol.classList.remove("hidden");
      mapCol.classList.remove("hidden");
    } else {
      listCol.classList.toggle("hidden", state.mobileTab !== "liste");
      mapCol.classList.toggle("hidden", state.mobileTab !== "carte");
    }
  }

  function applyFiltersAndRender() {
    const needle = state.q.trim().toLowerCase();
    let filtered = enrichWithDistance(allPublished).filter((c) => {
      if (state.ville && c.ville.toLowerCase() !== state.ville.toLowerCase()) return false;
      if (state.service && !(c.services || []).includes(state.service)) return false;
      if (state.onlyOpen && getOpenStatus(c.horaires).isOpen !== true) return false;
      if (needle) {
        const haystack = [
          c.nom,
          c.quartier,
          c.ville,
          c.adresse,
          c.description,
          ...(c.services || []).map((sid) => getServiceLabel(sid, services))
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    if (cachedUserPos) {
      filtered.sort((a, b) => (a._distanceKm ?? 9999) - (b._distanceKm ?? 9999));
    }

    countEl.textContent = `${filtered.length} résultat${filtered.length > 1 ? "s" : ""} trouvé${filtered.length > 1 ? "s" : ""}`;

    if (filtered.length === 0) {
      listCol.innerHTML = `
        <div class="empty-state">
          ${ICONS.search}
          <h3>Aucun cybercafé ne correspond</h3>
          <p class="text-sm text-muted">Essaie un autre quartier, retire le filtre « Ouvert maintenant » ou réinitialise la recherche.</p>
          <button type="button" class="btn btn-outline btn-sm" id="empty-reset-btn">Afficher tous les cybercafés</button>
        </div>
      `;
      listCol.querySelector("#empty-reset-btn")?.addEventListener("click", resetAll);
    } else {
      listCol.innerHTML = filtered
        .map((c, idx) =>
          renderCyberCardHtml(c, services, {
            showSelect: true,
            selectedId: state.selectedId,
            index: idx
          })
        )
        .join("");

      listCol.querySelectorAll("[data-focus-map]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-focus-map");
          state.selectedId = id;
          if (window.innerWidth < 960) {
            state.mobileTab = "carte";
            container.querySelectorAll("[data-tab]").forEach((b) =>
              b.classList.toggle("active", b.getAttribute("data-tab") === "carte")
            );
            syncMobileVisibility();
          }
          mapController.focusCyber(id);
        });
      });
    }

    mapController = renderResultsMap(mapEl, filtered, {
      userPos: cachedUserPos,
      selectedId: state.selectedId,
      onSelectCyber: (id) => {
        state.selectedId = id;
        listCol.querySelectorAll("[data-cyber-card]").forEach((card) => {
          card.classList.toggle("selected", card.getAttribute("data-cyber-card") === id);
        });
        const activeCard = listCol.querySelector(`[data-cyber-card="${id}"]`);
        if (activeCard && window.innerWidth >= 960) {
          activeCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        mapController.focusCyber(id);
      }
    });
  }

  function resetAll() {
    state.q = "";
    state.ville = "";
    state.service = "";
    state.onlyOpen = false;
    state.selectedId = null;
    container.querySelector("#res-q").value = "";
    container.querySelector("#res-ville").value = "";
    container.querySelector("#res-service").value = "";
    container.querySelector("#res-open-toggle").classList.remove("active");
    applyFiltersAndRender();
  }

  // Événements filtres
  container.querySelector("#res-q").addEventListener("input", (e) => {
    state.q = e.target.value;
    applyFiltersAndRender();
  });
  container.querySelector("#res-ville").addEventListener("change", (e) => {
    state.ville = e.target.value;
    applyFiltersAndRender();
  });
  container.querySelector("#res-service").addEventListener("change", (e) => {
    state.service = e.target.value;
    applyFiltersAndRender();
  });
  container.querySelector("#res-open-toggle").addEventListener("click", (e) => {
    state.onlyOpen = !state.onlyOpen;
    e.currentTarget.classList.toggle("active", state.onlyOpen);
    applyFiltersAndRender();
  });
  container.querySelector("#res-reset-btn").addEventListener("click", resetAll);

  container.querySelector("#res-locate-btn").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await requestGeolocation();
      btn.innerHTML = `${ICONS.locate} GPS actif`;
      showToast("Tri par proximité activé.", "success");
      applyFiltersAndRender();
    } catch (err) {
      showToast(err.message, "warning");
    } finally {
      btn.disabled = false;
    }
  });

  // Switch Liste / Carte sur mobile
  container.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mobileTab = btn.getAttribute("data-tab");
      container.querySelectorAll("[data-tab]").forEach((b) =>
        b.classList.toggle("active", b === btn)
      );
      syncMobileVisibility();
      if (state.mobileTab === "carte" && mapEl._leafletMap) {
        setTimeout(() => mapEl._leafletMap.invalidateSize(), 100);
      }
    });
  });

  syncMobileVisibility();
  applyFiltersAndRender();
}

// ============================================================================
// ÉCRAN 3 : FICHE DÉTAILLÉE
// ============================================================================
export async function renderDetailView(container, cyberId) {
  const [cyber, services] = await Promise.all([getCyberById(cyberId), listServices()]);
  const user = getCurrentUser();

  if (!cyber) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.alert}
          <h2>Fiche introuvable</h2>
          <p class="text-sm text-muted">Cet établissement n'existe pas ou a été supprimé.</p>
          <a href="#/resultats" class="btn btn-primary btn-sm">Retour aux résultats</a>
        </div>
      </div>
    `;
    return;
  }

  // Protection d'accès : un visiteur ne voit pas une fiche non publiée
  const canPreviewPrivate =
    user && (user.role === "admin" || user.uid === cyber.proprietaireId);
  if (cyber.statut !== "publie" && !canPreviewPrivate) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.shield}
          <h2>Fiche en cours de vérification</h2>
          <p class="text-sm text-muted">Cette fiche n'est pas encore publiée publiquement.</p>
          <a href="#/resultats" class="btn btn-outline btn-sm">Voir les cybercafés publiés</a>
        </div>
      </div>
    `;
    return;
  }

  const open = getOpenStatus(cyber.horaires);
  const todayKey = getTodayKey();
  const dist = cachedUserPos
    ? distanceKm(cachedUserPos.lat, cachedUserPos.lng, cyber.latitude, cyber.longitude)
    : null;

  const osmUrl = getDirectionsUrl(cyber.latitude, cyber.longitude, cachedUserPos, "osm");
  const googleUrl = getDirectionsUrl(cyber.latitude, cyber.longitude, cachedUserPos, "google");

  container.innerHTML = `
    <div class="page-header">
      <div class="container">
        <nav class="breadcrumb" aria-label="Fil d'Ariane">
          <a href="#/">Accueil</a> <span>/</span>
          <a href="#/resultats?ville=${encodeURIComponent(cyber.ville)}">${escapeHtml(cyber.ville)}</a> <span>/</span>
          <span>${escapeHtml(cyber.nom)}</span>
        </nav>

        <div class="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h1>${escapeHtml(cyber.nom)}</h1>
              ${cyber.statut !== "publie" ? renderStatusBadge(cyber.statut) : ""}
            </div>
            <div class="cyber-card-meta mt-2">
              <span class="meta-item">${ICONS.pin} ${escapeHtml(cyber.quartier)}, ${escapeHtml(cyber.ville)}</span>
              ${dist != null ? `<span class="badge badge-teal">${formatDistance(dist)}</span>` : ""}
              <span class="badge ${open.isOpen === true ? "badge-success" : open.isOpen === false ? "badge-danger" : "badge-neutral"}">
                <span class="badge-dot"></span>${escapeHtml(open.label)}
              </span>
              <span class="badge badge-neutral">Catégorie : Cybercafé</span>
            </div>
          </div>

          <div class="flex gap-2 flex-wrap">
            <a href="${escapeHtml(osmUrl)}" target="_blank" rel="noopener" class="btn btn-primary">
              ${ICONS.route} Itinéraire (OSM)
            </a>
            <a href="${escapeHtml(googleUrl)}" target="_blank" rel="noopener" class="btn btn-outline">
              ${ICONS.external} Google Maps
            </a>
            ${canPreviewPrivate ? `<a href="#/formulaire/${encodeURIComponent(cyber.id)}" class="btn btn-dark">${ICONS.edit} Modifier</a>` : ""}
          </div>
        </div>
      </div>
    </div>

    <div class="container">
      ${
        cyber.statut !== "publie"
          ? `<div class="alert alert-warning mt-3">
              ${ICONS.info}
              <div>
                <strong>Aperçu privé (${escapeHtml(cyber.statut.replace("_", " "))}).</strong>
                Seuls vous et l'administrateur voyez cette fiche pour le moment.
                ${cyber.motifRefus ? `<br/>Motif de refus : ${escapeHtml(cyber.motifRefus)}` : ""}
              </div>
             </div>`
          : ""
      }

      <div class="detail-grid">
        <div class="flex-col gap-3">
          <div class="card card-pad">
            <h3 class="detail-section-title">Présentation</h3>
            <p class="text-secondary">
              ${cyber.description ? escapeHtml(cyber.description) : "Aucune description détaillée n'a encore été ajoutée pour cet établissement."}
            </p>
            ${
              cyber.adresse
                ? `<div class="alert alert-info mt-3" style="padding:10px 12px">
                    ${ICONS.pin}
                    <div><strong>Repère / Adresse :</strong> ${escapeHtml(cyber.adresse)}</div>
                   </div>`
                : ""
            }
          </div>

          <div class="card card-pad">
            <h3 class="detail-section-title">Services disponibles (${(cyber.services || []).length})</h3>
            <div class="services-grid">
              ${(cyber.services || [])
                .map(
                  (sid) => `
                  <div class="service-pill">
                    <span class="dot"></span>
                    <span>${escapeHtml(getServiceLabel(sid, services))}</span>
                  </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="card card-pad">
            <h3 class="detail-section-title">${ICONS.clock} Horaires d'ouverture</h3>
            <table class="hours-table">
              <tbody>
                ${JOURS_SEMAINE.map((j) => {
                  const h = cyber.horaires?.[j.key];
                  const isToday = j.key === todayKey;
                  return `
                    <tr class="${isToday ? "today" : ""}">
                      <td>${escapeHtml(j.label)}${isToday ? " (auj.)" : ""}</td>
                      <td style="text-align:right">
                        ${h?.ouvert ? `${escapeHtml(h.debut)} – ${escapeHtml(h.fin)}` : `<span style="color:var(--danger)">Fermé</span>`}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="flex-col gap-3">
          <div class="card card-pad">
            <h3 class="detail-section-title">${ICONS.map} Localisation GPS vérifiée</h3>
            <div class="map-frame detail-map" id="detail-map"></div>
            <div class="flex items-center justify-between mt-2 text-xs text-muted">
              <span>${Number(cyber.latitude).toFixed(5)}, ${Number(cyber.longitude).toFixed(5)}</span>
              <span class="badge badge-success">${ICONS.check} Position vérifiée</span>
            </div>
          </div>

          <div class="card card-pad">
            <h3 class="detail-section-title">Informations pratiques</h3>
            <div class="info-list">
              <div class="info-row">
                <span class="label">Tarif indicatif</span>
                <span class="value">${escapeHtml(formatFcfa(cyber.tarifHeure))}</span>
              </div>
              <div class="info-row">
                <span class="label">Connexion</span>
                <span class="value">${escapeHtml(cyber.connexion || "Non précisée")}</span>
              </div>
              <div class="info-row">
                <span class="label">Nombre de postes</span>
                <span class="value">${cyber.nombrePostes ? `${escapeHtml(cyber.nombrePostes)} postes` : "Non précisé"}</span>
              </div>
              ${
                cyber.telephone
                  ? `<div class="info-row">
                      <span class="label">Téléphone</span>
                      <span class="value"><a href="tel:${escapeHtml(cyber.telephone.replace(/\s+/g, ""))}">${escapeHtml(cyber.telephone)}</a></span>
                     </div>`
                  : ""
              }
              ${
                cyber.whatsapp
                  ? `<div class="info-row">
                      <span class="label">WhatsApp</span>
                      <span class="value">${escapeHtml(cyber.whatsapp)}</span>
                     </div>`
                  : ""
              }
              ${
                cyber.emailContact
                  ? `<div class="info-row">
                      <span class="label">E-mail</span>
                      <span class="value">${escapeHtml(cyber.emailContact)}</span>
                     </div>`
                  : ""
              }
            </div>
          </div>

          <div class="card card-pad" style="background:var(--bg-soft)">
            <h3 class="detail-section-title">${ICONS.flag} Une information est erronée ?</h3>
            <p class="text-sm text-secondary">
              Cybercafé fermé, mauvaise position GPS ou horaires changés ? Aidez-nous à garder l'annuaire à jour.
            </p>
            <button type="button" id="btn-report-cyber" class="btn btn-danger-outline btn-sm mt-2">
              ${ICONS.flag} Signaler cette fiche
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  renderSingleMarkerMap(
    container.querySelector("#detail-map"),
    cyber.latitude,
    cyber.longitude,
    cyber.nom
  );

  // Signalement (compte connecté requis !)
  container.querySelector("#btn-report-cyber").addEventListener("click", () => {
    const activeUser = getCurrentUser();
    if (!activeUser) {
      openModal({
        title: "Connexion requise",
        bodyHtml: `
          <p class="text-sm text-secondary">
            Pour éviter les faux signalements, un compte CyberProxi est nécessaire pour signaler une erreur sur une fiche.
          </p>
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline btn-sm" id="modal-cancel">Annuler</button>
          <a href="#/connexion" class="btn btn-primary btn-sm" id="modal-go-login">Se connecter / Créer un compte</a>
        `,
        onMount(backdrop) {
          backdrop.querySelector("#modal-cancel").addEventListener("click", closeModal);
          backdrop.querySelector("#modal-go-login").addEventListener("click", closeModal);
        }
      });
      return;
    }

    openModal({
      title: `Signaler : ${cyber.nom}`,
      bodyHtml: `
        <form id="report-form" class="flex-col gap-3">
          <div class="form-group">
            <label class="form-label" for="rep-motif">Motif du signalement <span class="req">*</span></label>
            <select id="rep-motif" class="select" required>
              ${MOTIFS_SIGNALEMENT.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="rep-details">Précisions (recommandé)</label>
            <textarea id="rep-details" class="textarea" placeholder="Expliquez brièvement le problème constaté…"></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline btn-sm" id="rep-cancel">Annuler</button>
        <button type="submit" form="report-form" class="btn btn-primary btn-sm">Envoyer le signalement</button>
      `,
      onMount(backdrop) {
        backdrop.querySelector("#rep-cancel").addEventListener("click", closeModal);
        backdrop.querySelector("#report-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await createSignalement(
              {
                cyberId: cyber.id,
                cyberNom: cyber.nom,
                motif: backdrop.querySelector("#rep-motif").value,
                details: backdrop.querySelector("#rep-details").value
              },
              activeUser
            );
            closeModal();
            showToast("Merci ! Votre signalement a bien été transmis à l'administrateur.", "success");
          } catch (err) {
            showToast(err.message, "error");
          }
        });
      }
    });
  });
}
