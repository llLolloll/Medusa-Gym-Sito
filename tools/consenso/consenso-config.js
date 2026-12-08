/* Medusa Gym - consenso cookie (al posto di CookieYes, dicembre 2026)
   Libreria: CookieConsent 3.1.0 di Orest Bida (MIT), servita dal nostro sito: nessun servizio esterno, nessun limite di visite.
   Le pagine leggono lo stato con window.mgConsenso() e ascoltano gli eventi "mg_consenso_load" / "mg_consenso_update" (GA4, Google Ads e pixel Meta).
   Chi aveva gia scelto su CookieYes (cookie "cookieyes-consent") viene migrato una volta sola, senza rivedere il banner.
   Registro dei consensi: ogni scelta va a /api/consenso (id casuale, data, scelte, versione del banner; nessun IP, nessun dato personale).
   File generato da tools/build_consenso.py: si modifica tools/consenso/consenso-config.js e si rigenera. */
(function () {
  'use strict';
  var CC = window.CookieConsent;
  if (!CC) return;

  var REV = 2; // versione del banner: se cambia testo o categorie, si alza e il banner viene richiesto di nuovo

  // CSS caricato dal JS: non blocca la pagina (meglio per Lighthouse)
  try {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/css/consenso.css?v=11';
    document.head.appendChild(l);
  } catch (e) {}

  function stato() {
    return {
      categories: {
        necessary: true,
        analytics: CC.acceptedCategory('analytics'),
        advertisement: CC.acceptedCategory('advertisement')
      },
      isUserActionCompleted: CC.validConsent()
    };
  }
  // Compatibilita con il vecchio codice CookieYes delle pagine
  window.mgConsenso = stato;

  function avvisa(nome) {
    try { document.dispatchEvent(new CustomEvent(nome, { detail: stato() })); } catch (e) {}
  }

  function registra(tipo) {
    try {
      var c = CC.getCookie() || {};
      var dati = JSON.stringify({
        id: c.consentId || '',
        tipo: tipo,
        categorie: c.categories || [],
        rev: c.revision || REV,
        data: c.lastConsentTimestamp || new Date().toISOString(),
        pagina: location.pathname
      });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/consenso', new Blob([dati], { type: 'application/json' }));
      else fetch('/api/consenso', { method: 'POST', body: dati, headers: { 'Content-Type': 'application/json' }, keepalive: true });
    } catch (e) {}
  }

  // Badge per cambiare scelta (dove prima c'era il pallino di CookieYes)
  function badge() {
    if (document.getElementById('mg-ck-badge')) return;
    var b = document.createElement('button');
    b.id = 'mg-ck-badge';
    b.type = 'button';
    b.setAttribute('aria-label', 'Preferenze cookie');
    b.title = 'Preferenze cookie';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5Zm-3.5 7A1.5 1.5 0 1 1 7 10.5 1.5 1.5 0 0 1 8.5 9Zm-1 6A1.5 1.5 0 1 1 6 16.5 1.5 1.5 0 0 1 7.5 15Zm5.5 1a1 1 0 1 1-1 1 1 1 0 0 1 1-1Zm4-2a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 17 14Z"/></svg>';
    b.addEventListener('click', function () { CC.showPreferences(); });
    document.body.appendChild(b);
  }

  // Chi aveva gia scelto con CookieYes non riceve di nuovo il banner: la scelta viene ripresa
  function sceltaCookieYes() {
    var m = document.cookie.match(/(?:^|;\s*)cookieyes-consent=([^;]*)/);
    if (!m) return null;
    var v = decodeURIComponent(m[1]), o = {};
    v.split(',').forEach(function (p) { var kv = p.split(':'); if (kv.length === 2) o[kv[0].trim()] = kv[1].trim(); });
    if (o.action !== 'yes') return null;
    var cat = ['necessary'];
    if (o.analytics === 'yes') cat.push('analytics');
    // Marketing non si riprende da CookieYes: dal 8/12/2026 include anche Google Ads, va richiesto di nuovo
    return cat;
  }

  CC.run({
    revision: REV,
    autoShow: true,
    hideFromBots: true,
    disablePageInteraction: false,
    cookie: { name: 'mg_consenso', expiresAfterDays: 182, sameSite: 'Lax' },
    guiOptions: {
      consentModal: { layout: 'cloud inline', position: 'bottom center', equalWeightButtons: false, flipButtons: false },
      preferencesModal: { layout: 'box', equalWeightButtons: true, flipButtons: false }
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: { autoClear: { cookies: [{ name: /^_ga/ }] } },
      advertisement: { autoClear: { cookies: [{ name: '_fbp' }, { name: /^_gcl/ }] } }
    },
    onFirstConsent: function () { registra('prima'); },
    onConsent: function () { avvisa('mg_consenso_update'); },
    onChange: function () { avvisa('mg_consenso_update'); registra('modifica'); },
    language: {
      default: 'it',
      translations: {
        it: {
          consentModal: {
            title: 'Diamo valore alla tua privacy',
            description: 'Usiamo cookie tecnici necessari al sito e, solo con il tuo consenso, cookie di analisi (Google Analytics) e di marketing (Google Ads e Meta) per capire come viene usato il sito e mostrarti annunci pertinenti. Puoi cambiare scelta quando vuoi dall\'icona in basso a sinistra.',
            acceptAllBtn: 'Accetta tutto',
            acceptNecessaryBtn: 'Continua senza accettare',
            showPreferencesBtn: 'Personalizza',
            footer: '<a href="/cookie-policy.html">Cookie policy</a> <a href="/privacy-policy.html">Privacy policy</a>'
          },
          preferencesModal: {
            title: 'Le tue preferenze sui cookie',
            acceptAllBtn: 'Accetta tutto',
            acceptNecessaryBtn: 'Rifiuta tutto',
            savePreferencesBtn: 'Salva le scelte',
            closeIconLabel: 'Chiudi',
            serviceCounterLabel: 'Servizio|Servizi',
            sections: [
              { description: 'Scegli quali cookie attivare. Puoi cambiare idea in ogni momento dall\'icona in basso a sinistra o dalla <a href="/cookie-policy.html">cookie policy</a>.' },
              { title: 'Necessari <span class="pm__badge">Sempre attivi</span>', description: 'Servono al funzionamento del sito e a ricordare la tua scelta sui cookie. Non raccolgono dati per analisi o pubblicità.', linkedCategory: 'necessary' },
              { title: 'Analisi', description: 'Google Analytics: ci dice quante persone visitano il sito, quali pagine leggono e quali bottoni usano, in forma aggregata.', linkedCategory: 'analytics' },
              { title: 'Marketing', description: 'Google Ads e pixel di Meta: misurano i risultati dei nostri annunci su Google, Facebook e Instagram e ci aiutano a mostrarli a chi può essere interessato.', linkedCategory: 'advertisement' },
              { title: 'Più informazioni', description: 'Per domande sui tuoi dati scrivi a <a href="mailto:medusagym2023@gmail.com">medusagym2023@gmail.com</a>. Dettagli nella <a href="/cookie-policy.html">cookie policy</a>.' }
            ]
          }
        }
      }
    }
  }).then(function () {
    if (!CC.validConsent()) {
      var vecchia = sceltaCookieYes();
      if (vecchia) {
        CC.acceptCategory(vecchia);
        CC.hide();
      }
    }
    badge();
    avvisa('mg_consenso_load');
  });
})();
