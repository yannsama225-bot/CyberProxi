// ============================================================================
// CYBERPROXI — ÉCRANS 5 & 6 : ESPACE PROPRIÉTAIRE & FORMULAIRE (js/ui-owner.js)
// ============================================================================
// - Écran 5 : Tableau de bord propriétaire (#/proprietaire)
//   Un propriétaire peut gérer PLUSIEURS établissements.
// - Écran 6 : Formulaire création / modification (#/formulaire ou #/formulaire/:id)
//   Champs obligatoires pour publier :
//   * nom, quartier, ville
//   * position GPS vérifiée (le propriétaire place le marqueur lui-même sur la carte)
//   * au moins un service
//   Note V1 : pas de photos (Firebase Spark sans Storage).
// ============================================================================

import {
  JOURS_SEMAINE,
  QUARTIERS_BOUAKE,
  VILLES_CI,
  createDefaultHoraires
} from "./data-seed.js";
import { getCurrentUser } from "./auth.js";
import { renderLocationPicker } from "./map.js";
import {
  deleteCyber,
  getCyberById,
  listOwnerCybers,
  listServices,
  saveCyber
} from "./store.js";
import { requestGeolocation } from "./ui-public.js";
import {
  ICONS,
  closeModal,
  escapeHtml,
  formatDateFr,
  openModal,
  renderStatusBadge,
  showToast
} from "./utils.js";

// ============================================================================
// ÉCRAN 5 : ESPACE PROPRIÉTAIRE
// ============================================================================
export async function renderOwnerDashboard(container) {
  const user = getCurrentUser();
  if (!user) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.store}
          <h2>Espace propriétaire</h2>
          <p class="text-sm text-muted">Connecte-toi ou crée un compte gratuit pour soumettre et gérer tes cybercafés.</p>
          <a href="#/connexion" class="btn btn-primary">Se connecter / S'inscrire</a>
        </div>
      </div>
    `;
    return;
  }

  const cybers = await listOwnerCybers(user.uid);
  const countPublie = cybers.filter((c) => c.statut === "publie").length;
  const countAttente = cybers.filter((c) => c.statut === "en_attente").length;
  const countRefuse = cybers.filter((c) => c.statut === "refuse").length;

  container.innerHTML = `
    <div class="page-header">
      <div class="container">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2>Espace propriétaire</h2>
            <p class="text-sm text-muted">Bienvenue ${escapeHtml(user.nom)} · ${escapeHtml(user.email)}</p>
          </div>
          <a href="#/formulaire" class="btn btn-primary">${ICONS.plus} Ajouter un cybercafé</a>
        </div>
      </div>
    </div>

    <div class="container">
      <div class="dashboard-stats">
        <div class="kpi-card">
          <div class="kpi-num">${cybers.length}</div>
          <div class="kpi-label">Total établissements</div>
        </div>
        <div class="kpi-card kpi-green">
          <div class="kpi-num">${countPublie}</div>
          <div class="kpi-label">Publiés</div>
        </div>
        <div class="kpi-card kpi-amber">
          <div class="kpi-num">${countAttente}</div>
          <div class="kpi-label">En attente</div>
        </div>
        <div class="kpi-card kpi-red">
          <div class="kpi-num">${countRefuse}</div>
          <div class="kpi-label">À corriger (refusés)</div>
        </div>
      </div>

      ${
        user.role === "admin"
          ? `<div class="alert alert-teal mb-3">
              ${ICONS.shield}
              <div>Tu es connecté en tant qu'<strong>administrateur</strong>. Pour valider, modérer ou transférer des fiches internes, ouvre <a href="#/admin/validations" style="font-weight:700">l'espace Administration</a>.</div>
             </div>`
          : ""
      }

      ${
        cybers.length === 0
          ? `<div class="empty-state">
              ${ICONS.store}
              <h3>Aucun établissement enregistré</h3>
              <p class="text-sm text-muted">Ajoute ton premier cybercafé : une fois validé par l'administrateur, il apparaîtra sur la carte publique.</p>
              <a href="#/formulaire" class="btn btn-primary">${ICONS.plus} Créer ma première fiche</a>
             </div>`
          : `<div class="flex-col gap-3">
              ${cybers
                .map(
                  (c) => `
                  <article class="card card-pad">
                    <div class="flex items-start justify-between flex-wrap gap-2">
                      <div>
                        <div class="flex items-center gap-2 flex-wrap">
                          <h3>${escapeHtml(c.nom)}</h3>
                          ${renderStatusBadge(c.statut)}
                        </div>
                        <p class="text-sm text-secondary mt-1">
                          ${escapeHtml(c.quartier)}, ${escapeHtml(c.ville)} · ${(c.services || []).length} service(s)
                        </p>
                        <p class="text-xs text-muted mt-1">Dernière mise à jour : ${escapeHtml(formatDateFr(c.modifieLe || c.creeLe))}</p>
                      </div>
                      <div class="flex gap-2 flex-wrap">
                        <a href="#/fiche/${encodeURIComponent(c.id)}" class="btn btn-outline btn-sm">Aperçu</a>
                        <a href="#/formulaire/${encodeURIComponent(c.id)}" class="btn btn-dark btn-sm">${ICONS.edit} Modifier</a>
                        <button type="button" class="btn btn-danger-outline btn-sm" data-delete-cyber="${escapeHtml(c.id)}" data-cyber-name="${escapeHtml(c.nom)}">
                          ${ICONS.trash} Supprimer
                        </button>
                      </div>
                    </div>

                    ${
                      c.statut === "en_attente"
                        ? `<div class="alert alert-warning mt-2" style="padding:9px 12px">
                            ${ICONS.clock}
                            <div>En attente de validation par l'administrateur avant publication publique.</div>
                           </div>`
                        : ""
                    }
                    ${
                      c.statut === "refuse" && c.motifRefus
                        ? `<div class="alert alert-danger mt-2" style="padding:9px 12px">
                            ${ICONS.alert}
                            <div><strong>Motif du refus :</strong> ${escapeHtml(c.motifRefus)} — Clique sur « Modifier » pour corriger et soumettre à nouveau.</div>
                           </div>`
                        : ""
                    }
                  </article>
                `
                )
                .join("")}
             </div>`
      }
    </div>
  `;

  container.querySelectorAll("[data-delete-cyber]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-delete-cyber");
      const name = btn.getAttribute("data-cyber-name");
      openModal({
        title: "Supprimer cette fiche ?",
        bodyHtml: `<p class="text-sm text-secondary">Es-tu sûr de vouloir supprimer définitivement <strong>${escapeHtml(name)}</strong> ? Cette action est irréversible.</p>`,
        footerHtml: `
          <button type="button" class="btn btn-outline btn-sm" id="del-cancel">Annuler</button>
          <button type="button" class="btn btn-danger-outline btn-sm" id="del-confirm">Supprimer définitivement</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector("#del-cancel").addEventListener("click", closeModal);
          backdrop.querySelector("#del-confirm").addEventListener("click", async () => {
            try {
              await deleteCyber(id, user);
              closeModal();
              showToast("Fiche supprimée.", "info");
              renderOwnerDashboard(container);
            } catch (err) {
              showToast(err.message, "error");
            }
          });
        }
      });
    });
  });
}

// ============================================================================
// ÉCRAN 6 : FORMULAIRE CRÉATION / MODIFICATION D'UN CYBERCAFÉ
// ============================================================================
export async function renderCyberFormView(container, cyberId = null) {
  const user = getCurrentUser();
  if (!user) {
    window.location.hash = "#/connexion";
    return;
  }

  const [services, existing] = await Promise.all([
    listServices(),
    cyberId ? getCyberById(cyberId) : Promise.resolve(null)
  ]);

  if (cyberId && !existing) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.alert}
          <h2>Fiche introuvable</h2>
          <a href="#/proprietaire" class="btn btn-outline btn-sm">Retour</a>
        </div>
      </div>
    `;
    return;
  }

  // Vérification de droit d'édition côté UI (doublée par firestore.rules côté serveur !)
  if (existing && user.role !== "admin" && existing.proprietaireId !== user.uid) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.shield}
          <h2>Accès refusé</h2>
          <p class="text-sm text-muted">Tu ne peux modifier que les fiches qui t'appartiennent.</p>
          <a href="#/proprietaire" class="btn btn-outline btn-sm">Retour à mon espace</a>
        </div>
      </div>
    `;
    return;
  }

  const isAdmin = user.role === "admin";
  const initialLat = existing?.latitude ?? null;
  const initialLng = existing?.longitude ?? null;
  const horaires = existing?.horaires || createDefaultHoraires("standard");
  const selectedServices = new Set(existing?.services || []);

  let pickedLat = initialLat;
  let pickedLng = initialLng;

  container.innerHTML = `
    <div class="page-header">
      <div class="container">
        <nav class="breadcrumb">
          <a href="${isAdmin ? "#/admin/validations" : "#/proprietaire"}">${isAdmin ? "Administration" : "Espace propriétaire"}</a>
          <span>/</span>
          <span>${existing ? "Modifier une fiche" : "Ajouter un cybercafé"}</span>
        </nav>
        <h2>${existing ? `Modifier : ${escapeHtml(existing.nom)}` : "Soumettre un cybercafé"}</h2>
        <p class="text-sm text-muted mt-1">
          ${isAdmin
            ? "En tant qu'administrateur, tu peux publier directement ou rattacher la fiche au compte responsable interne en attendant l'inscription du propriétaire."
            : "Toute création ou modification est vérifiée par l'administrateur avant publication publique."}
        </p>
      </div>
    </div>

    <div class="container" style="padding-top:20px;padding-bottom:36px;max-width:860px">
      <div class="alert alert-info mb-3">
        ${ICONS.info}
        <div>
          <strong>Champs obligatoires pour publier :</strong> nom, quartier, ville, position GPS placée &amp; confirmée sur la carte, et au moins un service.
          <br/><span class="text-xs">V1 sans photos (plan gratuit Firebase Spark sans Storage).</span>
        </div>
      </div>

      <form id="cyber-form" class="flex-col gap-3">
        <div id="form-global-error" class="alert alert-danger hidden"></div>

        <!-- 1. Informations générales -->
        <section class="card card-pad flex-col gap-3">
          <h3>1. Informations générales</h3>

          <div class="form-row cols-2">
            <div class="form-group">
              <label class="form-label" for="cf-nom">Nom du cybercafé <span class="req">*</span></label>
              <input id="cf-nom" type="text" class="input" required maxlength="120" value="${escapeHtml(existing?.nom || "")}" placeholder="Ex: Cyber Étoile Air France" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-categorie">Catégorie</label>
              <select id="cf-categorie" class="select" disabled>
                <option value="cybercafe" selected>Cybercafé (lancement V1)</option>
              </select>
              <span class="form-hint">D'autres catégories pourront être ajoutées dans une future version.</span>
            </div>
          </div>

          <div class="form-row cols-2">
            <div class="form-group">
              <label class="form-label" for="cf-ville">Ville <span class="req">*</span></label>
              <select id="cf-ville" class="select" required>
                ${VILLES_CI.map((v) => `<option value="${escapeHtml(v)}" ${(existing?.ville || "Bouaké") === v ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-quartier">Quartier <span class="req">*</span></label>
              <input id="cf-quartier" type="text" class="input" required list="quartiers-datalist" maxlength="80" value="${escapeHtml(existing?.quartier || "")}" placeholder="Ex: Air France 1" />
              <datalist id="quartiers-datalist">
                ${QUARTIERS_BOUAKE.map((q) => `<option value="${escapeHtml(q)}"></option>`).join("")}
              </datalist>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cf-adresse">Repère / Adresse précise</label>
            <input id="cf-adresse" type="text" class="input" value="${escapeHtml(existing?.adresse || "")}" placeholder="Ex: En face de la pharmacie, à 100 m du carrefour…" />
          </div>

          <div class="form-group">
            <label class="form-label" for="cf-description">Description</label>
            <textarea id="cf-description" class="textarea" placeholder="Ambiance, spécialités (saisie mémoire, impression A3, concours en ligne…)">${escapeHtml(existing?.description || "")}</textarea>
          </div>
        </section>

        <!-- 2. Localisation GPS manuelle sur la carte -->
        <section class="card card-pad flex-col gap-3">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3>2. Position GPS sur la carte <span style="color:var(--danger)">*</span></h3>
              <p class="text-xs text-muted mt-1">Aucun géocodage payant : clique directement sur l'emplacement exact (ou glisse le marqueur).</p>
            </div>
            <button type="button" id="cf-use-gps" class="btn btn-teal btn-sm">${ICONS.locate} Utiliser ma position</button>
          </div>

          <div class="map-frame picker-map" id="picker-map"></div>

          <div class="form-row cols-2">
            <div class="form-group">
              <label class="form-label" for="cf-lat">Latitude</label>
              <input id="cf-lat" type="number" step="0.000001" class="input" value="${initialLat != null ? initialLat : ""}" placeholder="7.690500" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-lng">Longitude</label>
              <input id="cf-lng" type="number" step="0.000001" class="input" value="${initialLng != null ? initialLng : ""}" placeholder="-5.030300" />
            </div>
          </div>

          <label class="service-check" style="background:var(--success-soft);border-color:var(--success-border)">
            <input type="checkbox" id="cf-gps-confirmed" ${existing?.positionVerifiee ? "checked" : ""} />
            <span>Je confirme que le marqueur est placé exactement sur mon cybercafé.</span>
          </label>
        </section>

        <!-- 3. Services proposés -->
        <section class="card card-pad flex-col gap-3">
          <div>
            <h3>3. Services proposés <span style="color:var(--danger)">*</span></h3>
            <p class="text-xs text-muted mt-1">Sélectionne au moins un service.</p>
          </div>
          <div class="service-checkboxes">
            ${services
              .map(
                (s) => `
                <label class="service-check">
                  <input type="checkbox" name="cf-services" value="${escapeHtml(s.id)}" ${selectedServices.has(s.id) ? "checked" : ""} />
                  <span>${escapeHtml(s.nom)}</span>
                </label>`
              )
              .join("")}
          </div>
        </section>

        <!-- 4. Contacts & équipements -->
        <section class="card card-pad flex-col gap-3">
          <h3>4. Contacts & équipements</h3>
          <div class="form-row cols-3">
            <div class="form-group">
              <label class="form-label" for="cf-tel">Téléphone</label>
              <input id="cf-tel" type="tel" class="input" value="${escapeHtml(existing?.telephone || "")}" placeholder="+225 07…" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-whatsapp">WhatsApp</label>
              <input id="cf-whatsapp" type="tel" class="input" value="${escapeHtml(existing?.whatsapp || "")}" placeholder="+225 07…" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-email">E-mail de contact</label>
              <input id="cf-email" type="email" class="input" value="${escapeHtml(existing?.emailContact || "")}" placeholder="contact@…" />
            </div>
          </div>
          <div class="form-row cols-3">
            <div class="form-group">
              <label class="form-label" for="cf-tarif">Tarif indicatif (FCFA / h)</label>
              <input id="cf-tarif" type="number" min="0" step="50" class="input" value="${escapeHtml(existing?.tarifHeure || "")}" placeholder="300" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-postes">Nombre de postes</label>
              <input id="cf-postes" type="number" min="1" class="input" value="${escapeHtml(existing?.nombrePostes || "")}" placeholder="12" />
            </div>
            <div class="form-group">
              <label class="form-label" for="cf-connexion">Type de connexion</label>
              <select id="cf-connexion" class="select">
                <option value="">Non précisé</option>
                ${["Fibre optique", "4G+ Pro / Fibre", "Box 4G", "ADSL", "Starlink / Satellite"].map((opt) => `<option value="${escapeHtml(opt)}" ${existing?.connexion === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`).join("")}
              </select>
            </div>
          </div>
        </section>

        <!-- 5. Horaires -->
        <section class="card card-pad flex-col gap-2">
          <h3>5. Horaires d'ouverture</h3>
          <p class="text-xs text-muted mb-2">Décoche un jour si l'établissement est fermé.</p>
          <div>
            ${JOURS_SEMAINE.map((j) => {
              const h = horaires[j.key] || { ouvert: false, debut: "08:00", fin: "20:00" };
              return `
                <div class="hours-editor-row" data-day="${escapeHtml(j.key)}">
                  <strong>${escapeHtml(j.label)}</strong>
                  <label class="flex items-center gap-1 text-sm" style="cursor:pointer">
                    <input type="checkbox" class="day-open" ${h.ouvert ? "checked" : ""} />
                    Ouvert
                  </label>
                  <div class="hours-times">
                    <input type="time" class="day-debut" value="${escapeHtml(h.debut || "08:00")}" ${h.ouvert ? "" : "disabled"} />
                    <span>–</span>
                    <input type="time" class="day-fin" value="${escapeHtml(h.fin || "20:00")}" ${h.ouvert ? "" : "disabled"} />
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>

        ${
          isAdmin && !existing
            ? `
              <section class="card card-pad" style="background:var(--teal-soft);border-color:var(--teal-border)">
                <h3>Options administrateur</h3>
                <label class="service-check mt-2" style="background:#fff">
                  <input type="checkbox" id="cf-internal-owner" checked />
                  <span>Rattacher au <strong>compte responsable interne</strong> (pour transfert ultérieur au vrai propriétaire lors de son inscription).</span>
                </label>
                <div class="form-group mt-2">
                  <label class="form-label" for="cf-admin-status">Statut initial</label>
                  <select id="cf-admin-status" class="select" style="max-width:260px">
                    <option value="publie" selected>Publier immédiatement</option>
                    <option value="en_attente">Laisser en attente</option>
                  </select>
                </div>
              </section>
            `
            : ""
        }

        <div class="flex items-center justify-end gap-2 flex-wrap">
          <a href="${isAdmin ? "#/admin/validations" : "#/proprietaire"}" class="btn btn-outline btn-lg">Annuler</a>
          <button type="submit" id="cf-submit-btn" class="btn btn-primary btn-lg">
            ${existing ? "Enregistrer les modifications" : isAdmin ? "Créer la fiche" : "Soumettre pour validation"}
          </button>
        </div>
      </form>
    </div>
  `;

  const latInput = container.querySelector("#cf-lat");
  const lngInput = container.querySelector("#cf-lng");
  const errBox = container.querySelector("#form-global-error");

  const picker = renderLocationPicker(
    container.querySelector("#picker-map"),
    initialLat,
    initialLng,
    (lat, lng) => {
      pickedLat = lat;
      pickedLng = lng;
      latInput.value = Number(lat).toFixed(6);
      lngInput.value = Number(lng).toFixed(6);
    }
  );

  // Mise à jour manuelle des coordonnées
  const syncFromInputs = () => {
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      pickedLat = lat;
      pickedLng = lng;
      picker.setPosition(lat, lng);
    }
  };
  latInput.addEventListener("change", syncFromInputs);
  lngInput.addEventListener("change", syncFromInputs);

  // Bouton "Utiliser ma position"
  container.querySelector("#cf-use-gps").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const pos = await requestGeolocation();
      picker.setPosition(pos.lat, pos.lng);
      showToast("Position GPS placée ! Vérifie le marqueur et coche la confirmation.", "success");
    } catch (err) {
      showToast(err.message, "warning");
    } finally {
      btn.disabled = false;
    }
  });

  // Activation/désactivation des heures par jour
  container.querySelectorAll(".hours-editor-row").forEach((row) => {
    const cb = row.querySelector(".day-open");
    const inputs = row.querySelectorAll('input[type="time"]');
    cb.addEventListener("change", () => {
      inputs.forEach((inp) => (inp.disabled = !cb.checked));
    });
  });

  // Soumission
  container.querySelector("#cyber-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.classList.add("hidden");

    const checkedServices = Array.from(
      container.querySelectorAll('input[name="cf-services"]:checked')
    ).map((el) => el.value);

    const collectedHoraires = {};
    container.querySelectorAll(".hours-editor-row").forEach((row) => {
      const key = row.getAttribute("data-day");
      collectedHoraires[key] = {
        ouvert: row.querySelector(".day-open").checked,
        debut: row.querySelector(".day-debut").value || "08:00",
        fin: row.querySelector(".day-fin").value || "20:00"
      };
    });

    const payload = {
      nom: container.querySelector("#cf-nom").value,
      ville: container.querySelector("#cf-ville").value,
      quartier: container.querySelector("#cf-quartier").value,
      adresse: container.querySelector("#cf-adresse").value,
      description: container.querySelector("#cf-description").value,
      latitude: pickedLat ?? (latInput.value ? parseFloat(latInput.value) : null),
      longitude: pickedLng ?? (lngInput.value ? parseFloat(lngInput.value) : null),
      positionVerifiee: container.querySelector("#cf-gps-confirmed").checked,
      services: checkedServices,
      telephone: container.querySelector("#cf-tel").value,
      whatsapp: container.querySelector("#cf-whatsapp").value,
      emailContact: container.querySelector("#cf-email").value,
      tarifHeure: container.querySelector("#cf-tarif").value,
      nombrePostes: container.querySelector("#cf-postes").value,
      connexion: container.querySelector("#cf-connexion").value,
      horaires: collectedHoraires,
      proprietaireId: existing?.proprietaireId,
      proprietaireNom: existing?.proprietaireNom,
      creeParAdmin: existing?.creeParAdmin,
      rattacherCompteInterne: Boolean(container.querySelector("#cf-internal-owner")?.checked),
      statut: isAdmin
        ? existing?.statut || container.querySelector("#cf-admin-status")?.value || "publie"
        : "en_attente"
    };

    const submitBtn = container.querySelector("#cf-submit-btn");
    submitBtn.disabled = true;
    try {
      await saveCyber(payload, user, existing?.id || null);
      showToast(
        existing
          ? isAdmin
            ? "Fiche mise à jour."
            : "Modifications enregistrées et renvoyées en validation."
          : isAdmin
            ? "Fiche créée avec succès."
            : "Fiche soumise ! Elle sera visible après validation admin.",
        "success"
      );
      window.location.hash = isAdmin ? "#/admin/validations" : "#/proprietaire";
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove("hidden");
      errBox.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      submitBtn.disabled = false;
    }
  });
}
