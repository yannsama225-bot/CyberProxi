// ============================================================================
// CYBERPROXI — ÉCRANS 7 & 8 : ADMINISTRATION (js/ui-admin.js)
// ============================================================================
// 4 onglets propres :
// - Validations (#/admin/validations) — Écran 7 maquettes
// - Signalements (#/admin/signalements) — Écran 8 maquettes
// - Transferts (#/admin/transferts) — transfert des fiches internes au vrai proprio
// - Historique (#/admin/historique) — journal d'audit (HISTORIQUE_ACTION)
// ============================================================================

import { getCurrentUser } from "./auth.js";
import {
  deleteCyber,
  IS_LIVE_FIREBASE,
  listAllCybers,
  listHistorique,
  listSignalements,
  listUsers,
  moderateCyber,
  seedServicesToFirestore,
  transferCyberOwnership,
  updateSignalement
} from "./store.js";
import {
  ICONS,
  closeModal,
  escapeHtml,
  formatDateFr,
  openModal,
  renderReportStatusBadge,
  renderStatusBadge,
  showToast
} from "./utils.js";

function renderAdminGuard(container) {
  const user = getCurrentUser();
  if (!user || user.role !== "admin") {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          ${ICONS.shield}
          <h2>Espace réservé à l'administrateur</h2>
          <p class="text-sm text-muted">Connecte-toi avec un compte administrateur pour accéder à la modération et aux validations.</p>
          <a href="#/connexion" class="btn btn-primary btn-sm">Se connecter</a>
        </div>
      </div>
    `;
    return null;
  }
  return user;
}

function renderAdminHeader(activeTab, counts = {}) {
  const tabs = [
    { key: "validations", label: "Validations", icon: ICONS.check, count: counts.pending || 0 },
    { key: "signalements", label: "Signalements", icon: ICONS.flag, count: counts.openReports || 0 },
    { key: "transferts", label: "Transferts internes", icon: ICONS.transfer, count: counts.internal || 0 },
    { key: "historique", label: "Historique", icon: ICONS.history, count: 0 },
    { key: "outils", label: "Connexion Firebase", icon: ICONS.shield, count: 0 }
  ];

  return `
    <div class="page-header">
      <div class="container">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2>Administration CyberProxi</h2>
            <p class="text-sm text-muted">Validation des fiches, modération des signalements et journal d'audit.</p>
          </div>
          <a href="#/formulaire" class="btn btn-teal">${ICONS.plus} Créer une fiche interne</a>
        </div>

        <nav class="admin-tabs" aria-label="Sections administration">
          ${tabs
            .map(
              (t) => `
              <a href="#/admin/${t.key}" class="admin-tab ${activeTab === t.key ? "active" : ""}">
                ${t.icon}
                <span>${t.label}</span>
                ${t.count > 0 ? `<span class="badge ${activeTab === t.key ? "badge-neutral" : "badge-warning"}" style="padding:1px 7px;font-size:0.72rem">${t.count}</span>` : ""}
              </a>`
            )
            .join("")}
        </nav>
      </div>
    </div>
  `;
}

async function getAdminCounts() {
  const [cybers, reports, users] = await Promise.all([
    listAllCybers(),
    listSignalements(),
    listUsers()
  ]);
  const internalUids = new Set(users.filter((u) => u.estCompteInterne).map((u) => u.uid));
  return {
    pending: cybers.filter((c) => c.statut === "en_attente").length,
    openReports: reports.filter((r) => r.statut === "nouveau" || r.statut === "en_cours").length,
    internal: cybers.filter((c) => internalUids.has(c.proprietaireId)).length,
    cybers,
    reports,
    users,
    internalUids
  };
}

// ============================================================================
// POINT D'ENTRÉE ADMIN
// ============================================================================
export async function renderAdminView(container, tab = "validations") {
  const admin = renderAdminGuard(container);
  if (!admin) return;

  const data = await getAdminCounts();

  if (tab === "signalements") {
    renderSignalementsTab(container, admin, data);
  } else if (tab === "transferts") {
    renderTransfertsTab(container, admin, data);
  } else if (tab === "historique") {
    await renderHistoriqueTab(container, data);
  } else if (tab === "outils") {
    renderOutilsTab(container, admin, data);
  } else {
    renderValidationsTab(container, admin, data);
  }
}

// ============================================================================
// ÉCRAN 7 : VALIDATIONS DES FICHES
// ============================================================================
function renderValidationsTab(container, admin, data) {
  let filterStatus = data.pending > 0 ? "en_attente" : "tous";

  const draw = () => {
    const filtered = data.cybers.filter((c) =>
      filterStatus === "tous" ? true : c.statut === filterStatus
    );

    const statusCounts = {
      en_attente: data.cybers.filter((c) => c.statut === "en_attente").length,
      publie: data.cybers.filter((c) => c.statut === "publie").length,
      refuse: data.cybers.filter((c) => c.statut === "refuse").length,
      suspendu: data.cybers.filter((c) => c.statut === "suspendu").length,
      tous: data.cybers.length
    };

    container.innerHTML = `
      ${renderAdminHeader("validations", data)}
      <div class="container" style="padding-bottom:32px">
        <div class="flex gap-2 flex-wrap mb-3">
          ${[
            ["en_attente", `En attente (${statusCounts.en_attente})`],
            ["publie", `Publiées (${statusCounts.publie})`],
            ["refuse", `Refusées (${statusCounts.refuse})`],
            ["suspendu", `Suspendues (${statusCounts.suspendu})`],
            ["tous", `Toutes (${statusCounts.tous})`]
          ]
            .map(
              ([val, lbl]) => `
              <button type="button" class="chip-btn ${filterStatus === val ? "active" : ""}" data-status-filter="${val}">
                ${lbl}
              </button>`
            )
            .join("")}
        </div>

        ${
          filtered.length === 0
            ? `<div class="empty-state">
                ${ICONS.check}
                <h3>Aucune fiche dans cette catégorie</h3>
                <p class="text-sm text-muted">Tout est à jour !</p>
               </div>`
            : `<div class="flex-col gap-3">
                ${filtered
                  .map((c) => {
                    const isInternal = data.internalUids.has(c.proprietaireId);
                    return `
                      <article class="admin-item-card">
                        <div class="flex items-start justify-between flex-wrap gap-2">
                          <div>
                            <div class="flex items-center gap-2 flex-wrap">
                              <h3>${escapeHtml(c.nom)}</h3>
                              ${renderStatusBadge(c.statut)}
                              ${isInternal ? `<span class="badge badge-teal">Compte interne</span>` : ""}
                            </div>
                            <p class="text-sm text-secondary mt-1">
                              ${escapeHtml(c.quartier)}, ${escapeHtml(c.ville)} · GPS : ${Number(c.latitude).toFixed(4)}, ${Number(c.longitude).toFixed(4)}
                            </p>
                            <p class="text-xs text-muted mt-1">
                              Responsable : ${escapeHtml(c.proprietaireNom || c.proprietaireId)} · ${(c.services || []).length} service(s) · Modifié : ${escapeHtml(formatDateFr(c.modifieLe || c.creeLe))}
                            </p>
                          </div>
                          <div class="flex gap-2">
                            <a href="#/fiche/${encodeURIComponent(c.id)}" class="btn btn-outline btn-sm">Voir fiche</a>
                            <a href="#/formulaire/${encodeURIComponent(c.id)}" class="btn btn-ghost btn-sm">${ICONS.edit} Modifier</a>
                          </div>
                        </div>

                        ${
                          c.motifRefus
                            ? `<div class="alert alert-danger" style="padding:8px 12px">${ICONS.alert}<div><strong>Motif actuel :</strong> ${escapeHtml(c.motifRefus)}</div></div>`
                            : ""
                        }

                        <div class="admin-item-actions">
                          ${
                            c.statut !== "publie"
                              ? `<button type="button" class="btn btn-success btn-sm" data-mod-action="publie" data-id="${escapeHtml(c.id)}">${ICONS.check} Valider &amp; publier</button>`
                              : ""
                          }
                          ${
                            c.statut !== "refuse"
                              ? `<button type="button" class="btn btn-danger-outline btn-sm" data-mod-refuse="${escapeHtml(c.id)}" data-name="${escapeHtml(c.nom)}">${ICONS.x} Refuser</button>`
                              : ""
                          }
                          ${
                            c.statut === "publie"
                              ? `<button type="button" class="btn btn-outline btn-sm" data-mod-action="suspendu" data-id="${escapeHtml(c.id)}">Suspendre</button>`
                              : ""
                          }
                          <button type="button" class="btn btn-ghost btn-sm" data-admin-del="${escapeHtml(c.id)}" data-name="${escapeHtml(c.nom)}" style="margin-left:auto;color:var(--danger)">
                            ${ICONS.trash} Supprimer
                          </button>
                        </div>
                      </article>
                    `;
                  })
                  .join("")}
               </div>`
        }
      </div>
    `;

    container.querySelectorAll("[data-status-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        filterStatus = btn.getAttribute("data-status-filter");
        draw();
      });
    });

    container.querySelectorAll("[data-mod-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const action = btn.getAttribute("data-mod-action");
        try {
          await moderateCyber(id, action, admin);
          showToast(action === "publie" ? "Fiche validée et publiée !" : "Fiche suspendue.", "success");
          renderAdminView(container, "validations");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });

    container.querySelectorAll("[data-mod-refuse]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-mod-refuse");
        const name = btn.getAttribute("data-name");
        openModal({
          title: `Refuser : ${name}`,
          bodyHtml: `
            <form id="refuse-form" class="flex-col gap-2">
              <p class="text-sm text-secondary">Explique clairement au propriétaire ce qu'il doit corriger :</p>
              <textarea id="refuse-reason" class="textarea" required placeholder="Ex: Merci de vérifier le marqueur GPS sur la carte et d'ajouter le numéro de téléphone."></textarea>
            </form>
          `,
          footerHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="ref-cancel">Annuler</button>
            <button type="submit" form="refuse-form" class="btn btn-danger-outline btn-sm">Confirmer le refus</button>
          `,
          onMount(backdrop) {
            backdrop.querySelector("#ref-cancel").addEventListener("click", closeModal);
            backdrop.querySelector("#refuse-form").addEventListener("submit", async (e) => {
              e.preventDefault();
              try {
                await moderateCyber(id, "refuse", admin, backdrop.querySelector("#refuse-reason").value);
                closeModal();
                showToast("Fiche refusée avec motif.", "info");
                renderAdminView(container, "validations");
              } catch (err) {
                showToast(err.message, "error");
              }
            });
          }
        });
      });
    });

    container.querySelectorAll("[data-admin-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-admin-del");
        const name = btn.getAttribute("data-name");
        openModal({
          title: "Supprimer cette fiche ?",
          bodyHtml: `<p class="text-sm text-secondary">Confirmer la suppression définitive de <strong>${escapeHtml(name)}</strong> ?</p>`,
          footerHtml: `
            <button type="button" class="btn btn-outline btn-sm" id="ad-cancel">Annuler</button>
            <button type="button" class="btn btn-danger-outline btn-sm" id="ad-ok">Supprimer</button>
          `,
          onMount(backdrop) {
            backdrop.querySelector("#ad-cancel").addEventListener("click", closeModal);
            backdrop.querySelector("#ad-ok").addEventListener("click", async () => {
              try {
                await deleteCyber(id, admin);
                closeModal();
                showToast("Fiche supprimée.", "info");
                renderAdminView(container, "validations");
              } catch (err) {
                showToast(err.message, "error");
              }
            });
          }
        });
      });
    });
  };

  draw();
}

// ============================================================================
// ÉCRAN 8 : SIGNALEMENTS
// ============================================================================
function renderSignalementsTab(container, admin, data) {
  container.innerHTML = `
    ${renderAdminHeader("signalements", data)}
    <div class="container" style="padding-bottom:32px">
      ${
        data.reports.length === 0
          ? `<div class="empty-state">
              ${ICONS.flag}
              <h3>Aucun signalement reçu</h3>
              <p class="text-sm text-muted">Les signalements envoyés par les utilisateurs connectés apparaîtront ici.</p>
             </div>`
          : `<div class="flex-col gap-3">
              ${data.reports
                .map(
                  (r) => `
                  <article class="admin-item-card">
                    <div class="flex items-start justify-between flex-wrap gap-2">
                      <div>
                        <div class="flex items-center gap-2 flex-wrap">
                          <h3>${escapeHtml(r.cyberNom || "Fiche cybercafé")}</h3>
                          ${renderReportStatusBadge(r.statut)}
                        </div>
                        <p class="text-sm mt-1"><strong>Motif :</strong> ${escapeHtml(r.motif)}</p>
                        ${r.details ? `<p class="text-sm text-secondary mt-1">${escapeHtml(r.details)}</p>` : ""}
                        <p class="text-xs text-muted mt-1">
                          Signalé par ${escapeHtml(r.auteurEmail)} · ${escapeHtml(formatDateFr(r.creeLe))}
                        </p>
                      </div>
                      <a href="#/fiche/${encodeURIComponent(r.cyberId)}" class="btn btn-outline btn-sm">Ouvrir la fiche</a>
                    </div>

                    ${r.noteAdmin ? `<div class="alert alert-info" style="padding:8px 12px">${ICONS.info}<div><strong>Note admin :</strong> ${escapeHtml(r.noteAdmin)}</div></div>` : ""}

                    <div class="admin-item-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-rep-status="en_cours" data-id="${escapeHtml(r.id)}">Marquer en cours</button>
                      <button type="button" class="btn btn-success btn-sm" data-rep-status="traite" data-id="${escapeHtml(r.id)}">${ICONS.check} Marquer traité</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-rep-status="rejete" data-id="${escapeHtml(r.id)}">Rejeter</button>
                    </div>
                  </article>
                `
                )
                .join("")}
             </div>`
      }
    </div>
  `;

  container.querySelectorAll("[data-rep-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const statut = btn.getAttribute("data-rep-status");
      openModal({
        title: `Passer le signalement en « ${statut.replace("_", " ")} »`,
        bodyHtml: `
          <div class="form-group">
            <label class="form-label" for="rep-admin-note">Note interne (optionnelle)</label>
            <textarea id="rep-admin-note" class="textarea" placeholder="Action effectuée, vérification téléphonique…"></textarea>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline btn-sm" id="rn-cancel">Annuler</button>
          <button type="button" class="btn btn-primary btn-sm" id="rn-ok">Enregistrer</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector("#rn-cancel").addEventListener("click", closeModal);
          backdrop.querySelector("#rn-ok").addEventListener("click", async () => {
            try {
              await updateSignalement(id, statut, backdrop.querySelector("#rep-admin-note").value, admin);
              closeModal();
              showToast("Signalement mis à jour.", "success");
              renderAdminView(container, "signalements");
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
// ONGLET ADMIN : TRANSFERT DES FICHES INTERNES AU VRAI PROPRIÉTAIRE
// ============================================================================
function renderTransfertsTab(container, admin, data) {
  const internalCybers = data.cybers.filter((c) => data.internalUids.has(c.proprietaireId));
  const eligibleUsers = data.users.filter((u) => !u.estCompteInterne && u.role !== "admin");

  container.innerHTML = `
    ${renderAdminHeader("transferts", data)}
    <div class="container" style="padding-bottom:32px">
      <div class="alert alert-teal mb-3">
        ${ICONS.transfer}
        <div>
          Ces fiches ont été créées au lancement et rattachées au <strong>compte responsable interne</strong>.
          Dès que le vrai propriétaire s'inscrit sur CyberProxi, transfère-lui sa fiche via son adresse e-mail.
        </div>
      </div>

      ${
        internalCybers.length === 0
          ? `<div class="empty-state">
              ${ICONS.check}
              <h3>Aucune fiche interne en attente de transfert</h3>
              <p class="text-sm text-muted">Toutes les fiches appartiennent déjà à un propriétaire inscrit.</p>
             </div>`
          : `<div class="flex-col gap-3">
              ${internalCybers
                .map(
                  (c) => `
                  <article class="admin-item-card">
                    <div class="flex items-start justify-between flex-wrap gap-2">
                      <div>
                        <div class="flex items-center gap-2 flex-wrap">
                          <h3>${escapeHtml(c.nom)}</h3>
                          ${renderStatusBadge(c.statut)}
                        </div>
                        <p class="text-sm text-secondary mt-1">${escapeHtml(c.quartier)}, ${escapeHtml(c.ville)} · Tél : ${escapeHtml(c.telephone || "—")}</p>
                      </div>
                      <button type="button" class="btn btn-primary btn-sm" data-transfer-id="${escapeHtml(c.id)}" data-transfer-name="${escapeHtml(c.nom)}">
                        ${ICONS.transfer} Transférer à un propriétaire
                      </button>
                    </div>
                  </article>
                `
                )
                .join("")}
             </div>`
      }
    </div>
  `;

  container.querySelectorAll("[data-transfer-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cyberId = btn.getAttribute("data-transfer-id");
      const cyberName = btn.getAttribute("data-transfer-name");

      openModal({
        title: `Transférer : ${cyberName}`,
        bodyHtml: `
          <form id="transfer-form" class="flex-col gap-3">
            <p class="text-sm text-secondary">Saisis l'adresse e-mail du compte propriétaire inscrit qui va reprendre la gestion de cette fiche.</p>
            <div class="form-group">
              <label class="form-label" for="tr-email">E-mail du nouveau propriétaire <span class="req">*</span></label>
              <input id="tr-email" type="email" class="input" required list="owners-datalist" placeholder="proprietaire@exemple.ci" />
              <datalist id="owners-datalist">
                ${eligibleUsers.map((u) => `<option value="${escapeHtml(u.email)}">${escapeHtml(u.nom)}</option>`).join("")}
              </datalist>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline btn-sm" id="tr-cancel">Annuler</button>
          <button type="submit" form="transfer-form" class="btn btn-primary btn-sm">Transférer la propriété</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector("#tr-cancel").addEventListener("click", closeModal);
          backdrop.querySelector("#transfer-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            try {
              const target = await transferCyberOwnership(
                cyberId,
                backdrop.querySelector("#tr-email").value,
                admin
              );
              closeModal();
              showToast(`Fiche transférée à ${target.nom} !`, "success");
              renderAdminView(container, "transferts");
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
// ONGLET ADMIN : HISTORIQUE DES ACTIONS (JOURNAL D'AUDIT)
// ============================================================================
async function renderHistoriqueTab(container, data) {
  const logs = await listHistorique();

  container.innerHTML = `
    ${renderAdminHeader("historique", data)}
    <div class="container" style="padding-bottom:32px">
      <div class="audit-table-wrap">
        <table class="audit-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Action</th>
              <th>Auteur</th>
              <th>Détails</th>
            </tr>
          </thead>
          <tbody>
            ${
              logs.length === 0
                ? `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:24px">Aucune action enregistrée.</td></tr>`
                : logs
                    .map(
                      (l) => `
                      <tr>
                        <td style="white-space:nowrap">${escapeHtml(formatDateFr(l.creeLe))}</td>
                        <td><span class="badge badge-neutral">${escapeHtml(l.action)}</span></td>
                        <td>${escapeHtml(l.auteurNom)}</td>
                        <td>${escapeHtml(l.details)}</td>
                      </tr>
                    `
                    )
                    .join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ============================================================================
// ONGLET ADMIN : ÉTAT & INITIALISATION FIREBASE (plan Spark)
// ============================================================================
function renderOutilsTab(container, admin, data) {
  container.innerHTML = `
    ${renderAdminHeader("outils", data)}
    <div class="container" style="padding-bottom:32px;max-width:780px">
      <div class="card card-pad flex-col gap-3">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h3>État de la connexion Firebase</h3>
          <span class="badge ${IS_LIVE_FIREBASE ? "badge-success" : "badge-warning"}">
            <span class="badge-dot"></span>${IS_LIVE_FIREBASE ? "Firebase réel connecté" : "Mode Démo local"}
          </span>
        </div>

        <p class="text-sm text-secondary">
          ${IS_LIVE_FIREBASE
            ? "Ton application lit et écrit directement dans Cloud Firestore et Firebase Authentication (plan gratuit Spark)."
            : "Tant que js/firebase-config.js contient des valeurs A_REMPLACER, l'application utilise localStorage pour ne pas bloquer tes tests."}
        </p>

        <div class="alert alert-info">
          ${ICONS.info}
          <div>
            <strong>Initialiser le référentiel des services (1 clic) :</strong><br/>
            Crée ou met à jour les 16 services de référence (<code>Internet Fibre</code>, <code>Impression N&amp;B</code>, <code>Photocopie</code>, etc.) dans la collection <code>services</code> de Firestore.
          </div>
        </div>

        <div>
          <button type="button" id="btn-seed-services" class="btn btn-teal">
            ${ICONS.check} Initialiser les 16 services ${IS_LIVE_FIREBASE ? "dans Firestore" : "(démo)"}
          </button>
        </div>

        <div class="alert alert-warning" style="font-size:0.84rem">
          ${ICONS.shield}
          <div>
            <strong>Rappel sécurité :</strong> ne partage jamais tes mots de passe (Google, Firebase, GitHub ou compte admin).
            Seul l'objet public <code>firebaseConfig</code> va dans <code>js/firebase-config.js</code> ; les accès sont protégés par <code>firestore.rules</code>.
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btn-seed-services").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const count = await seedServicesToFirestore(admin);
      showToast(`${count} services initialisés avec succès !`, "success");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });
}
