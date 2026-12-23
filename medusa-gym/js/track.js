/* Medusa Gym - tracciamento eventi GA4
   Invia eventi a GA4 solo se gtag esiste, cioe' solo dopo il consenso analitico.
   Nessun dato personale: mai testi scritti dall'utente, mai dati del form, solo etichette fisse.
   Eventi: whatsapp_click, phone_click, email_click, directions_click, social_click, cta_click,
           form_step, generate_lead (da index.html), chat_open, chat_chip, chat_message,
           lang_switch, faq_open, trailer_audio (da index.html),
           orari_filtro (js/orari-filtri.js), quiz_start/quiz_step/quiz_complete (js/quiz.js),
           family_start/family_plan (js/family.js), game_start/game_end/game_share (sfida-il-sacco.html),
           chat_nudge/chat_nudge_si (js/chat.js), distanza_quartiere (js/distanza.js),
           form_resume/calendar_add (js/prova.js), form_sheet_open (js/prova-sheet.js), prossima_lezione_click (js/prossima.js),
           recensioni_filtro (js/recensioni.js), game_duel_open/game_duel (js/duello.js),
           exit_popup_view/exit_popup_click/exit_popup_close (js/uscita.js). */
(function () {
  'use strict';

  /* Provenienza della prima visita della sessione: se la pagina e' aperta con UTM (es. da un annuncio),
     si ricordano per la sessione, cosi' un lead dalla landing dopo un clic interno resta della sua campagna.
     Solo le 5 etichette utm_*, niente dati personali; sparisce chiudendo la scheda. */
  try {
    var uq = new URLSearchParams(location.search), us = {}, has = false;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) { var v = uq.get(k); if (v) { us[k] = v.slice(0, 100); has = true; } });
    if (has && !sessionStorage.getItem('mg_utm')) sessionStorage.setItem('mg_utm', JSON.stringify(us));
  } catch (e) {}

  function ev(name, params) {
    try {
      if (typeof gtag !== 'function') return;
      var p = { transport_type: 'beacon' };
      if (params) for (var k in params) p[k] = params[k];
      gtag('event', name, p);
    } catch (e) {}
  }
  window.mgTrack = ev;

  /* Contatore anonimo del sito (senza cookie, vale per tutti i visitatori anche senza consenso):
     solo evento, pagina, punto della pagina e campagna utm. Niente id, niente dati del modulo. */
  function conta(e, dove, extra) {
    try {
      var c = ''; try { c = (JSON.parse(sessionStorage.getItem('mg_utm') || '{}').utm_campaign) || ''; } catch (x) {}
      var d = { e: e, p: location.pathname.replace(/\.html$/, '') || '/', c: c, dove: dove || '' };
      if (extra) for (var k in extra) d[k] = extra[k];
      var b = JSON.stringify(d);
      if (navigator.sendBeacon) navigator.sendBeacon('/api/conta', new Blob([b], { type: 'application/json' }));
      else fetch('/api/conta', { method: 'POST', body: b, keepalive: true, headers: { 'content-type': 'application/json' } });
    } catch (x) {}
  }
  window.mgConta = conta; /* le pagine con un modulo chiamano mgConta('modulo') dopo l'invio riuscito */ /* usabile dalle pagine: mgTrack('nome_evento', {parametro: 'valore'}) */

  /* Risposta al tocco (INP), anonima e senza cookie: su telefono, in una visita di pagina su due, manda una volta sola
     il tocco piu' lento: millisecondi, fase, tipo di elemento, pagina. Mai testi, mai id di chi visita.
     Una su due per non consumare le scritture gratuite dell'archivio. Funziona dove il browser lo misura (Chrome su Android). */
  (function () {
    try {
      if (!window.PerformanceObserver || !window.PerformanceEventTiming || !('interactionId' in PerformanceEventTiming.prototype)) return;
      if (!matchMedia('(hover: none) and (pointer: coarse)').matches) return;
      var prova = /[?&]utm_campaign=test/.test(location.search);
      if (!prova && Math.random() >= 0.5) return;
      var peggio = null, mandato = false;
      var nome = function (el) {
        if (!el || !el.closest) return 'sconosciuto';
        var b = el.closest('a,button,summary,input,select,textarea,label') || el;
        return b.tagName.toLowerCase() + '.' + (b.id || (b.classList && b.classList[0]) || place(b));
      };
      var leggi = function (voci) {
        voci.forEach(function (x) {
          if (!x.interactionId || (peggio && x.duration <= peggio.ms)) return;
          var prima = x.processingStart - x.startTime, codice = x.processingEnd - x.processingStart, dopo = x.duration - prima - codice;
          peggio = { ms: Math.round(x.duration), f: prima >= codice && prima >= dopo ? 'attesa' : codice >= dopo ? 'codice' : 'disegno', dove: nome(x.target) };
        });
      };
      var po = new PerformanceObserver(function (l) { leggi(l.getEntries()); });
      po.observe({ type: 'event', buffered: true, durationThreshold: 16 });
      var manda = function () {
        if (mandato) return;
        leggi(po.takeRecords());
        if (!peggio) return;
        mandato = true;
        conta('inp', peggio.dove, { ms: peggio.ms, f: peggio.f, fx: window.__fx ? 1 : 0 });
      };
      document.addEventListener('visibilitychange', function () { if (document.hidden) manda(); });
      addEventListener('pagehide', manda);
    } catch (x) {}
  })();

  /* Meta Pixel: eventi personalizzati per i pubblici di retargeting.
     fbq esiste solo dopo il consenso marketing, quindi senza consenso non parte nulla.
     Mai dati personali: solo nome della sezione, pagina e corso. */
  function meta(name, params) {
    try { if (typeof fbq === 'function') fbq('trackCustom', name, params || {}); } catch (e) {}
  }
  var pagina = location.pathname.replace(/\.html$/, '') || '/';

  /* in quale punto della pagina si trova l'elemento */
  function place(el) {
    try {
      if (el.closest('#sticky') || el.closest('#mbar')) return 'barra_fissa';
      if (el.closest('#mg-chat')) return 'chat';
      if (el.closest('nav')) return 'menu';
      if (el.closest('footer')) return 'footer';
      var s = el.closest('section[id]');
      if (s) return s.id;
      if (el.id) return el.id;
    } catch (e) {}
    return 'pagina';
  }

  function social(h) {
    if (h.indexOf('instagram.com') > -1) return 'instagram';
    if (h.indexOf('facebook.com') > -1) return 'facebook';
    if (h.indexOf('tiktok.com') > -1) return 'tiktok';
    return '';
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    try {
      var a = t.closest('a[href]');
      if (a) {
        var h = a.getAttribute('href') || '';
        var where = place(a);
        if (h.indexOf('wa.me') > -1) { ev('whatsapp_click', { link_location: where }); if (/wa\.me\/\d/.test(h)) conta('whatsapp', where); }
        else if (h.indexOf('tel:') === 0) { ev('phone_click', { link_location: where }); conta('telefono', where); }
        else if (h.indexOf('mailto:') === 0) ev('email_click', { link_location: where });
        else if (h.indexOf('google.com/maps/dir') > -1) ev('directions_click', { link_location: where });
        else {
          var n = social(h);
          if (n) ev('social_click', { network: n, link_location: where });
        }
        /* bottoni "Prova gratis": #prova, index.html#prova, index.html?corso=X#prova, settimana omaggio */
        if (/#prova$/.test(h) || h.indexOf('settimana-omaggio') > -1) {
          var m = h.match(/[?&]corso=([^&#]+)/);
          var p = { cta_location: where, cta_target: h.indexOf('settimana-omaggio') > -1 ? 'settimana_omaggio' : 'form_prova' };
          if (m) { try { p.course = decodeURIComponent(m[1]); } catch (x) { p.course = m[1]; } }
          ev('cta_click', p);
          meta('CtaProva', { course: p.course || 'nessuno', cta_target: p.cta_target, page: pagina });
        }
      }
      /* percorso del form della prova gratuita (index.html) */
      /* form_step: lo manda js/prova.js con l'evento mg:formstep solo quando il passo e' valido */
      /* chat assistente */
      if (t.closest('#mg-launch, .mg-barbtn')) ev('chat_open', { cta_position: place(t) });
      /* offerta del periodo (blocco o risposta della chat): niente UTM interni, si misura qui */
      var of = t.closest('a[data-offerta]');
      if (of) { ev('offerta_click', { offerta: of.getAttribute('data-offerta'), da: of.getAttribute('data-offerta-da') || '', page: pagina }); meta('OffertaClick', { offerta: of.getAttribute('data-offerta'), page: pagina }); }
      var chip = t.closest('.mg-chip');
      if (chip) ev('chat_chip', { chip_label: (chip.textContent || '').slice(0, 40) });
      /* lingua */
      var lg = t.closest('.lang button');
      if (lg) ev('lang_switch', { language: lg.getAttribute('data-lang') });
    } catch (x) {}
  }, true);

  /* messaggio scritto nella chat: conta solo che e' stato inviato, mai il testo */
  document.addEventListener('submit', function (e) {
    try { if (e.target && e.target.classList && e.target.classList.contains('mg-form')) ev('chat_message'); } catch (x) {}
  }, true);

  /* Sezioni guardate a lungo: SectionView quando una sezione resta visibile (almeno metà) per 8 secondi in tutto.
     Una volta per sezione per pagina. */
  (function () {
    if (!('IntersectionObserver' in window)) return;
    var SOGLIA = 8000, stato = {};
    function avvia() {
      document.querySelectorAll('section[id]').forEach(function (s) {
        stato[s.id] = { tot: 0, da: 0, fatto: false };
        io.observe(s);
      });
    }
    function chiudi(id) {
      var st = stato[id];
      if (!st || !st.da) return;
      st.tot += Date.now() - st.da; st.da = 0;
    }
    function controlla() {
      for (var id in stato) {
        var st = stato[id];
        if (st.fatto) continue;
        var t = st.tot + (st.da ? Date.now() - st.da : 0);
        if (t >= SOGLIA) { st.fatto = true; meta('SectionView', { section: id, page: pagina }); }
      }
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var st = stato[en.target.id];
        if (!st) return;
        if (en.isIntersecting && en.intersectionRatio >= 0.5) { if (!st.da && !document.hidden) st.da = Date.now(); }
        else chiudi(en.target.id);
      });
    }, { threshold: [0, 0.5, 1] });
    document.addEventListener('visibilitychange', function () {
      for (var id in stato) {
        if (document.hidden) chiudi(id);
      }
    });
    setInterval(controlla, 1000);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
  })();

  /* Lettura profonda: DeepScroll quando si arriva al 75% della pagina. Una volta per pagina. */
  (function () {
    var fatto = false;
    function chk() {
      if (fatto) return;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (h > 400 && window.scrollY / h >= 0.75) { fatto = true; meta('DeepScroll', { page: pagina }); }
    }
    window.addEventListener('scroll', chk, { passive: true });
  })();

  /* domande frequenti aperte (l'evento "toggle" non risale: serve la fase di cattura) */
  document.addEventListener('toggle', function (e) {
    try {
      var d = e.target;
      if (d && d.tagName === 'DETAILS' && d.open && d.classList.contains('fq')) {
        var s = d.querySelector('summary');
        ev('faq_open', { question: s ? (s.textContent || '').trim().slice(0, 80) : '' });
      }
    } catch (x) {}
  }, true);
  /* passi del form della prova validati (da js/home.js) */
  document.addEventListener('mg:formstep', function (e) { try { ev('form_step', { step: e.detail && e.detail.step, form_location: (e.detail && e.detail.form_location) || 'home' }); } catch (x) {} });
})();
