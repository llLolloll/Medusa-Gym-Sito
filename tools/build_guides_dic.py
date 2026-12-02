#!/usr/bin/env python3
"""Genera la guida di dicembre 2026 con lo stesso scheletro delle altre (tools/build_guides.py):
differenza tra kickboxing e muay thai.
Costruisce SOLO questa pagina: le guide esistenti non vengono toccate.
Uso: python3 tools/build_guides_dic.py  (poi fix_guide_ld, build_md, build_okf, build_llms_full, build_feed)
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_guides as B  # noqa: E402

B.TODAY = '2026-12-02'
B.GUIDES.clear()

B.GUIDES['kickboxing-o-muay-thai'] = dict(
    title='Differenza tra kickboxing e muay thai | Medusa Gym',
    crumb='Differenza tra kickboxing e muay thai',
    desc='Kickboxing e muay thai: colpi ammessi, gomitate, clinch e come si allenano. Cosa fa per te e dove impararle a Roma Cinecittà. Prova gratuita.',
    tag='Fight', card_tag='Fight',
    card_title='Differenza tra kickboxing e muay thai',
    card_desc='Gomitate, ginocchiate, clinch: cosa cambia davvero e da dove partire.',
    eyebrow='Guide &middot; Fight',
    h1='Kickboxing o <span class="o">muay thai</span>?', h1s='Le differenze, e da dove partire',
    lead='Kickboxing e muay thai si somigliano, ma non sono la stessa cosa: colpi ammessi, gomitate, clinch e come si allenano. Cosa fa per te e dove iniziare a Roma Cinecittà.',
    img='images/corsi/kick-pao.webp', imgsize=(1080, 1620),
    alt='Allenamento di kickboxing ai pao alla Medusa Gym di Roma Cinecittà',
    wa='Ciao Medusa Gym! Mi interessa la muay thai e vorrei provare la kickboxing: posso prenotare una prova gratuita?',
    tldr='La differenza principale: nella muay thai, lo sport nazionale della Thailandia, si colpisce con pugni, calci, ginocchiate e gomitate, e si combatte molto nel clinch, la presa corpo a corpo. Nella kickboxing le gomitate non ci sono e il clinch è limitato; nella specialità K-1 si usano pugni, calci anche alle gambe e ginocchiate, ed è la più vicina alla muay thai. Le basi (guardia, pugni, calci) sono le stesse: chi impara la kickboxing ha già metà della strada fatta.',
    body='''
<h2>Differenza tra kickboxing e muay thai in una tabella</h2>
<div class="cmp-wrap"><table class="cmp">
<thead><tr><th></th><th>Kickboxing</th><th>Muay thai</th></tr></thead>
<tbody>
<tr><th>Colpi</th><td>Pugni e calci; nel K-1 anche ginocchiate</td><td>Pugni, calci, ginocchiate e gomitate</td></tr>
<tr><th>Clinch (presa)</th><td>Limitato o non ammesso, secondo la specialità</td><td>Parte centrale del combattimento</td></tr>
<tr><th>Specialità</th><td>Full contact, low kick, K-1, kick light</td><td>Una sola disciplina</td></tr>
<tr><th>Ritmo</th><td>Più veloce, tante combinazioni di pugni e calci</td><td>Più cadenzato, colpi singoli potenti e lavoro in presa</td></tr>
<tr><th>Origine</th><td>Nata dall&rsquo;incontro tra arti marziali orientali e pugilato</td><td>Sport nazionale della Thailandia</td></tr>
</tbody>
</table></div>

<h2>Cosa hanno in comune</h2>
<p>Molto, soprattutto all&rsquo;inizio. Guardia, spostamenti, pugni, calci circolari e lavoro al sacco e ai pao (i colpitori che tiene l&rsquo;istruttore) sono la base di tutte e due. Anche la preparazione fisica è simile: fiato, forza delle gambe, core. Per questo chi passa da uno sport all&rsquo;altro di solito si adatta in fretta.</p>

<h2>Cosa cambia davvero</h2>
<ul>
<li><b>Le gomitate</b>: ci sono solo nella muay thai, che per questo viene chiamata &ldquo;l&rsquo;arte delle otto armi&rdquo; (pugni, gomiti, ginocchia e piedi).</li>
<li><b>Il clinch</b>: nella muay thai si combatte molto in presa, controllando l&rsquo;avversario e colpendo con le ginocchia. Nella kickboxing la presa è molto più limitata.</li>
<li><b>Le specialità</b>: la kickboxing ne ha diverse, dal kick light a contatto leggero al K-1. Puoi scegliere quanto contatto vuoi.</li>
</ul>

<h2>Scegli la kickboxing se&hellip;</h2>
<ul>
<li>vuoi partire dalle basi e scegliere dopo quanto contatto fare;</li>
<li>ti piacciono le combinazioni veloci di pugni e calci;</li>
<li>ti interessa la muay thai: il K-1 ne condivide calci alle gambe e ginocchiate, ed è un ottimo punto di partenza.</li>
</ul>

<h2>La muay thai a Medusa Gym</h2>
<p>A Medusa Gym non c&rsquo;è un corso di muay thai: insegniamo la <a href="../corsi/kickboxing.html">kickboxing</a> in tutte le specialità, K-1 compreso. Essendo due sport molto vicini, il nostro team partecipa ogni tanto anche a gare di muay thai. Nel <a href="../team-last-round.html">Team Last Round</a> c&rsquo;è <a href="../giuseppe-rogandelli.html">Giuseppe Rogandelli</a>, campione italiano WAKO PRO di full contact, che prima ha vinto due titoli italiani di muay thai FIMT (2014 e 2015) e ha vestito la maglia azzurra alla IFMA Royal World Cup di Bangkok nel 2015.</p>
<p>Le lezioni di kickboxing le tengono Lucio Pedana, Head Coach del Team Last Round, e Lorenzo Di Michele, su 3 ring in Via Quinto Sertorio 24, ad Appio Claudio, quadrante di Cinecittà, a 5 minuti a piedi dalla metro A Giulio Agricola:</p>
<ul>
<li>Lunedì, mercoledì e venerdì alle 13.30, 18.00 e 20.30.</li>
<li>Martedì e giovedì alle 20.30.</li>
</ul>
<p>Si inizia dai 14 anni, da zero, e lo sparring è facoltativo. Indeciso anche tra pugni e calci? Leggi <a href="kickboxing-o-pugilato.html">la differenza tra boxe e kickboxing</a>.</p>

<h2>Il primo passo</h2>
<p>La prima lezione è gratuita e senza impegno: <a href="/#prova">prenotala</a> e prova la kickboxing sul ring.</p>''',
    faq=[('Qual è la differenza tra kickboxing e muay thai?', 'Nella muay thai si usano anche le gomitate e si combatte molto nel clinch, la presa corpo a corpo. Nella kickboxing le gomitate non ci sono e il clinch è limitato; il K-1 è la specialità più vicina alla muay thai.'),
         ('È più dura la muay thai o la kickboxing?', 'Dipende dalla specialità e dal livello di contatto che scegli. Da amatore, in entrambe ti alleni soprattutto a sacco e pao, e lo sparring è facoltativo.'),
         ('Posso passare dalla kickboxing alla muay thai?', 'Sì. Guardia, pugni e calci sono la stessa base: chi viene dal K-1 conosce già calci alle gambe e ginocchiate.'),
         ('A Medusa Gym si fa muay thai?', 'Non c&rsquo;è un corso di muay thai: insegniamo kickboxing in tutte le specialità, K-1 compreso. Il nostro team partecipa ogni tanto anche a gare di muay thai.'),
         ('Da che età si può iniziare kickboxing a Medusa Gym?', 'Dai 14 anni con gli adulti; dai 9 ai 14 anni c&rsquo;è il corso Kickboxing Kids senza contatto.'),
         ('Posso provare gratis?', 'Sì, la prima lezione è gratuita e va prenotata su WhatsApp al 392 070 8111 o dal modulo sul sito.')],
    related=['kickboxing-o-pugilato', 'a-che-eta-iniziare-kickboxing', 'kickboxing-fa-dimagrire', 'prima-lezione-cosa-portare'],
)


def main():
    for slug, g in B.GUIDES.items():
        print('ok', B.build(slug, g))
        p = os.path.join(B.GD, slug + '.html')
        h = open(p, encoding='utf-8').read()
        h = h.replace('"dateModified": "2026-11-08"', '"dateModified": "%s"' % B.MODIFIED)
        h = re.sub(r'datetime="[0-9-]+">[^<]*</time>', 'datetime="%s">%s</time>' % (B.MODIFIED, B.TODAY_IT), h)
        open(p, 'w', encoding='utf-8').write(h)
    B.update_index()


if __name__ == '__main__':
    main()
