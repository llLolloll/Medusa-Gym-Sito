"""Genera medusa-gym/js/consenso.js e medusa-gym/css/consenso.css (banner cookie al posto di CookieYes).
Libreria CookieConsent 3.1.0 (MIT) + configurazione e stile Medusa in tools/consenso/.
Uso: python3 tools/build_consenso.py"""
import os
R = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(R, 'consenso')
W = os.path.join(os.path.dirname(R), 'medusa-gym')
lib = open(os.path.join(S, 'cookieconsent-3.1.0.umd.js'), encoding='utf-8').read()
cfg = open(os.path.join(S, 'consenso-config.js'), encoding='utf-8').read()
css = open(os.path.join(S, 'cookieconsent-3.1.0.css'), encoding='utf-8').read()
mg = open(os.path.join(S, 'consenso-medusa.css'), encoding='utf-8').read()
open(os.path.join(W, 'js', 'consenso.js'), 'w', encoding='utf-8').write(lib.rstrip() + '\n;\n' + cfg)
open(os.path.join(W, 'css', 'consenso.css'), 'w', encoding='utf-8').write(css.rstrip() + '\n' + mg)
print('ok: js/consenso.js e css/consenso.css')
