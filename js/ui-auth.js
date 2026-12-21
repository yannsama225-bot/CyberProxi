// ============================================================================
// CYBERPROXI — ÉCRAN 4 : CONNEXION & INSCRIPTION (js/ui-auth.js)
// ============================================================================
// - En mode Firebase réel : connexion / inscription / réinitialisation par e-mail
//   (les mots de passe sont gérés exclusivement par Firebase Authentication).
// - En mode démo : propose aussi des boutons d'accès rapide pour tester les 3
//   profils (Propriétaire 1, Propriétaire 2, Administrateur) sans mot de passe.
// ============================================================================

import {
  getCurrentUser,
  registerAccount,
  sendPasswordReset,
  signInDemoUser,
  signInWithEmail
} from "./auth.js";
import { IS_LIVE_FIREBASE } from "./store.js";
import { ICONS, escapeHtml, getLogoSvg, showToast } from "./utils.js";

export function renderAuthView(container) {
  const existing = getCurrentUser();
  if (existing) {
    window.location.hash = existing.role === "admin" ? "#/admin/validations" : "#/proprietaire";
    return;
  }

  let mode = "login"; // 'login' | 'register'

  const render = () => {
    container.innerHTML = `
      <div class="auth-wrap">
        <div class="flex-col items-center gap-2 mb-3" style="text-align:center">
          ${getLogoSvg("brand-logo")}
          <h2>${mode === "login" ? "Connexion à CyberProxi" : "Créer un compte"}</h2>
          <p class="text-sm text-muted">
            ${mode === "login"
              ? "Gérez vos établissements ou signalez une fiche erronée."
              : "Un compte gratuit pour soumettre vos cybercafés ou faire un signalement."}
          </p>
        </div>

        <div class="card card-pad">
          <div class="auth-tabs" role="tablist">
            <button type="button" class="auth-tab ${mode === "login" ? "active" : ""}" data-auth-mode="login">Connexion</button>
            <button type="button" class="auth-tab ${mode === "register" ? "active" : ""}" data-auth-mode="register">Inscription</button>
          </div>

          <div id="auth-error" class="alert alert-danger hidden mb-2"></div>

          ${
            mode === "login"
              ? `
                <form id="login-form" class="flex-col gap-3">
                  <div class="form-group">
                    <label class="form-label" for="login-email">Adresse e-mail</label>
                    <input id="login-email" type="email" class="input" required placeholder="vous@exemple.ci" autocomplete="email" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="login-password">Mot de passe</label>
                    <input id="login-password" type="password" class="input" ${IS_LIVE_FIREBASE ? "required" : ""} placeholder="${IS_LIVE_FIREBASE ? "Votre mot de passe" : "Non requis en mode démo"}" autocomplete="current-password" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-block btn-lg">Se connecter</button>
                  <button type="button" id="forgot-pw-btn" class="btn btn-ghost btn-sm">Mot de passe oublié ?</button>
                </form>
              `
              : `
                <form id="register-form" class="flex-col gap-3">
                  <div class="form-group">
                    <label class="form-label" for="reg-nom">Nom complet <span class="req">*</span></label>
                    <input id="reg-nom" type="text" class="input" required placeholder="Ex: Yann Konan" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-email">Adresse e-mail <span class="req">*</span></label>
                    <input id="reg-email" type="email" class="input" required placeholder="vous@exemple.ci" autocomplete="email" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-tel">Téléphone (optionnel)</label>
                    <input id="reg-tel" type="tel" class="input" placeholder="+225 07 00 00 00 00" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-password">Mot de passe ${IS_LIVE_FIREBASE ? '<span class="req">*</span>' : "(géré par Firebase quand configuré)"}</label>
                    <input id="reg-password" type="password" class="input" ${IS_LIVE_FIREBASE ? "required minlength='6'" : ""} placeholder="Minimum 6 caractères" autocomplete="new-password" />
                    <span class="form-hint">Ton mot de passe est chiffré par Firebase Authentication et n'est jamais enregistré dans notre base.</span>
                  </div>
                  <button type="submit" class="btn btn-dark btn-block btn-lg">Créer mon compte</button>
                </form>
              `
          }
        </div>

        ${
          !IS_LIVE_FIREBASE
            ? `
              <div class="demo-accounts-box">
                <div class="flex items-center gap-2 mb-2">
                  ${ICONS.info}
                  <strong class="text-sm">Mode Démonstration local (avant configuration Firebase)</strong>
                </div>
                <p class="text-xs text-secondary mb-2">
                  Aucun mot de passe n'est stocké dans le projet. Tu peux explorer immédiatement les différents profils :
                </p>
                <div class="flex-col gap-2">
                  <button type="button" class="btn btn-outline btn-sm btn-block" data-demo-uid="usr_owner_001">
                    ${ICONS.store} Tester en Propriétaire (Kouassi Konan)
                  </button>
                  <button type="button" class="btn btn-outline btn-sm btn-block" data-demo-uid="usr_owner_002">
                    ${ICONS.store} Tester en Propriétaire (Aïcha Traoré)
                  </button>
                  <button type="button" class="btn btn-teal btn-sm btn-block" data-demo-uid="usr_admin_001">
                    ${ICONS.shield} Tester en Administrateur
                  </button>
                </div>
              </div>
            `
            : ""
        }
      </div>
    `;

    const errBox = container.querySelector("#auth-error");
    const showErr = (msg) => {
      errBox.textContent = msg;
      errBox.classList.remove("hidden");
    };

    container.querySelectorAll("[data-auth-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.getAttribute("data-auth-mode");
        render();
      });
    });

    if (mode === "login") {
      container.querySelector("#login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const email = container.querySelector("#login-email").value;
        const pw = container.querySelector("#login-password").value;
        try {
          const user = await signInWithEmail(email, pw);
          showToast(`Bienvenue, ${escapeHtml(user.nom)} !`, "success");
          window.location.hash = user.role === "admin" ? "#/admin/validations" : "#/proprietaire";
        } catch (err) {
          showErr(err.message);
        }
      });

      container.querySelector("#forgot-pw-btn").addEventListener("click", async () => {
        const email = container.querySelector("#login-email").value.trim();
        if (!email) {
          showErr("Entre d'abord ton adresse e-mail ci-dessus.");
          return;
        }
        try {
          await sendPasswordReset(email);
          showToast("E-mail de réinitialisation envoyé ! Vérifie ta boîte mail.", "success");
        } catch (err) {
          showErr(err.message);
        }
      });
    } else {
      container.querySelector("#register-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        try {
          const user = await registerAccount({
            nom: container.querySelector("#reg-nom").value,
            email: container.querySelector("#reg-email").value,
            telephone: container.querySelector("#reg-tel").value,
            password: container.querySelector("#reg-password").value
          });
          showToast(`Compte créé ! Bienvenue ${escapeHtml(user.nom)}.`, "success");
          window.location.hash = "#/proprietaire";
        } catch (err) {
          showErr(err.message);
        }
      });
    }

    container.querySelectorAll("[data-demo-uid]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const user = await signInDemoUser(btn.getAttribute("data-demo-uid"));
          showToast(`Connecté en démo : ${user.nom}`, "success");
          window.location.hash = user.role === "admin" ? "#/admin/validations" : "#/proprietaire";
        } catch (err) {
          showErr(err.message);
        }
      });
    });
  };

  render();
}
