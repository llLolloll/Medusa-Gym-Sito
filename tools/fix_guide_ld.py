"""Sistema i dati strutturati Article delle guide (idempotente, rilanciabile dopo ogni build).

- datePublished/dateModified con ora e fuso orario di Roma (es. 2026-11-08T09:00:00+01:00)
- author e publisher con @type, name e url (prima erano solo un rimando @id)
- mainEntityOfPage con @type e url

Uso: python3 tools/fix_guide_ld.py   (dalla cartella del repo)
"""
import glob
import json
import re
from datetime import datetime
from zoneinfo import ZoneInfo

ROMA = ZoneInfo('Europe/Rome')
BASE = 'https://www.medusagym.it/'
ORG = {
    '@type': ['ExerciseGym', 'LocalBusiness'],
    '@id': BASE + '#palestra',
    'name': "Medusa Gym - Fight n' Fitness",
    'url': BASE,
}
PUBLISHER = dict(ORG, logo={'@type': 'ImageObject', 'url': BASE + 'logo-a.png'})
BLOCK = re.compile(r'(<script type="application/ld\+json">\s*)(.*?)(\s*</script>)', re.S)


def con_fuso(valore):
    if not isinstance(valore, str) or 'T' in valore:
        return valore
    giorno = datetime.strptime(valore, '%Y-%m-%d').replace(hour=9, tzinfo=ROMA)
    return giorno.isoformat()


def sistema(nodo):
    nodo['datePublished'] = con_fuso(nodo.get('datePublished'))
    nodo['dateModified'] = con_fuso(nodo.get('dateModified'))
    nodo['author'] = dict(ORG)
    nodo['publisher'] = dict(PUBLISHER)
    pagina = nodo.get('mainEntityOfPage')
    if isinstance(pagina, dict) and '@id' in pagina:
        pagina.setdefault('@type', 'WebPage')
        pagina.setdefault('url', pagina['@id'].split('#')[0])


def main():
    cambiati = 0
    for percorso in sorted(glob.glob('medusa-gym/guide/*.html')):
        testo = open(percorso, encoding='utf-8').read()

        def rifai(m):
            dati = json.loads(m.group(2))
            nodi = dati.get('@graph', [dati]) if isinstance(dati, dict) else dati
            trovato = False
            for n in nodi:
                if isinstance(n, dict) and n.get('@type') in ('Article', 'BlogPosting'):
                    sistema(n)
                    trovato = True
            if not trovato:
                return m.group(0)
            return m.group(1) + json.dumps(dati, ensure_ascii=False, indent=1) + m.group(3)

        nuovo = BLOCK.sub(rifai, testo)
        if nuovo != testo:
            open(percorso, 'w', encoding='utf-8').write(nuovo)
            cambiati += 1
    print('guide aggiornate:', cambiati)


if __name__ == '__main__':
    main()
