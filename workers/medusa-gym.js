// Worker per medusagym.it — sostituisce vercel.json (redirect + header HTML) e middleware.js (Markdown).
// I file statici sono serviti da Workers static assets; questo Worker gira solo su "/", "/*.html", "/corsi/*".

const LINK_HOME =
  '</sitemap.xml>; rel="sitemap"; type="application/xml", </llms.txt>; rel="describedby"; type="text/plain", </md/index.md>; rel="alternate"; type="text/markdown"';
const LINK_PAGE =
  '</sitemap.xml>; rel="sitemap"; type="application/xml", </llms.txt>; rel="describedby"; type="text/plain"';

// Pagine senza versione Markdown (come nel vecchio middleware)
const ESCLUSE = ['contatti', 'staff', 'cookie-policy', 'privacy-policy', 'settimana-omaggio', 'natale-in-movimento'];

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
