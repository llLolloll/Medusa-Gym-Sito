# Coda SEO di medusagym.it

In ordine di contatti attesi per ora di lavoro. Si prende sempre la prima voce non bloccata.
Aggiornata il 5/12/2026.

## In attesa di Lorenzo

1. **Prezzi e abbonamenti sulla stessa ricerca.** `prezzi.html` non è indicizzata e somiglia per metà
   ad `abbonamenti.html`, che Google usa già per "medusa gym prezzi". Due strade:
   a) unire: `prezzi.html` in redirect 301 su `abbonamenti.html#prezzi` (la pagina non ha traffico);
   b) tenerle tutte e due e dare a `prezzi.html` qualcosa che l'altra non ha (es. cosa cambia tra
      mensile, semestrale e annuale, come funzionano le rate), con i fatti che dà Lorenzo.
   Serve la sua scelta prima di toccare.
2. **Concorrenti**: confermare la lista proposta il 5/12 (vedi `concorrenti/LEGGIMI.md`).
3. **`priceRange "€€"` nei dati strutturati della home**: tenerlo o toglierlo.

## Da fare

1. **Pagina per "palestra Cinecittà".** La palestra è nel quadrante di Cinecittà ma la home esce in
   posizione 37 per le ricerche con "cinecittà"; esce `palestra-cinecitta-due.html` (posizione
   10-13), che parla del centro commerciale. Nella ricerca di Lorenzo Medusa è quarta, ma nella
   panoramica AI di Google non c'è (ci sono Passion Fitness, Palestre Cinecittà Due, The Cave
   CrossFit, Anytime Fitness Tuscolana). Valutare una pagina "Palestra a Cinecittà" o rinforzare la
   home: prima leggere i primi cinque risultati.
2. **Ricerche "vicino a me" su boxe e kickboxing in posizione 13-22** (kick boxing vicino a me 15,7;
   palestra boxe vicino a me 13,1; corsi di boxe vicino a me 22,2). Le pagine corso prendono poche
   impressioni: per "boxe" la pagina pugilato non compare mai, escono home e guida. Rinforzare
   primo paragrafo e H2 delle pagine corso con "corso di boxe a Roma Cinecittà" e simili.
3. **Ginnastica posturale**: guida "a cosa serve" in posizione 26-30, corso in 10-13 ("ginnastica
   posturale ats" 12,6). I primi risultati per "ginnastica posturale Roma" sono centri di
   fisioterapia con titolo "Ginnastica posturale a Roma". Rivedere title del corso e chiedere a
   Gildo un contenuto che solo lui può dare (es. come si svolge la valutazione iniziale).
4. **Guida boxe o kickboxing**: 1.455 impressioni in posizione 7 e solo 3 clic. Probabile risposta
   già data dalla panoramica AI: controllare la ricerca e provare un title con una promessa che la
   panoramica non dà (es. la tabella a confronto, la prova di entrambe).
5. **Controllo URL una per una** delle 63 pagine della sitemap (oggi verificate solo `prezzi.html` e `pugilato-dopo-i-40-anni.html`, non indicizzate).
6. `galleria.html` in `llms.txt`.
7. Vecchio indirizzo `/staff/.../28654-sergio-civitella.html` (404): redirect a `istruttori.html`.
8. Primo giro di `domande-ai.md` su ChatGPT, Gemini, Perplexity e Claude.
9. Lista directory e portali con il testo pronto (dopo il giro delle domande AI).

## Fatto

- 5/12/2026: link tra corsi e guide, snippet guida functional, snippet pagina Tuscolana,
  description di `prezzi.html` (PR `seo-primo-giro-0512`).
