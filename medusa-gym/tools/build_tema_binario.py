"""Genera css/tema-binario.css: tema "Binario 9 3/4" della landing Riparti in 10.

Il tema si accende solo per chi arriva dalle inserzioni a tema (utm_content con
binario / lettera / occorrente / ammissione, oppure ?tema=binario): lo script della
variante mette la classe tema-b su <html> e carica questo file. Gli altri visitatori
non lo scaricano, quindi la velocita della landing normale non cambia.

Parte 1 (automatica): ogni regola dello <style> della landing che usa il verde
(#39FF14 o rgba(57,255,20,...)) viene ripetuta con il prefisso html.tema-b e l'oro al
posto del verde. Se si cambia lo stile della landing, rilanciare questo script.
Parte 2 (a mano): TEMA qui sotto (font, sfondo, stemma, biglietto, bottoni).

Uso: python3 tools/build_tema_binario.py   (dalla cartella medusa-gym)
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT / "riparti-in-10.html"
OUT = ROOT / "css" / "tema-binario.css"

ORO = (226, 194, 122)
VERDE = re.compile(r"#39FF14|rgba\(57,\s*255,\s*20,\s*([0-9.]+)\)", re.I)
HTML_CLASSI = (".v-", ".chiusa", ".attesa", ".tb-", ".tema-b")


def oro(m):
    if m.group(1) is None:
        return "#E2C27A"
    return "rgba(%d,%d,%d,%s)" % (ORO + (m.group(1),))


def prefissa(sel):
    out = []
    for s in sel.split(","):
        s = s.strip()
        if not s:
            continue
        if s.startswith(":root") or s == "html":
            out.append("html.tema-b")
        elif s.startswith("html"):
            out.append("html.tema-b" + s[4:])
        elif s.startswith(HTML_CLASSI):
            out.append("html.tema-b" + s)
        else:
            out.append("html.tema-b " + s)
    return ",".join(out)


def blocchi(css):
    """Divide il css in (prelude, corpo) al primo livello."""
    i, n, res = 0, len(css), []
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        prelude = css[i:j].strip()
        d, k = 1, j + 1
        while k < n and d:
            if css[k] == "{":
                d += 1
            elif css[k] == "}":
                d -= 1
            k += 1
        res.append((prelude, css[j + 1:k - 1]))
        i = k
    return res


KF = set()


def converti(css):
    out = []
    for prelude, corpo in blocchi(css):
        if prelude.startswith("@keyframes"):
            if VERDE.search(corpo):
                nome = prelude.split()[1]
                out.append("@keyframes %s-b{%s}" % (nome, VERDE.sub(oro, corpo)))
            continue
        if prelude.startswith("@font-face"):
            continue
        if prelude.startswith("@media") or prelude.startswith("@supports"):
            dentro = converti(corpo)
            if dentro:
                out.append("%s{%s}" % (prelude, dentro))
            continue
        anim = [k for k in KF if re.search(r"animation(-name)?:[^;]*\b%s\b" % re.escape(k), corpo)]
        if not VERDE.search(corpo) and not anim:
            continue
        decl = [d for d in corpo.split(";") if VERDE.search(d)]
        if anim:
            decl.append("animation-name:" + ",".join(k + "-b" for k in anim))
        out.append("%s{%s}" % (prefissa(prelude), ";".join(VERDE.sub(oro, d) for d in decl)))
    return "\n".join(out)


TEMA = r"""
@font-face{font-family:'Cinzel';src:url(../fonts/binario/cinzel-latin.woff2) format('woff2');font-weight:400 900;font-display:swap}
@font-face{font-family:'Cinzel Decorative';src:url(../fonts/binario/cinzel-decorative-700-latin.woff2) format('woff2');font-weight:700;font-display:swap}
@font-face{font-family:'IM Fell English';src:url(../fonts/binario/im-fell-english-italic-latin.woff2) format('woff2');font-style:italic;font-weight:400;font-display:swap}

html.tema-b{--g:#E2C27A;--g-soft:#F6E3A1;--bg:#110909;--s1:#190E0F;--s2:#221314;--txt:#F3E6C4;--txt2:rgba(243,230,196,.84);--mut:rgba(243,230,196,.6);--bd:rgba(226,194,122,.2);
  --fh:'Cinzel',Georgia,serif;--oro:#E2C27A;--oro2:#F6E3A1;--bord:#7D1520;--cera:#A3121C;--perg:#F3E6C4;--ink:#3A2A14}
html.tema-b body{background:radial-gradient(ellipse 70% 38% at 50% 0%,rgba(226,194,122,.13),transparent 70%),radial-gradient(ellipse 80% 60% at 100% 30%,rgba(125,21,32,.28),transparent 70%),var(--bg)}
html.tema-b h1,html.tema-b h2,html.tema-b h3{letter-spacing:.01em}
html.tema-b h2{font-size:clamp(2rem,6.4vw,3.3rem);line-height:1.04;font-weight:700}
html.tema-b .eyebrow{font-family:'Cinzel',Georgia,serif;letter-spacing:.24em}
html.tema-b .lead,html.tema-b .tb-it{font-family:'IM Fell English',Georgia,serif;font-style:italic;font-size:1.2em;line-height:1.45}

/* testata */
html.tema-b .hero h1>[data-v],html.tema-b .hero .lead[data-v]{display:none!important}
html.tema-b .hero h1{font-family:'Cinzel Decorative','Cinzel',Georgia,serif;font-weight:700;font-size:clamp(2.5rem,10.5vw,5.4rem);line-height:1;
  background:linear-gradient(180deg,#FFF1C2 0%,#E2C27A 45%,#9B7A3A 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 rgba(0,0,0,.5))}
html.tema-b .hero h1 .l2{font-family:'IM Fell English',Georgia,serif;font-style:italic;font-weight:400;font-size:.42em;line-height:1.25;margin-top:.5rem;letter-spacing:0;color:var(--perg);-webkit-text-fill-color:var(--perg);filter:none}
html.tema-b .hero h1 .o{background:none;color:inherit;padding:0;-webkit-text-fill-color:transparent}
.crest{display:none}
html.tema-b .crest{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:.9rem;align-items:center;margin-bottom:1.2rem}
html.tema-b .crest .sc{grid-row:1/3;width:64px;aspect-ratio:5/6;display:grid;place-items:center;position:relative;background:linear-gradient(160deg,#F6E3A1,#C9A96A 50%,#9B7A3A);clip-path:polygon(0 0,100% 0,100% 60%,50% 100%,0 60%);filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}
html.tema-b .crest .sc::before{content:"";position:absolute;inset:3px;background:linear-gradient(160deg,#2a1214,#0e0606);clip-path:polygon(0 0,100% 0,100% 60%,50% 100%,0 60%)}
html.tema-b .crest .sc img{position:relative;width:74%;height:auto;margin-top:-14%}
html.tema-b .crest b{align-self:end;font-family:'Cinzel',Georgia,serif;font-weight:700;font-size:.74rem;letter-spacing:.18em;line-height:1.3;text-transform:uppercase;color:var(--oro2)}
html.tema-b .crest i{align-self:start;font-family:'IM Fell English',Georgia,serif;font-size:.95rem;color:var(--oro)}
@media (min-width:900px){html.tema-b .crest .sc{width:84px}html.tema-b .crest b{font-size:.82rem}}

/* bottoni: nastro rosso e oro come nelle inserzioni (WhatsApp resta verde) */
html.tema-b .btn-g,html.tema-b .hd-cta{background:linear-gradient(180deg,#B3172A,#8D0D18);color:#F6E3A1;box-shadow:0 0 0 1px #C9A96A,0 14px 30px rgba(0,0,0,.45);font-family:'Cinzel',Georgia,serif;font-weight:700;letter-spacing:.08em}
html.tema-b .btn-g:hover{background:linear-gradient(180deg,#C21D31,#9A111D)}

/* prezzo come ceralacca */
html.tema-b .price{background:radial-gradient(circle at 35% 30%,#D2283A,#A3121C 55%,#6E0A12)!important;color:#F6E3A1!important;box-shadow:0 0 0 3px rgba(201,169,106,.55),0 14px 28px rgba(0,0,0,.55),inset 0 -5px 10px rgba(0,0,0,.35)!important}
html.tema-b .price span{background:none}
html.tema-b .price b{font-family:'Cinzel',Georgia,serif;font-weight:900;font-size:1.7rem;letter-spacing:-.02em}
html.tema-b .price small{font-family:'Cinzel',Georgia,serif;font-size:.62rem}

/* foto in cornice dorata, leggermente seppiata */
html.tema-b .ph,html.tema-b .strip,html.tema-b .tm{border-color:#C9A96A}
html.tema-b .hero .ph{box-shadow:0 0 0 2px #C9A96A,0 0 0 6px #1a0e0f,0 0 0 7px rgba(201,169,106,.6),0 30px 60px rgba(0,0,0,.55)}
html.tema-b .hero .ph img{filter:sepia(.35) saturate(.85) contrast(1.05)}

/* biglietto del binario al posto del calendario */
html.tema-b .cal{background:linear-gradient(160deg,#F6EAD0,#E2CC98);color:var(--ink);border:1px solid #C9A96A;box-shadow:0 18px 40px rgba(0,0,0,.5)}
html.tema-b .cal *{color:var(--ink)}
html.tema-b .cal .days i{border-color:rgba(58,42,20,.3);background:rgba(255,255,255,.25)}

/* modulo in pergamena */
html.tema-b #form{background:linear-gradient(170deg,#F6EAD0,#E9D6A8);color:var(--ink);border:1px solid #C9A96A;border-radius:18px;padding:1.1rem}
html.tema-b #form *{border-color:rgba(58,42,20,.25)}
html.tema-b #form label,html.tema-b #form p,html.tema-b #form h2,html.tema-b #form h3,html.tema-b #form legend,html.tema-b #form span,html.tema-b #form small{color:var(--ink)}
html.tema-b #form a:not(.btn){color:#7D1520}
html.tema-b #form .btn-g,html.tema-b #form .btn-g span{color:#F6E3A1}
html.tema-b #form input,html.tema-b #form select,html.tema-b #form textarea{background:#FFF9EA;color:var(--ink);border-color:rgba(58,42,20,.35)}

/* icone svg col verde scritto nel codice */
html.tema-b [fill="#39FF14"]{fill:#E2C27A}
html.tema-b [stroke="#39FF14"]{stroke:#E2C27A}
html.tema-b .btn{font-size:1.02rem;letter-spacing:.05em}

/* polvere dorata leggera, solo css */
html.tema-b .hero{position:relative}
html.tema-b .hero::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;
  background-image:radial-gradient(1.5px 1.5px at 12% 18%,#F6E3A1,transparent),radial-gradient(1px 1px at 78% 12%,#F6E3A1,transparent),radial-gradient(2px 2px at 64% 42%,rgba(246,227,161,.8),transparent),radial-gradient(1px 1px at 30% 70%,#F6E3A1,transparent),radial-gradient(1.5px 1.5px at 88% 78%,rgba(246,227,161,.7),transparent),radial-gradient(1px 1px at 46% 90%,#F6E3A1,transparent)}
@media (prefers-reduced-motion:reduce){html.tema-b *{animation-name:none!important}}
"""


def main():
    s = HTML.read_text(encoding="utf-8")
    css = s[s.index("<style>") + 7:s.index("</style>")]
    KF.update(p.split()[1] for p, c in blocchi(css) if p.startswith("@keyframes") and VERDE.search(c))
    auto = converti(css)
    OUT.write_text("/* GENERATO da tools/build_tema_binario.py: non modificare a mano */\n" + TEMA.strip() + "\n\n/* verde -> oro (automatico) */\n" + auto + "\n", encoding="utf-8")
    print(OUT, OUT.stat().st_size, "byte")


if __name__ == "__main__":
    main()
