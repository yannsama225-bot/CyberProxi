// ============================================================================
// CYBERPROXI — MOTEUR CARTOGRAPHIQUE (js/map.js)
// ============================================================================
// - En ligne (Vercel / navigateur) : utilise Leaflet + OpenStreetMap (100% gratuit)
// - Hors ligne (ou prévisualisation isolée sans réseau) : bascule automatiquement
//   sur une carte vectorielle SVG interactive de Bouaké avec marqueurs cliquables
//   et placement GPS manuel au clic !
// ============================================================================

import { BOUAKE_CENTER } from "./data-seed.js";
import { escapeHtml, formatDistance } from "./utils.js";

// Repères géographiques réels approximatifs des quartiers de Bouaké (pour la carte SVG de repli)
const BOUAKE_LANDMARKS = [
  { name: "Commerce", lat: 7.6935, lng: -5.0305 },
  { name: "Air France 1", lat: 7.684, lng: -5.036 },
  { name: "Belleville", lat: 7.705, lng: -5.041 },
  { name: "Nimbo", lat: 7.676, lng: -5.025 },
  { name: "Dar-es-Salam", lat: 7.702, lng: -5.019 },
  { name: "Koko", lat: 7.688, lng: -5.018 },
  { name: "Broukro", lat: 7.68, lng: -5.045 },
  { name: "Campus UAO", lat: 7.698, lng: -5.052 }
];

const hasLeaflet = () => typeof window !== "undefined" && typeof window.L !== "undefined";

/** Nettoie proprement une instance Leaflet précédente si elle existe. */
export function destroyMap(container) {
  if (!container) return;
  if (container._leafletMap) {
    container._leafletMap.remove();
    container._leafletMap = null;
  }
  container.innerHTML = "";
}

/**
 * Affiche une carte de résultats avec marqueurs cliquables.
 * Retourne un contrôleur `{ focusCyber(id) }`.
 */
export function renderResultsMap(container, cybers, { userPos = null, selectedId = null, onSelectCyber = null } = {}) {
  if (!container) return { focusCyber: () => {} };
  destroyMap(container);

  if (hasLeaflet()) {
    return renderLeafletResultsMap(container, cybers, { userPos, selectedId, onSelectCyber });
  }
  return renderFallbackResultsMap(container, cybers, { userPos, selectedId, onSelectCyber });
}

function renderLeafletResultsMap(container, cybers, { userPos, selectedId, onSelectCyber }) {
  const L = window.L;
  const center = userPos
    ? [userPos.lat, userPos.lng]
    : cybers.length > 0
      ? [cybers[0].latitude, cybers[0].longitude]
      : [BOUAKE_CENTER.lat, BOUAKE_CENTER.lng];

  const map = L.map(container, { scrollWheelZoom: true }).setView(center, 13);
  container._leafletMap = map;

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);

  const bounds = [];
  const markersById = new Map();

  if (userPos) {
    const userMarker = L.circleMarker([userPos.lat, userPos.lng], {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#0f766e",
      fillOpacity: 1
    }).addTo(map);
    userMarker.bindPopup("<strong>Votre position</strong>");
    bounds.push([userPos.lat, userPos.lng]);
  }

  cybers.forEach((c) => {
    const isSelected = c.id === selectedId;
    const marker = L.circleMarker([c.latitude, c.longitude], {
      radius: isSelected ? 11 : 9,
      color: "#ffffff",
      weight: 3,
      fillColor: isSelected ? "#0f766e" : "#1d5fbf",
      fillOpacity: 0.95
    }).addTo(map);

    const distText = c._distanceKm != null ? ` · ${formatDistance(c._distanceKm)}` : "";
    marker.bindPopup(`
      <div style="min-width:170px;font-family:system-ui,sans-serif">
        <strong style="font-size:13px">${escapeHtml(c.nom)}</strong><br/>
        <span style="color:#475569;font-size:12px">${escapeHtml(c.quartier)}, ${escapeHtml(c.ville)}${distText}</span><br/>
        <a href="#/fiche/${encodeURIComponent(c.id)}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#1d5fbf">Voir la fiche →</a>
      </div>
    `);

    marker.on("click", () => {
      if (typeof onSelectCyber === "function") onSelectCyber(c.id);
    });

    markersById.set(c.id, marker);
    bounds.push([c.latitude, c.longitude]);
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 15);
  }

  setTimeout(() => map.invalidateSize(), 120);

  return {
    focusCyber(id) {
      const m = markersById.get(id);
      if (m) {
        map.panTo(m.getLatLng());
        m.openPopup();
      }
    }
  };
}

/** Calcul de projection simple lat/lng -> coordonnées SVG (viewBox 600x420). */
function makeProjector(points, width = 600, height = 420) {
  let minLat = BOUAKE_CENTER.lat - 0.022;
  let maxLat = BOUAKE_CENTER.lat + 0.022;
  let minLng = BOUAKE_CENTER.lng - 0.028;
  let maxLng = BOUAKE_CENTER.lng + 0.028;

  if (points.length > 0) {
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const padLat = Math.max(0.01, (Math.max(...lats) - Math.min(...lats)) * 0.28);
    const padLng = Math.max(0.012, (Math.max(...lngs) - Math.min(...lngs)) * 0.28);
    minLat = Math.min(...lats) - padLat;
    maxLat = Math.max(...lats) + padLat;
    minLng = Math.min(...lngs) - padLng;
    maxLng = Math.max(...lngs) + padLng;
  }

  const toXY = (lat, lng) => ({
    x: ((lng - minLng) / (maxLng - minLng)) * width,
    y: height - ((lat - minLat) / (maxLat - minLat)) * height
  });

  const toLatLng = (x, y) => ({
    lat: minLat + ((height - y) / height) * (maxLat - minLat),
    lng: minLng + (x / width) * (maxLng - minLng)
  });

  return { toXY, toLatLng, width, height };
}

function renderFallbackResultsMap(container, cybers, { userPos, selectedId, onSelectCyber }) {
  const allPts = [
    ...cybers.map((c) => ({ lat: c.latitude, lng: c.longitude })),
    ...(userPos ? [{ lat: userPos.lat, lng: userPos.lng }] : [])
  ];
  const proj = makeProjector(allPts, 600, 420);

  const landmarkSvg = BOUAKE_LANDMARKS.map((lm) => {
    const { x, y } = proj.toXY(lm.lat, lm.lng);
    if (x < 10 || x > 590 || y < 14 || y > 406) return "";
    return `
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#94a3b8"/>
      <text x="${(x + 6).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" fill="#64748b" font-weight="600" font-family="system-ui,sans-serif">${escapeHtml(lm.name)}</text>
    `;
  }).join("");

  const userSvg = userPos
    ? (() => {
        const { x, y } = proj.toXY(userPos.lat, userPos.lng);
        return `
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#0f766e" fill-opacity="0.18"/>
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="#0f766e" stroke="#ffffff" stroke-width="2.5"/>
          <text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" font-size="10" fill="#0f766e" font-weight="700" font-family="system-ui,sans-serif">Vous</text>
        `;
      })()
    : "";

  const pinsSvg = cybers
    .map((c, idx) => {
      const { x, y } = proj.toXY(c.latitude, c.longitude);
      const isSelected = c.id === selectedId;
      const fill = isSelected ? "#0f766e" : "#1d5fbf";
      const label = c.nom.length > 22 ? `${c.nom.slice(0, 20)}…` : c.nom;
      return `
        <g class="map-pin-btn" data-cyber-id="${escapeHtml(c.id)}" tabindex="0" role="button" aria-label="${escapeHtml(c.nom)}">
          <path d="M${x.toFixed(1)} ${y.toFixed(1)} m -10 -14 a 10 10 0 1 1 20 0 c 0 8 -10 16 -10 16 s -10 -8 -10 -16 z" fill="${fill}" stroke="#ffffff" stroke-width="2" class="pin-circle"/>
          <text x="${x.toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="#ffffff" font-weight="700" font-family="system-ui,sans-serif">${idx + 1}</text>
          ${isSelected ? `<rect x="${(x - 68).toFixed(1)}" y="${(y - 46).toFixed(1)}" width="136" height="20" rx="5" fill="#1e293b"/><text x="${x.toFixed(1)}" y="${(y - 32.5).toFixed(1)}" text-anchor="middle" font-size="10" fill="#ffffff" font-weight="600" font-family="system-ui,sans-serif">${escapeHtml(label)}</text>` : ""}
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="fallback-map">
      <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-label="Carte des cybercafés">
        <defs>
          <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e2e8f0" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="600" height="420" fill="#f1f5f9"/>
        <rect width="600" height="420" fill="url(#mapGrid)"/>
        <!-- Axes routiers stylisés de Bouaké -->
        <path d="M 0 215 Q 200 190 320 205 T 600 175" stroke="#ffffff" stroke-width="9" fill="none"/>
        <path d="M 0 215 Q 200 190 320 205 T 600 175" stroke="#cbd5e1" stroke-width="1.2" fill="none"/>
        <path d="M 275 0 Q 290 160 300 220 T 335 420" stroke="#ffffff" stroke-width="8" fill="none"/>
        <path d="M 275 0 Q 290 160 300 220 T 335 420" stroke="#cbd5e1" stroke-width="1.2" fill="none"/>
        <path d="M 60 390 Q 240 280 315 205 T 540 45" stroke="#ffffff" stroke-width="5.5" fill="none"/>
        ${landmarkSvg}
        ${userSvg}
        ${pinsSvg}
      </svg>
      <div class="fallback-map-badge">
        <span class="fallback-map-pill">Bouaké · Carte locale (OpenStreetMap actif en ligne)</span>
        <span class="fallback-map-pill"><strong>${cybers.length}</strong> repère${cybers.length > 1 ? "s" : ""}</span>
      </div>
    </div>
  `;

  container.querySelectorAll(".map-pin-btn").forEach((el) => {
    const pick = () => {
      const id = el.getAttribute("data-cyber-id");
      if (typeof onSelectCyber === "function") onSelectCyber(id);
    };
    el.addEventListener("click", pick);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  });

  return {
    focusCyber(id) {
      renderFallbackResultsMap(container, cybers, { userPos, selectedId: id, onSelectCyber });
    }
  };
}

/**
 * Carte sélecteur de position GPS pour le formulaire propriétaire/admin.
 * L'utilisateur clique ou glisse le marqueur (zéro géocodage payant !).
 */
export function renderLocationPicker(container, initialLat, initialLng, onPick) {
  if (!container) return { setPosition: () => {} };
  destroyMap(container);

  const startLat = initialLat ?? BOUAKE_CENTER.lat;
  const startLng = initialLng ?? BOUAKE_CENTER.lng;

  if (hasLeaflet()) {
    const L = window.L;
    const map = L.map(container, { scrollWheelZoom: true }).setView([startLat, startLng], 14);
    container._leafletMap = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap"
    }).addTo(map);

    let marker = initialLat != null && initialLng != null
      ? L.marker([startLat, startLng], { draggable: true }).addTo(map)
      : null;

    const place = (lat, lng) => {
      if (marker) {
        marker.setLatLng([lat, lng]);
      } else {
        marker = L.marker([lat, lng], { draggable: true }).addTo(map);
        marker.on("dragend", () => {
          const p = marker.getLatLng();
          onPick(p.lat, p.lng);
        });
      }
      onPick(lat, lng);
    };

    if (marker) {
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onPick(p.lat, p.lng);
      });
    }

    map.on("click", (e) => place(e.latlng.lat, e.latlng.lng));
    setTimeout(() => map.invalidateSize(), 120);

    return {
      setPosition(lat, lng) {
        map.setView([lat, lng], 16);
        place(lat, lng);
      }
    };
  }

  // Fallback interactif SVG (clic pour placer le marqueur)
  let current = initialLat != null && initialLng != null ? { lat: startLat, lng: startLng } : null;
  const proj = makeProjector(
    [
      { lat: BOUAKE_CENTER.lat - 0.02, lng: BOUAKE_CENTER.lng - 0.026 },
      { lat: BOUAKE_CENTER.lat + 0.02, lng: BOUAKE_CENTER.lng + 0.026 },
      ...(current ? [current] : [])
    ],
    600,
    320
  );

  const draw = () => {
    const landmarkSvg = BOUAKE_LANDMARKS.map((lm) => {
      const { x, y } = proj.toXY(lm.lat, lm.lng);
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="#94a3b8"/>
        <text x="${(x + 5).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" fill="#64748b" font-weight="600" font-family="system-ui,sans-serif">${escapeHtml(lm.name)}</text>
      `;
    }).join("");

    const markerSvg = current
      ? (() => {
          const { x, y } = proj.toXY(current.lat, current.lng);
          return `
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="#1d5fbf" fill-opacity="0.16"/>
            <path d="M${x.toFixed(1)} ${y.toFixed(1)} m -10 -14 a 10 10 0 1 1 20 0 c 0 8 -10 16 -10 16 s -10 -8 -10 -16 z" fill="#1d5fbf" stroke="#ffffff" stroke-width="2.2"/>
            <circle cx="${x.toFixed(1)}" cy="${(y - 14).toFixed(1)}" r="3.5" fill="#ffffff"/>
          `;
        })()
      : "";

    container.innerHTML = `
      <div class="fallback-map" style="cursor:crosshair">
        <svg id="picker-svg" viewBox="0 0 600 320" preserveAspectRatio="none">
          <defs>
            <pattern id="pickGrid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#e2e8f0" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="600" height="320" fill="#f1f5f9"/>
          <rect width="600" height="320" fill="url(#pickGrid)"/>
          <path d="M 0 165 Q 210 140 320 155 T 600 130" stroke="#ffffff" stroke-width="8" fill="none"/>
          <path d="M 275 0 Q 290 120 300 170 T 330 320" stroke="#ffffff" stroke-width="7" fill="none"/>
          ${landmarkSvg}
          ${markerSvg}
        </svg>
        <div class="fallback-map-badge">
          <span class="fallback-map-pill">Cliquez sur la carte pour placer votre cybercafé</span>
        </div>
      </div>
    `;

    const svg = container.querySelector("#picker-svg");
    svg.addEventListener("click", (e) => {
      const rect = svg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 600;
      const y = ((e.clientY - rect.top) / rect.height) * 320;
      const coords = proj.toLatLng(x, y);
      current = coords;
      draw();
      onPick(coords.lat, coords.lng);
    });
  };

  draw();
  return {
    setPosition(lat, lng) {
      current = { lat, lng };
      draw();
      onPick(lat, lng);
    }
  };
}

/** Carte miniature en lecture seule pour la fiche détaillée ou le hero. */
export function renderSingleMarkerMap(container, lat, lng, title) {
  if (!container) return;
  renderResultsMap(
    container,
    [{ id: "single", nom: title, quartier: "", ville: "", latitude: lat, longitude: lng }],
    { selectedId: "single" }
  );
}
