/* ==========================================================================
   Adripedia — consenso cookie e privacy
   - banner con Accetta tutti, Rifiuta e Preferenze
   - salva la scelta in localStorage
   - attiva Google Tag Manager, Analytics e AdSense solo dopo il consenso
   - invia a Google Consent Mode v2 lo stato scelto
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "adripedia-consent-v1";
  var VERSION = 1;

  var body = document.body;
  var root = body.dataset.root || ".";
  var state = null;
  var lastApplied = null;
  var banner = null;
  var prefs = null;

  function url(path) {
    return (root === "." ? "" : root + "/") + path;
  }

  function readStored() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;

      var data = JSON.parse(raw);
      if (!data || data.version !== VERSION) return null;

      return {
        version: VERSION,
        necessary: true,
        analytics: !!data.analytics,
        advertising: !!data.advertising,
        timestamp: data.timestamp || ""
      };
    } catch (error) {
      return null;
    }
  }

  function save(next) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      /* Storage non disponibile: la scelta vale per questa pagina. */
    }
  }

  function ensureGtag() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
  }

  function updateGoogleConsent(next) {
    ensureGtag();
    window.gtag("consent", "update", {
      analytics_storage: next.analytics ? "granted" : "denied",
      ad_storage: next.advertising ? "granted" : "denied",
      ad_user_data: next.advertising ? "granted" : "denied",
      ad_personalization: next.advertising ? "granted" : "denied",
      functionality_storage: "granted",
      security_storage: "granted"
    });
  }

  function activateScripts(next) {
    document.querySelectorAll("script[data-consent-src]").forEach(function (node) {
      if (node.dataset.adripediaLoaded === "true") return;

      var required = (node.getAttribute("data-consent") || "").split(/\s+/).filter(Boolean);
      var any = (node.getAttribute("data-consent-any") || "").split(/\s+/).filter(Boolean);
      var allowed = false;

      if (required.length) {
        allowed = required.every(function (category) {
          return next[category];
        });
      }

      if (!allowed && any.length) {
        allowed = any.some(function (category) {
          return next[category];
        });
      }

      if (!allowed) return;

      var script = document.createElement("script");
      script.src = node.getAttribute("data-consent-src");
      script.async = true;

      if (node.getAttribute("data-consent-id")) {
        script.id = node.getAttribute("data-consent-id");
      }

      /* Il caricatore di AdSense richiede crossorigin="anonymous": copiarlo
         mantiene l'attributo anche quando lo script viene creato da qui. */
      if (node.getAttribute("crossorigin")) {
        script.crossOrigin = node.getAttribute("crossorigin");
      }

      document.head.appendChild(script);
      node.dataset.adripediaLoaded = "true";
    });
  }

  function apply(next, options) {
    var previous = lastApplied;
    var reload = options && options.reload;

    state = next;
    save(next);
    updateGoogleConsent(next);
    activateScripts(next);

    /* Se si revoca una categoria, ricaricare la pagina evita che restino
       attivi script già caricati in questa sessione. */
    if (reload && previous &&
        ((previous.analytics && !next.analytics) ||
         (previous.advertising && !next.advertising))) {
      window.location.reload();
      return;
    }

    lastApplied = next;
    hideBanner();
  }

  function buildBanner() {
    if (banner) return banner;

    banner = document.createElement("div");
    banner.className = "consent-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-labelledby", "consent-title");
    banner.setAttribute("aria-describedby", "consent-text");
    banner.hidden = true;
    banner.innerHTML =
      '<div class="consent-inner">' +
        '<p class="consent-kicker">Cookie e privacy</p>' +
        '<p class="consent-title" id="consent-title">Scegli come usare i tuoi dati</p>' +
        '<p class="consent-text" id="consent-text">Adripedia usa cookie tecnici e, solo con il tuo consenso, Google Analytics per le statistiche e Google AdSense per la pubblicità. Puoi accettare, rifiutare o scegliere le singole categorie.</p>' +
        '<div class="consent-actions">' +
          '<button class="consent-btn consent-btn-accept" type="button" data-consent-accept>Accetta tutti</button>' +
          '<button class="consent-btn consent-btn-reject" type="button" data-consent-reject>Rifiuta</button>' +
          '<button class="consent-btn consent-btn-prefs" type="button" data-consent-prefs aria-expanded="false" aria-controls="consent-prefs">Preferenze</button>' +
        '</div>' +
        '<div class="consent-prefs" id="consent-prefs" hidden>' +
          '<label class="consent-option">' +
            '<input type="checkbox" data-consent-analytics>' +
            '<span><strong>Analisi statistica</strong><small>Google Analytics, per capire quali pagine sono utili.</small></span>' +
          '</label>' +
          '<label class="consent-option">' +
            '<input type="checkbox" data-consent-advertising>' +
            '<span><strong>Pubblicit&agrave;</strong><small>Google AdSense, cookie di terze parti per annunci personalizzati o non personalizzati.</small></span>' +
          '</label>' +
          '<div class="consent-prefs-actions">' +
            '<button class="consent-btn consent-btn-save" type="button" data-consent-save>Salva preferenze</button>' +
          '</div>' +
        '</div>' +
        '<p class="consent-links"><a href="' + url("privacy.html") + '">Privacy</a> &middot; <a href="' + url("cookie.html") + '">Cookie</a></p>' +
      '</div>';

    document.body.appendChild(banner);

    banner.querySelector("[data-consent-accept]").addEventListener("click", function () {
      apply({
        version: VERSION,
        necessary: true,
        analytics: true,
        advertising: true,
        timestamp: new Date().toISOString()
      }, { reload: true });
    });

    banner.querySelector("[data-consent-reject]").addEventListener("click", function () {
      apply({
        version: VERSION,
        necessary: true,
        analytics: false,
        advertising: false,
        timestamp: new Date().toISOString()
      }, { reload: true });
    });

    banner.querySelector("[data-consent-prefs]").addEventListener("click", function () {
      togglePrefs();
    });

    banner.querySelector("[data-consent-save]").addEventListener("click", function () {
      apply({
        version: VERSION,
        necessary: true,
        analytics: banner.querySelector("[data-consent-analytics]").checked,
        advertising: banner.querySelector("[data-consent-advertising]").checked,
        timestamp: new Date().toISOString()
      }, { reload: true });
    });

    return banner;
  }

  function togglePrefs(force) {
    if (!banner) buildBanner();

    prefs = banner.querySelector("#consent-prefs");
    var button = banner.querySelector("[data-consent-prefs]");
    var open = typeof force === "boolean" ? force : prefs.hidden;

    prefs.hidden = !open;
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function showBanner() {
    if (!banner) buildBanner();

    if (state) {
      banner.querySelector("[data-consent-analytics]").checked = !!state.analytics;
      banner.querySelector("[data-consent-advertising]").checked = !!state.advertising;
    }

    banner.hidden = false;
    togglePrefs(false);
    banner.querySelector("[data-consent-accept]").focus();
  }

  function hideBanner() {
    if (!banner) return;

    banner.hidden = true;
    togglePrefs(false);
  }

  function addFooterButton() {
    var footer = document.querySelector(".footer-right");
    if (!footer) return;

    if (!footer.querySelector(".footer-legal")) {
      var legal = document.createElement("span");
      legal.className = "footer-legal";
      legal.innerHTML =
        '<a href="' + url("contatti.html") + '">Contatti</a> &middot; ' +
        '<a href="' + url("privacy.html") + '">Privacy</a> &middot; ' +
        '<a href="' + url("cookie.html") + '">Cookie</a>';
      footer.insertBefore(legal, footer.querySelector(".coffee-btn") || null);
    }

    if (footer.querySelector("[data-consent-open]")) return;

    var button = document.createElement("button");
    button.className = "footer-consent";
    button.type = "button";
    button.setAttribute("data-consent-open", "");
    button.textContent = "Preferenze cookie";
    button.addEventListener("click", function () {
      showBanner();
    });

    var coffee = footer.querySelector(".coffee-btn");
    footer.insertBefore(button, coffee || null);
  }

  function bindOpeners() {
    document.querySelectorAll("[data-consent-open]").forEach(function (node) {
      if (node.tagName === "BUTTON" && node.closest(".footer-right")) return;

      node.addEventListener("click", function (event) {
        event.preventDefault();
        showBanner();
      });
    });
  }

  function init() {
    ensureGtag();
    state = readStored();

    if (state) {
      updateGoogleConsent(state);
      activateScripts(state);
      lastApplied = state;
    } else {
      showBanner();
    }

    addFooterButton();
    bindOpeners();
  }

  window.adripediaConsent = {
    open: showBanner,
    get: function () {
      return state ? { analytics: state.analytics, advertising: state.advertising } : null;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
