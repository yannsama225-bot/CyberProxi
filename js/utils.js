// ============================================================================
// CYBERPROXI — UTILITAIRES (js/utils.js)
// ============================================================================
// Fonctions pures réutilisées dans toute l'application :
// - Échappement HTML (protection XSS !)
// - Logo SVG CyberProxi (écran d'ordinateur + repère GPS)
// - Calcul de distance Haversine (en km)
// - Détection Ouvert / Fermé (fuseau horaire Côte d'Ivoire / UTC+0)
// - Liens d'itinéraire externe gratuits (OpenStreetMap / Google Maps)
// - Notifications toast & boîtes de dialogue modales
// ============================================================================

import { JOURS_SEMAINE } from "./data-seed.js";

/** Échappe les caractères HTML pour éviter toute injection XSS. */
export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Génère un identifiant simple pour le mode démonstration. */
export function generateId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Logo officiel CyberProxi : écran d'ordinateur avec pin GPS à l'intérieur. */
export function getLogoSvg(className = "brand-logo") {
  return `
    <svg class="${className}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
      <rect x="10" y="12" width="44" height="31" rx="5" fill="#EFF6FF" stroke="#1D5FBF" stroke-width="3.2"/>
      <path d="M26 43L24 50H40L38 43" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="20" y1="50" x2="44" y2="50" stroke="#1E293B" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M32 17C27.58 17 24 20.58 24 25C24 30.6 32 38 32 38C32 38 40 30.6 40 25C40 20.58 36.42 17 32 17Z" fill="#1D5FBF"/>
      <circle cx="32" cy="24.8" r="3.2" fill="#FFFFFF"/>
    </svg>
  `;
}

/** Icônes SVG légères (zéro dépendance externe, fonctionnent hors ligne). */
export const ICONS = {
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  locate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/></svg>`,
  route: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
  store: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/><path d="M12 22v-5"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  transfer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>`,
  history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
  monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`
};

/** Calcule la distance entre deux points GPS (formule de Haversine, en km). */
export function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/** Formate une distance lisible ("450 m" ou "1,8 km"). */
export function formatDistance(km) {
  if (km == null || Number.isNaN(km)) return "";
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** Formate un tarif en FCFA. */
export function formatFcfa(amount) {
  if (!amount || Number.isNaN(Number(amount))) return "Tarif non précisé";
  return `${Number(amount).toLocaleString("fr-FR")} FCFA / h`;
}

/** Formate une date ISO en français lisible. */
export function formatDateFr(iso) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Retourne la clé du jour actuel (heure GMT/Abidjan). */
export function getTodayKey() {
  const jsDay = new Date().getUTCDay(); // Côte d'Ivoire = UTC+0 toute l'année
  const found = JOURS_SEMAINE.find((j) => j.jsDay === jsDay);
  return found ? found.key : "lundi";
}

/** Indique si un cybercafé est actuellement ouvert (heure Côte d'Ivoire). */
export function getOpenStatus(horaires) {
  if (!horaires || typeof horaires !== "object") {
    return { isOpen: null, label: "Horaires non renseignés" };
  }
  const now = new Date();
  const todayKey = getTodayKey();
  const h = horaires[todayKey];
  if (!h || !h.ouvert) {
    return { isOpen: false, label: "Fermé aujourd'hui" };
  }
  const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const [dh, dm] = (h.debut || "08:00").split(":").map(Number);
  const [fh, fm] = (h.fin || "20:00").split(":").map(Number);
  const startMin = dh * 60 + dm;
  const endMin = fh * 60 + fm;
  if (nowMin >= startMin && nowMin < endMin) {
    return { isOpen: true, label: `Ouvert · jusqu'à ${h.fin}` };
  }
  if (nowMin < startMin) {
    return { isOpen: false, label: `Fermé · ouvre à ${h.debut}` };
  }
  return { isOpen: false, label: "Fermé maintenant" };
}

/** Construit un lien d'itinéraire externe gratuit (OpenStreetMap par défaut). */
export function getDirectionsUrl(lat, lng, userPos = null, provider = "osm") {
  const destLat = Number(lat).toFixed(6);
  const destLng = Number(lng).toFixed(6);
  if (provider === "google") {
    const base = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;
    return userPos
      ? `${base}&origin=${Number(userPos.lat).toFixed(6)},${Number(userPos.lng).toFixed(6)}`
      : base;
  }
  // OpenStreetMap + OSRM (100% gratuit, sans clé API)
  if (userPos) {
    return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${Number(userPos.lat).toFixed(6)}%2C${Number(userPos.lng).toFixed(6)}%3B${destLat}%2C${destLng}`;
  }
  return `https://www.openstreetmap.org/directions?to=${destLat}%2C${destLng}#map=16/${destLat}/${destLng}`;
}

/** Badge HTML lisible pour un statut de fiche cybercafé. */
export function renderStatusBadge(statut) {
  const map = {
    publie: { cls: "badge-success", label: "Publié" },
    en_attente: { cls: "badge-warning", label: "En attente" },
    refuse: { cls: "badge-danger", label: "Refusé" },
    suspendu: { cls: "badge-neutral", label: "Suspendu" }
  };
  const info = map[statut] || { cls: "badge-neutral", label: statut || "Inconnu" };
  return `<span class="badge ${info.cls}"><span class="badge-dot"></span>${escapeHtml(info.label)}</span>`;
}

/** Badge HTML lisible pour un statut de signalement. */
export function renderReportStatusBadge(statut) {
  const map = {
    nouveau: { cls: "badge-warning", label: "Nouveau" },
    en_cours: { cls: "badge-primary", label: "En cours" },
    traite: { cls: "badge-success", label: "Traité" },
    rejete: { cls: "badge-neutral", label: "Rejeté" }
  };
  const info = map[statut] || { cls: "badge-neutral", label: statut || "Inconnu" };
  return `<span class="badge ${info.cls}">${escapeHtml(info.label)}</span>`;
}

/** Affiche une notification temporaire (toast). */
export function showToast(message, type = "info", duration = 3500) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.2s";
    setTimeout(() => el.remove(), 220);
  }, duration);
}

/** Ouvre une boîte de dialogue modale accessible et retourne une promesse. */
export function openModal({ title, bodyHtml, footerHtml = "", onMount = null }) {
  closeModal();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.id = "app-modal";
  backdrop.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-header">
        <h3 id="modal-title">${escapeHtml(title)}</h3>
        <button type="button" class="btn btn-ghost btn-sm" id="modal-close-btn" aria-label="Fermer">${ICONS.x}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
    </div>
  `;
  document.body.appendChild(backdrop);

  backdrop.querySelector("#modal-close-btn")?.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });
  if (typeof onMount === "function") onMount(backdrop);
  return backdrop;
}

export function closeModal() {
  document.getElementById("app-modal")?.remove();
}

/** Initiales courtes d'un nom (avatar). */
export function getInitials(name = "U") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
