# AGENTS.md

Istruzioni per le AI che modificano il sito Adripedia. Valgono per tutto il
repository, salvo istruzioni più specifiche date dal committente nella
conversazione corrente.

## Scopo e gerarchia

Adripedia è una wiki personale statica: guide pratiche su AI, Linux,
container, Kubernetes e OpenCode. La gerarchia è **area → sezione → pagina**:

- area: `informatica/`, `opencode/`, `link/`;
- sezione: una sottocartella dell'area, per esempio `informatica/linux/`;
- pagina: un file `.html` dentro l'area o la sezione.

La home `index.html` sta alla radice. Ogni sezione ha un `index.html` di
panoramica.

## Stack e vincoli

- HTML, CSS e JavaScript vanilla. GitHub Pages, nessun build, nessuna
  dipendenza, nessun `package.json` necessario.
- Il sito deve funzionare aprendo i file da `file://`: niente `fetch`, niente
  ES modules, niente service worker, niente percorsi assoluti.
- Non toccare `CNAME`, DNS o GTM senza chiedere.
- Non modificare CSS e JS per risolvere un problema di contenuto.

## Struttura e riferimenti

- `assets/js/site.js` contiene `NAV`, l'elenco unico della navigazione. Il menu
  laterale, i sottomenu e l'evidenziazione della pagina corrente derivano da lì.
- `README.md` è il riferimento delle convenzioni del repository.
- `docs/superpowers/` conserva design e piani approvati. Se il codice e un
  documento approvato divergono, segnalalo invece di scegliere in silenzio.
- Ogni pagina dichiara `data-root` e `data-page` sul `<body>`; `data-page` deve
  corrispondere al percorso relativo del file.

## Aggiungere una pagina

1. Copia lo scheletro di una pagina esistente della stessa area, così restano
   header, sidebar, topbar, footer e script.
2. Aggiorna `data-page` con il percorso relativo del nuovo file e lascia
   `data-root` coerente con la profondità.
3. Aggiungi la voce nella posizione giusta dentro `NAV`, in
   `assets/js/site.js`. Se la pagina appartiene a una sezione esistente,
   aggiungila al suo array `children`.
4. Se l'area o la sezione ha una griglia di card nella panoramica, aggiungi o
   aggiorna la card.
5. Scrivi un `<title>` specifico e unico; nelle pagine interne termina con
   `— Adripedia`. Scrivi una `<meta name="description">` unica, in italiano,
   tra 145 e 160 caratteri decodificati, centrata sul tema della pagina.
6. Aggiungi `<link rel="canonical" href="...">` subito dopo la description,
   usando il dominio nudo `https://adripedia.it/`:
   - home: `https://adripedia.it/`;
   - `index.html` di una cartella: URL della cartella con la barra finale;
   - pagina foglia: `https://adripedia.it/<percorso>.html`.
   Mai `www`, mai `rinino.github.io`, mai `/index.html` nel canonical.
7. Aggiungi lo stesso URL a `sitemap.xml`, con `<lastmod>` preso dall'ultimo
   commit reale della pagina (`git log -1 --format=%ad --date=short -- <file>`),
   non dalla data odierna. Lo stesso vale quando modifichi una pagina esistente:
   aggiorna il suo `<lastmod>`.
8. Controlla il diff e verifica che siano cambiati solo i punti previsti.
9. Se la pagina ha un tab **Comandi**, aggiungi il blocco di ricerca descritto
   in [Ricerca nei comandi](#ricerca-nei-comandi).

## Aggiungere una sezione

1. Crea la cartella dentro l'area di appartenenza, con il suo `index.html`.
2. In `NAV`, aggiungi un oggetto con `text` e `children` sotto l'area giusta;
   la prima voce di `children` è la panoramica della sezione.
3. Aggiungi la card della sezione nella pagina di panoramica dell'area e, se
   serve, aggiorna i conteggi della home.
4. Applica alla pagina di panoramica e a tutte le pagine della sezione le
   regole SEO obbligatorie: titolo, description, canonical e voce nella
   `sitemap.xml`.
5. Aggiorna `README.md` se cambiano struttura, sezioni o conteggi.
6. Verifica i link interni, il menu laterale e la navigazione da `file://`.

## Ricerca nei comandi

Ogni pagina con un tab **Comandi** deve avere, all'inizio del pannello
`#comandi`, il blocco `.cmd-search` presente nelle altre sezioni:
`#cmd-search-input`, `#cmd-search-results` e `#cmd-search-hint`, con gli stessi
ruoli ARIA. Copialo da una pagina esistente e cambia solo il placeholder e il
testo del suggerimento.

- Il blocco deve stare dentro il pannello `#comandi`: `site.js` cerca prima
  `#comandi`, poi un eventuale `[data-cmd-search-scope]`.
- La ricerca indicizza le righe delle tabelle (prima cella con `<code>`) e ogni
  riga dei blocchi `<pre><code>`; scrivi quindi i comandi in quel formato.
- Gli ID devono restare univoci nella pagina e il pannello deve mantenere
  `role="tabpanel"` e `aria-labelledby`.
- Verifica con `html-check.py` e prova la ricerca da `file://`: deve filtrare i
  risultati, navigare con le frecce e portare al comando scelto.

## Aggiornare una pagina

1. Modifica il contenuto mantenendo struttura, classi e componenti esistenti.
2. Aggiorna la voce della pagina in `sitemap.xml`: `<lastmod>` deve contenere la
   data dell'ultimo commit reale della pagina, non la data odierna.
3. Se cambiano titolo, description o canonical, aggiorna i metadati e verifica
   che restino unici.
4. Se cambiano sezioni o pagine, aggiorna i conteggi della home e `README.md`.
5. Esegui i checker, controlla i link interni e rivedi `git status` e `git diff`.

## Privacy, cookie e consenso

Le pagine `privacy.html`, `cookie.html` e `contatti.html` stanno alla radice e
descrivono il sito, non un'area. Vanno aggiornate insieme a ogni nuovo servizio
o nuova finalità.

- Titolare: **Adriano Abbruzzese / Adripedia**. Contatto:
  **contatti@adripedia.it**.
- Non inserire script di Google Tag Manager, Google Analytics o Google AdSense
  direttamente. Usa uno script inerte
  `<script type="text/plain" data-consent="analytics"
  data-consent-src="https://..."></script>` e lascia che `consent.js` lo
  attivi. Per GTM, che può contenere analisi e pubblicità, usa
  `data-consent-any="analytics advertising"`.
- Il banner deve mantenere **Accetta tutti**, **Rifiuta** e **Preferenze**;
  analisi e pubblicità sono categorie separate. La scelta sta in
  `localStorage` con la chiave `adripedia-consent-v1`.
- `consent.js` è caricato da `site.js`: non duplicare banner, preferenze o
  logica di attivazione nelle pagine.
- Revocare una categoria ricarica la pagina per fermare gli script già
  attivi: non rimuovere questo comportamento.
- Quando cambi servizi, cookie o finalità, aggiorna insieme Privacy Policy,
  Cookie Policy e testo del banner; verifica che **Rifiuta** non produca
  richieste a Google.

## Pagine troubleshooting

Le sezioni con errori ricorrenti hanno una pagina `troubleshooting.html` accanto
a `index.html`; la prima è `informatica/docker/troubleshooting.html`.

1. Un caso per `<h2>`, con il messaggio d'errore nel titolo: si deve trovare con
   Ctrl+F e con i motori di ricerca.
2. Dentro il caso l'ordine è fisso: Sintomo, Causa, Diagnosi, Soluzione,
   Verifica, Varianti. I comandi vanno in `<pre><code>`.
3. In testa alla pagina: casella di ricerca, comandi di raccolta informazioni,
   tabella di primo soccorso e indice dei casi con anchor. Il `<main>` porta
   `data-cmd-search-scope`, la tabella di primo soccorso `data-cmd-table` e i
   messaggi letterali stanno in `<code>`, così la ricerca li trova.
4. Aggiungi la voce in `NAV` dopo **Comandi** e aggiorna la card della sezione
   in `informatica/index.html`.
5. Le tabelle rapide e gli elenchi "Problemi comuni" delle pagine esistenti
   rimandano alla pagina completa, senza duplicarne il contenuto.
6. Vale tutto il SEO obbligatorio, compresi sitemap e conteggi della home.

## SEO obbligatorio

Ogni pagina pubblicata deve avere:

- un `<title>` specifico e unico;
- una `<meta name="description">` unica, italiana, tra 145 e 160 caratteri
  decodificati;
- un `<link rel="canonical">` assoluto sul dominio nudo, secondo la formula
  sopra;
- una voce corrispondente in `sitemap.xml`.

Non aggiungere script per generare i metadati, non aggiungere meta keywords e
non cambiare l'host dei canonical senza approvazione esplicita.

## Stile e accessibilità

- Testi in italiano; usa entità HTML per accenti e caratteri speciali quando
  il resto del file lo fa già.
- Skip link, un solo `<h1>` per pagina, `alt` sulle immagini, intestazioni di
  tabella con `<th>`, ID univoci.
- Nessun `href` vuoto, nessun `&nbsp;` usato come spaziatura di layout.
- Riutilizza le classi e i componenti esistenti invece di introdurne di nuovi.

## Contenuti

- Preferisci fonti ufficiali e link stabili.
- Ogni numero o versione va dato con contesto e data; aggiorna le versioni
  documentate solo quando ne hai verificato la fondatezza.
- Tono leggero ma professionale, senza enfasi pubblicitaria.

## Validazione prima di dire "fatto"

- Esegui i checker esterni in `C:\Users\Adr\AppData\Local\Temp\opencode\`:
  `seo-check.ps1` per il controllo completo e `seo-check-subset.ps1` per il
  sottoinsieme di pagine toccate.
- Controlla link e anchor interni.
- La home dichiara il numero corrente di sezioni e pagine: aggiornalo quando
  aggiungi o rimuovi pagine, insieme alla data dell'ultimo aggiornamento.
- Controlla `git status` e il `git diff` prima di concludere.

## Git e dominio

- I commit locali sono consentiti; il push solo su richiesta esplicita del
  committente.
- Non toccare `CNAME`, DNS o GTM senza chiedere.
- Non riscrivere la storia, non fare rebase o force push su rami condivisi.

## Comportamento

- Leggi i file prima di modificarli.
- Non buttare via lavoro esistente: se un file è cambiato rispetto a quanto
  ricordi, trattalo come lavoro del committente e verifica prima di
  sovrascrivere.
- Mantieni design e piano allineati al codice.
- Segnala le decisioni prese senza aver chiesto, con una riga sul perché.
- Rispondi solo con il resoconto finale: non raccontare i passaggi intermedi,
  gli strumenti usati o i tentativi scartati. Il dettaglio va nel riassunto
  finale, non nel dialogo.
