// Worker per medusagym.it — sostituisce vercel.json (redirect + header HTML) e middleware.js (Markdown).
// I file statici sono serviti da Workers static assets; questo Worker gira solo su "/", "/*.html", "/corsi/*".

const LINK_HOME =
  '</sitemap.xml>; rel="sitemap"; type="application/xml", </llms.txt>; rel="describedby"; type="text/plain", </md/index.md>; rel="alternate"; type="text/markdown"';
const LINK_PAGE =
  '</sitemap.xml>; rel="sitemap"; type="application/xml", </llms.txt>; rel="describedby"; type="text/plain"';

// Pagine senza versione Markdown (come nel vecchio middleware)
const ESCLUSE = ['contatti', 'staff', 'cookie-policy', 'privacy-policy', 'settimana-omaggio', 'natale-in-movimento', 'riparti-in-10'];

// Redirect vecchi URL /corsi/:id/:slug -> pagina corso (stesso ordine di vercel.json)
const CORSI = [
  [/^(.*kick.*bambin.*|.*bambin.*|.*kids.*|.*ragazz.*)$/, '/corsi/kickboxing-ragazzi.html'],
  [/^(.*kick.*|.*k-1.*|.*k1.*)$/, '/corsi/kickboxing.html'],
  [/^(.*pugilat.*|.*boxe.*|.*boxing.*)$/, '/corsi/pugilato.html'],
  [/^(.*difesa.*|.*path.*)$/, '/corsi/autodifesa-path.html'],
  [/^(.*function.*|.*funzional.*|.*pump.*)$/, '/corsi/functional-training.html'],
  [/^(.*calisth.*)$/, '/corsi/calisthenics.html'],
  [/^(.*postur.*)$/, '/corsi/ginnastica-posturale.html'],
  [/^(.*senior.*)$/, '/corsi/active-senior.html'],
  [/^(.*pesi.*|.*sala.*)$/, '/corsi/sala-pesi.html'],
];

const redirect301 = (url, to) => {
  const dest = new URL(to, url);
  dest.search = url.search;
  // un fragment nella destinazione resta in Location
  return new Response(null, { status: 301, headers: { Location: dest.pathname + dest.search + dest.hash } });
};

// Header di sicurezza su ogni risposta che passa dal Worker (i file statici li prendono da _headers)
const SICUREZZA = {
  'Strict-Transport-Security': 'max-age=15552000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

export default {
  async fetch(request, env) {
    const res = await gestisci(request, env);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SICUREZZA)) out.headers.set(k, v);
    return out;
  },
};

async function gestisci(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // --- Registro dei consensi cookie (banner CookieConsent, js/consenso.js) ---
    if (path === '/api/consenso') return registraConsenso(request, env);
    if (path === '/api/conta') return conta(request, env);
    if (path === '/api/lead') return inoltraLead(request, url);
    if (path === '/api/conta/report') return reportConta(url, env);

    // --- Redirect fissi ---
    if (path === '/contatti.html') return redirect301(url, '/#contatti');
    // Dal 20/11/2026 00:00 (Roma) la settimana omaggio cede il posto a Natale in Movimento (stessi parametri UTM)
    if (path === '/settimana-omaggio.html' && Date.now() >= Date.parse('2026-11-20T00:00:00+01:00')) {
      return new Response(null, { status: 302, headers: { Location: '/natale-in-movimento.html' + url.search, 'cache-control': 'no-store' } });
    }
    if (path === '/staff.html') return redirect301(url, '/istruttori.html');

    // --- Redirect /corsi/:id/:slug... ---
    const m = path.match(/^\/corsi\/([^/]+)\/(.+)$/);
    if (m) {
      for (const [re, dest] of CORSI) {
        if (re.test(m[2])) return redirect301(url, dest);
      }
      return redirect301(url, '/corsi/');
    }

    // --- Un solo indirizzo per la home e per le cartelle ---
    if (path === '/index.html') return redirect301(url, '/');
    if (path === '/corsi') return redirect301(url, '/corsi/');
    if (path === '/guide') return redirect301(url, '/guide/');
    if (path === '/corsi/index.html') return redirect301(url, '/corsi/');
    if (path === '/guide/index.html') return redirect301(url, '/guide/');

    // Da qui: "/", le cartelle /corsi/ e /guide/ e "*.html"
    const CARTELLE = { '/': 'index', '/corsi/': 'corsi/index', '/guide/': 'guide/index' };
    const cartella = CARTELLE[path];
    const isHome = path === '/';
    if (!cartella && !path.endsWith('.html')) return env.ASSETS.fetch(request);

    // --- Content negotiation Markdown (ex middleware.js) ---
    try {
      const accept = request.headers.get('accept') || '';
      if (/text\/markdown/i.test(accept) && !path.startsWith('/md/')) {
        const nome = cartella || path.replace(/^\//, '').replace(/\.html$/, '');
        if (!ESCLUSE.includes(nome)) {
          const md = await env.ASSETS.fetch(new URL('/md/' + nome + '.md', url.origin));
          if (md.ok) {
            return new Response(md.body, {
              status: 200,
              headers: {
                'content-type': 'text/markdown; charset=utf-8',
                vary: 'Accept',
                'x-robots-tag': 'noindex',
                'cache-control': 'public, max-age=300',
              },
            });
          }
        }
      }
    } catch (e) {
      // in caso di errore prosegue con l'HTML
    }

    // --- HTML normale + header (ex vercel.json) ---
    const assetReq = cartella ? new Request(new URL('/' + cartella + '.html', url.origin), request) : request;
    const res = await env.ASSETS.fetch(assetReq);
    const out = new Response(res.body, res);
    if (res.status === 200) {
      out.headers.set('Link', isHome ? LINK_HOME : LINK_PAGE);
      out.headers.set('Vary', 'Accept');
    }
    return out;
}

// Registro dei consensi: salva id casuale, data, categorie, versione del banner e pagina. Niente IP, niente dati personali.
// Se esiste il KV "CONSENSI" (wrangler.jsonc) la riga resta salvata 2 anni; senza KV finisce solo nei log del Worker.
async function registraConsenso(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  let d;
  try {
    const txt = await request.text();
    if (txt.length > 2000) return new Response(null, { status: 413 });
    d = JSON.parse(txt);
  } catch (e) {
    return new Response(null, { status: 400 });
  }
  const cat = Array.isArray(d.categorie) ? d.categorie.filter((c) => ['necessary', 'analytics', 'advertisement'].includes(c)) : [];
  const riga = {
    id: String(d.id || '').slice(0, 64),
    tipo: d.tipo === 'modifica' ? 'modifica' : 'prima',
    categorie: cat,
    rev: Number(d.rev) || 0,
    data_utente: String(d.data || '').slice(0, 40),
    data_server: new Date().toISOString(),
    pagina: String(d.pagina || '').slice(0, 200),
  };
  if (!/^[0-9a-f-]{8,64}$/i.test(riga.id)) return new Response(null, { status: 400 });
  const chiave = riga.data_server.slice(0, 10) + ':' + riga.id + ':' + Date.now();
  if (env.CONSENSI) await env.CONSENSI.put(chiave, JSON.stringify(riga), { expirationTtl: 60 * 60 * 24 * 730 });
  else console.log('consenso', JSON.stringify(riga));
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}


// Contatore anonimo (senza cookie e senza consenso): conta i clic WhatsApp, le chiamate e i moduli inviati.
// Salva solo evento, pagina, campagna (utm_campaign) e giorno: niente IP, niente id, niente dati del modulo.
// Una chiave per evento nel KV "CONSENSI" con prefisso "conta:", i dati stanno nei metadati; si cancella da sola dopo 13 mesi.
const EVENTI_CONTA = ['whatsapp', 'telefono', 'modulo'];
const pulisci = (v, n) => String(v || '').toLowerCase().replace(/[^a-z0-9/_.-]/g, '').slice(0, n);

// --- Invio del modulo a Make con esito vero ---
// Dal browser la risposta di Make non si legge (no-cors): se Make rifiuta, la pagina direbbe "Prenotato" lo stesso.
// Passando da qui la pagina sa se Make ha accettato. Nessun dato del lead viene salvato o scritto nei log.
const WEBHOOK_LEAD = 'https://hook.eu1.make.com/s68xfskoce7ts9meiag1zf9lc3ws1hwl';
async function inoltraLead(request, url) {
  const esito = (status, corpo) => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const origine = request.headers.get('origin');
  if (origine && origine !== url.origin) return esito(403, { ok: false });
  const corpo = await request.text();
  if (corpo.length > 6000) return esito(413, { ok: false });
  // Anteprime (*.workers.dev): non si manda nulla a Make, cosi' le prove non creano lead veri
  // SOLO RAMO DI PROVA: qui l'invio a Make e' vero (prova completa chiesta da Lollo il 27/12)
  const prova = url.hostname.endsWith('.workers.dev');
  try {
    const r = await fetch(WEBHOOK_LEAD, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: corpo, signal: AbortSignal.timeout(8000) });
    if (r.ok) return esito(200, { ok: true, prova });
    console.error('lead rifiutato da Make', r.status);
  } catch (e) {
    console.error('lead non consegnato a Make', e && e.name);
  }
  return esito(502, { ok: false });
}

async function conta(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const ua = request.headers.get('user-agent') || '';
  if (/bot|crawl|spider|headless|lighthouse|preview/i.test(ua)) return new Response(null, { status: 204 });
  let d;
  try {
    const txt = await request.text();
    if (txt.length > 500) return new Response(null, { status: 413 });
    d = JSON.parse(txt);
  } catch (e) {
    return new Response(null, { status: 400 });
  }
  const e = pulisci(d.e, 20);
  if (e === 'inp') return salvaTocco(d, env);
  if (!EVENTI_CONTA.includes(e)) return new Response(null, { status: 400 });
  const riga = { e, p: pulisci(d.p, 80) || '/', c: pulisci(d.c, 60), dove: pulisci(d.dove, 30) };
  const giorno = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 10); // ora italiana (circa)
  // tutto nel nome della chiave (i metadati non sempre tornano nella lista): conta:giorno:evento:dove:campagna:pagina:casuale
  const chiave = ['conta', giorno, e, riga.dove, riga.c, riga.p, Date.now().toString(36) + Math.random().toString(36).slice(2, 6)].join(':');
  if (env.CONSENSI) await env.CONSENSI.put(chiave, '1', { metadata: riga, expirationTtl: 60 * 60 * 24 * 400 });
  else console.log('conta', JSON.stringify(riga));
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

// Risposta al tocco (INP) sui telefoni veri: solo millisecondi, fase, elemento, pagina, campagna e giorno.
// Chiave: inp:giorno:ms:fase:3d:elemento:campagna:pagina:casuale. Si cancella da sola dopo 90 giorni.
const FASI = ['attesa', 'codice', 'disegno'];
async function salvaTocco(d, env) {
  const ms = Math.round(Number(d.ms)), f = pulisci(d.f, 10);
  if (!(ms > 0 && ms <= 60000) || !FASI.includes(f)) return new Response(null, { status: 400 });
  const giorno = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 10);
  const chiave = ['inp', giorno, ms, f, d.fx ? 1 : 0, pulisci(d.dove, 40), pulisci(d.c, 60), pulisci(d.p, 80) || '/', Date.now().toString(36) + Math.random().toString(36).slice(2, 6)].join(':');
  if (env.CONSENSI) await env.CONSENSI.put(chiave, '1', { expirationTtl: 60 * 60 * 24 * 90 });
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
async function reportTocco(env, dal, prove, esc) {
  const righe = [];
  let cursor;
  if (env.CONSENSI) do {
    const r = await env.CONSENSI.list({ prefix: 'inp:', cursor });
    for (const k of r.keys) {
      const q = k.name.split(':');
      if (q.length !== 9 || q[1] < dal || q[6].startsWith('test') !== prove) continue;
      righe.push({ ms: +q[2], f: q[3], fx: q[4], dove: q[5], p: q[7] });
    }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  const tab = (nome, chiave) => {
    const m = {};
    for (const r of righe) (m[chiave(r)] = m[chiave(r)] || []).push(r);
    const fila = Object.entries(m).map(([k, v]) => {
      const o = v.map((x) => x.ms).sort((a, b) => a - b);
      const fasi = FASI.map((f) => [f, v.filter((x) => x.f === f).length]).sort((a, b) => b[1] - a[1]);
      return { k, n: o.length, p75: o[Math.ceil(o.length * 0.75) - 1], lenti: Math.round(100 * o.filter((x) => x > 200).length / o.length), fase: fasi[0][0] };
    }).sort((a, b) => b.n - a.n).slice(0, 30);
    return '<h2>Tocco: ' + nome + '</h2><table><tr><th>' + nome + '</th><th>Visite</th><th>Ms (p75)</th><th>Oltre 200 ms</th><th>Fase lenta</th></tr>' +
      fila.map((x) => '<tr><td>' + esc(x.k || '(nessuno)') + '</td><td>' + x.n + '</td><td><b>' + x.p75 + '</b></td><td>' + x.lenti + '%</td><td>' + x.fase + '</td></tr>').join('') + '</table>';
  };
  return '<h1 style="margin-top:48px">Risposta al tocco sui telefoni</h1><p>Il tocco più lento di una visita su due, su Android. Obiettivo di Google: p75 sotto 200 ms. Con meno di 30 visite il numero è solo indicativo. Misure: ' + righe.length + (prove ? ' (solo prove)' : '') + '.</p>' +
    tab('Totale', () => 'Tutte le pagine') + tab('Pagina', (r) => r.p) + tab('Scena 3D', (r) => (r.fx === '1' ? 'attiva' : 'non attiva')) + tab('Elemento', (r) => r.dove);
}

// Report: /api/conta/report?k=CHIAVE&giorni=30 (chiave in wrangler.jsonc, vars.CONTA_CHIAVE)
async function reportConta(url, env) {
  if (!env.CONTA_CHIAVE || url.searchParams.get('k') !== env.CONTA_CHIAVE) return new Response('Non autorizzato', { status: 403 });
  const giorni = Math.min(Math.max(parseInt(url.searchParams.get('giorni') || '30', 10) || 30, 1), 400);
  const dal = new Date(Date.now() + 3600 * 1000 - (giorni - 1) * 86400000).toISOString().slice(0, 10);
  const righe = [];
  let cursor;
  if (env.CONSENSI) {
    do {
      const r = await env.CONSENSI.list({ prefix: 'conta:', cursor });
      for (const k of r.keys) {
        const parti = k.name.split(':');
        if (parti.length !== 7) continue; // prove vecchie
        const [, g, e, dove, c, p] = parti;
        if (g >= dal && EVENTI_CONTA.includes(e) && !c.startsWith('test')) righe.push({ g, e, dove, c, p });
      }
      cursor = r.list_complete ? null : r.cursor;
    } while (cursor);
  }
  const somma = (chiave) => {
    const m = {};
    for (const r of righe) { const id = chiave(r); m[id] = m[id] || { whatsapp: 0, telefono: 0, modulo: 0 }; m[id][r.e]++; }
    return Object.entries(m);
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tab = (titolo, rows, etichetta) => {
    const tot = (v) => v.whatsapp + v.telefono + v.modulo;
    return '<h2>' + titolo + '</h2><table><tr><th>' + etichetta + '</th><th>WhatsApp</th><th>Telefono</th><th>Moduli</th><th>Totale</th></tr>' +
      rows.map(([k, v]) => '<tr><td>' + esc(k || '(nessuna)') + '</td><td>' + v.whatsapp + '</td><td>' + v.telefono + '</td><td>' + v.modulo + '</td><td><b>' + tot(v) + '</b></td></tr>').join('') + '</table>';
  };
  const ord = (a) => a.sort((x, y) => (y[1].whatsapp + y[1].telefono + y[1].modulo) - (x[1].whatsapp + x[1].telefono + x[1].modulo));
  const tutti = somma(() => 'Totale ultimi ' + giorni + ' giorni');
  const html = '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contatore Medusa</title>' +
    '<style>body{font-family:system-ui,sans-serif;background:#0a0a0a;color:#eee;margin:0;padding:20px;max-width:900px}h1{color:#39FF14}h2{margin-top:28px;font-size:1.1rem}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid #333;padding:6px 8px;text-align:right}td:first-child,th:first-child{text-align:left}th{color:#39FF14}a{color:#39FF14}</style></head><body>' +
    '<h1>Contatore anonimo Medusa</h1><p>Clic su WhatsApp, chiamate e moduli inviati da tutti i visitatori, anche da chi rifiuta i cookie. Nessun dato personale. Periodo: ' + giorni + ' giorni (dal ' + dal + '). ' +
    '<a href="?k=' + esc(url.searchParams.get('k')) + '&giorni=7">7 gg</a> · <a href="?k=' + esc(url.searchParams.get('k')) + '&giorni=30">30 gg</a> · <a href="?k=' + esc(url.searchParams.get('k')) + '&giorni=90">90 gg</a></p>' +
    '<p style="color:#888;font-size:12px">Archivio: ' + (env.CONSENSI ? 'collegato' : 'NON collegato') + ' · eventi: ' + righe.length + '</p>' +
    tab('Totale', tutti, 'Periodo') +
    tab('Per giorno', somma((r) => r.g).sort((a, b) => (a[0] < b[0] ? 1 : -1)), 'Giorno') +
    tab('Per campagna (utm_campaign)', ord(somma((r) => r.c)), 'Campagna') +
    tab('Per pagina', ord(somma((r) => r.p)), 'Pagina') +
    tab('Per punto della pagina', ord(somma((r) => r.dove)), 'Dove') +
    (await reportTocco(env, dal, url.searchParams.get('prove') === '1', esc)) +
    '</body></html>';
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
