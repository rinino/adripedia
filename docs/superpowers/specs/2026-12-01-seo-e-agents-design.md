# SEO e AGENTS.md — documento di design

**Data:** 1 dicembre 2026
**Stato:** completo, in attesa di approvazione
**Ambito:** tutte le 35 pagine HTML, radice del sito, `AGENTS.md`
**Punto di partenza:** sito statico GitHub Pages su `https://adripedia.it`, pubblicato e raggiungibile.

---

## 1. Intento

Il sito ha contenuti solidi ma quasi nessun segnale tecnico per i motori di ricerca: mancano canonical, sitemap e robots, e le meta description sono elenchi di contenuti scritti in modo uniforme. Il dominio è stato collegato da poco e Google non risulta ancora aver indicizzato le pagine.

L'obiettivo è rendere ogni pagina riconoscibile e distinguibile: una descrizione scritta per quella pagina, un indirizzo canonico dichiarato, una mappa del sito che elenca tutto. Accanto a questo, serve un `AGENTS.md` che fissi le regole con cui le AI devono lavorare sul repository, così le prossime modifiche non disfanno questo lavoro.

## 2. Contesto rilevato

- DNS: `adripedia.it` ha quattro record A verso GitHub Pages; `www` è un CNAME a `rinino.github.io`. Google DNS e Cloudflare restituiscono la stessa risposta: la distribuzione è completata.
- HTTP: `http://` → 301 a `https://`; `www` → 301 al dominio nudo; certificato valido, home 200.
- TXT: solo SPF. Nessun `google-site-verification`, nessun file di verifica nel repo: Search Console non risulta collegata.
- Ricerca pubblica `site:adripedia.it`: nessun risultato. Non è un dato definitivo, ma è coerente con un dominio appena attivo.
- Audit delle 35 pagine: tutte hanno `lang="it"`, un solo `<h1>`, `title`, meta description e `alt` sulle immagini. Zero canonical, zero Open Graph, zero JSON-LD, zero meta `keywords`. `robots.txt` e `sitemap.xml` rispondono 404.
- GTM è presente solo nella home. Non si modifica in questo progetto.

## 3. Obiettivi

1. Riscrivere `title` e meta description di tutte le 35 pagine, con descrizioni specifiche e orientate alle ricerche plausibili per ogni contenuto.
2. Aggiungere un `<link rel="canonical">` assoluto in ogni pagina.
3. Creare `sitemap.xml` con le 35 pagine e `robots.txt` che lo segnali.
4. Creare `AGENTS.md` con le regole di sviluppo per le AI.
5. Lasciare intatti contenuti, navigazione, stili, JavaScript, GTM e DNS.

## 4. Non obiettivi

- Niente JSON-LD, script aggiuntivi o meta `keywords` (non usato da Google).
- Niente Open Graph o Twitter card in questa fase.
- Niente modifiche a `CNAME`, DNS, Search Console o GTM.
- Niente riscrittura dei corpi delle pagine, dei titoli `<h1>` o dei footer.
- Niente nuove dipendenze, build step o file JavaScript.
- Niente commit o push: il repository usa già questa regola e non è stata richiesta.

## 5. Anti-obiettivi

Il progetto fallisce se produce:

- descrizioni intercambiabili, con elenchi di argomenti al posto di frasi che rispondano a una ricerca;
- canonical che puntano a `www`, a `rinino.github.io` o a URL con `/index.html`;
- una sitemap con URL che non rispondono 200 o con `lastmod` uguale a oggi per tutte le pagine;
- un `AGENTS.md` generico che non dica come aggiungere una pagina, cosa validare e cosa non toccare;
- modifiche a contenuti tecnici, versioni documentate o date delle fonti.

## 6. Vincoli

- Sito statico, deve funzionare da `file://`: niente `fetch`, ES modules, service worker.
- HTML, CSS e JavaScript esistenti; entità HTML per accenti e virgolette come nel resto del sito.
- Italiano, tono leggero ma professionale.
- Ogni URL pubblicato risponde 200 anche senza `/index.html` (verificato per le pagine a cartella).
- Validazione con strumenti fuori dal repository: `C:\Users\Adr\AppData\Local\Temp\opencode\seo-audit.ps1` e comandi `curl`/PowerShell, senza aggiungere file al sito.

## 7. Decisioni prese (mie, da verificare in lettura)

- **URL canonico:** `https://adripedia.it/` per la home; `https://adripedia.it/<cartella>/` per le pagine `index.html` delle sottocartelle; `https://adripedia.it/<percorso>.html` per le pagine foglia. Niente `/index.html` nei canonical.
- **Titoli:** riscritti dove troppo generici, mantenendo il suffisso `— Adripedia` e restando indicativamente sotto i 60 caratteri.
- **Descrizioni:** 145–160 caratteri, un tema concreto all'inizio, 2–3 termini di ricerca naturali, nessun ripetersi di elenchi. Ogni pagina ha testo diverso dalle altre.
- **`lastmod` nella sitemap:** data dell'ultimo commit che ha toccato il contenuto della pagina *prima* di questo intervento, ricavata con `git log -1 --format=%ad --date=short -- <file>`; se non disponibile, omettere `<lastmod>` per quella pagina. Non usare la data odierna.
- **`robots.txt`:** solo `User-agent: *`, `Allow: /` e la riga `Sitemap:`. Nessun `Disallow`: bloccare `assets/` impedirebbe a Google di vedere CSS e immagini.
- **Pagina segnaposto** `opencode/installazione/linux.html`: resta indicizzabile e la descrizione dichiara che è in preparazione. Nessun `noindex` in questa fase.
- **`AGENTS.md`:** file unico alla radice, in italiano, scritto come istruzioni operative e non come resume del progetto.

## 8. Standard dell'head

Ogni pagina conserva il proprio head attuale e ottiene una sola riga nuova, subito dopo la meta description:

```html
<title>Titolo specifico — Adripedia</title>
<meta name="description" content="Descrizione specifica della pagina.">
<link rel="canonical" href="https://adripedia.it/percorso/pagina.html">
```

La home usa `href="https://adripedia.it/"`. Le pagine `index.html` dentro una cartella usano l'URL della cartella con la barra finale. Il resto dell'head resta invariato.

## 9. Inventario delle pagine

La tabella fissa il tema di ogni descrizione. Il testo esatto va scritto in fase di implementazione, rispettando la sezione 7.

| File | Tema della descrizione |
|---|---|
| `index.html` | Wiki personale di guide pratiche su AI, Linux, container, Kubernetes e OpenCode |
| `informatica/index.html` | Panoramica dell'area informatica e delle sue dodici sezioni |
| `informatica/ai/index.html` | Introduzione all'AI: modelli, prompt, agenti, glossario cercabile |
| `informatica/ai/modelli.html` | Scelta dei modelli, parametri, routing, cascate e valutazione |
| `informatica/ai/prompt.html` | Prompt, contesto, pattern, prompt injection e comandi riutilizzabili |
| `informatica/ai/skill.html` | Creare e testare skill, standard Agent Skills e framework di metodo |
| `informatica/ai/mcp.html` | Server MCP: architettura, tool, sicurezza e distribuzione |
| `informatica/ai/agenti.html` | Agenti e orchestrazione: pattern, gerarchie, costi e affidabilità |
| `informatica/ai/laboratorio.html` | Otto esercizi pratici su modelli, prompt, MCP, agenti e valutazione |
| `informatica/linux/index.html` | Storia di Linux, kernel, famiglie di distribuzioni e criteri di scelta |
| `informatica/linux/installazione.html` | Installazione di Mint e Kali da terminale: ISO, USB, partizioni, preseed |
| `informatica/linux/kernel.html` | Versioni del kernel, moduli, parametri, initramfs, DKMS e diagnostica |
| `informatica/linux/filesystem.html` | FHS, inode, permessi, ACL, mount ed ext4, XFS, Btrfs, overlayfs |
| `informatica/linux/processi.html` | fork ed exec, segnali, scheduler, cgroup v2, namespace e OOM killer |
| `informatica/linux/systemd.html` | Unità, service, timer, socket, journald, boot e hardening |
| `informatica/linux/vi-vim.html` | Modalità, operatori, registri, regex, macro e configurazione di Vim |
| `informatica/git/index.html` | Concetti, installazione, comandi, esempi e ricette Git |
| `informatica/docker/index.html` | Docker: installazione, comandi, reti, processi e permessi |
| `informatica/podman/index.html` | Podman: installazione, comandi, Quadlet, rootless e confronto con Docker |
| `informatica/buildah/index.html` | Buildah: comandi, Containerfile, cache, processi e immagini OCI |
| `informatica/kubernetes/index.html` | Kubernetes: architettura, installazione, kubectl, reti, storage e CKA |
| `informatica/java-kubernetes/index.html` | Java e Spring Boot su Kubernetes: JVM, memoria, GC, probe e diagnostica |
| `informatica/k3s/index.html` | k3s: architettura, installazione, comandi, datastore, rete e sicurezza |
| `informatica/k9s/index.html` | k9s: terminale interattivo per Kubernetes, installazione e comandi |
| `informatica/wsl/index.html` | WSL: installazione su Windows, distribuzioni, configurazione e comandi |
| `opencode/index.html` | OpenCode: installazione, configurazione, agenti, comandi e FAQ |
| `opencode/installazione/windows.html` | Installazione di OpenCode su Windows e prima configurazione |
| `opencode/installazione/linux.html` | Installazione di OpenCode su Linux, pagina in preparazione |
| `opencode/agenti.html` | Agenti Build e Plan di OpenCode, permessi e configurazione |
| `opencode/configurazione.html` | Configurazione di OpenCode: file, modelli, permessi e opzioni |
| `opencode/scorciatoie.html` | Scorciatoie da tastiera di OpenCode e keybind personalizzati |
| `opencode/comandi-cli.html` | Comandi CLI di OpenCode con esempi e opzioni |
| `opencode/comandi-slash.html` | Comandi slash di OpenCode dentro la sessione |
| `opencode/faq.html` | FAQ e problemi comuni di OpenCode con soluzioni |
| `link/index.html` | Raccolta di link scelti a documentazione, strumenti e risorse |

## 10. `sitemap.xml` e `robots.txt`

`sitemap.xml` alla radice, con dichiarazione XML, `<urlset>` namespace standard e 35 `<url>`. Ogni blocco usa lo stesso URL del canonical e, dove disponibile, la data ricavata per la sezione 7. Nessuna priorità o frequency: non sono segnali utili.

`robots.txt` alla radice, testo semplice:

```text
User-agent: *
Allow: /

Sitemap: https://adripedia.it/sitemap.xml
```

## 11. `AGENTS.md`

File alla radice. Contenuto richiesto, in italiano e in forma operativa:

- **Scopo del sito:** wiki personale statica, gerarchia area → sezione → pagina.
- **Stack e vincoli:** HTML/CSS/JS vanilla, GitHub Pages, nessun build, nessuna dipendenza, funziona da `file://`, niente `fetch`/ES modules/service worker.
- **Struttura:** `NAV` in `assets/js/site.js` è l'elenco unico della navigazione; README è il riferimento delle convenzioni; `docs/superpowers/` conserva design e piani.
- **Aggiungere una pagina:** copiare lo scheletro esistente, aggiornare `data-page`, aggiungere la voce a `NAV`, aggiornare l'eventuale card di panoramica, aggiungere titolo, descrizione e canonical, aggiungere l'URL alla sitemap.
- **Aggiungere una sezione:** creare la cartella dentro l'area con il suo `index.html`, aggiungere un oggetto con `children` dentro `NAV` sotto l'area di appartenenza, aggiungere la card nella panoramica dell'area, applicare alla nuova pagina le regole SEO obbligatorie e la voce nella sitemap, aggiornare README e i conteggi della home se i numeri cambiano.
- **SEO obbligatorio:** ogni pagina ha titolo specifico, meta description unica, canonical assolito sul dominio nudo, voce nella sitemap; niente script per i metadati, niente meta keywords.
- **Stile e accessibilità:** italiano, entità HTML per accenti, skip link, un solo `<h1>`, `alt` sulle immagini, intestazioni di tabella, ID univoci, nessun `href` vuoto o `&nbsp;`, riutilizzare le classi esistenti.
- **Contenuti:** fonti ufficiali, numeri con contesto e data, versioni documentate aggiornate con cura, tono leggero ma professionale.
- **Validazione prima di dire "fatto":** eseguire i checker esterni in `C:\Users\Adr\AppData\Local\Temp\opencode\`, controllare link e anchor, verificare che la home resti a 35 pagine finché non ne vengono aggiunte, controllare il `git diff`.
- **Git e dominio:** nessun commit o push senza richiesta esplicita; non toccare `CNAME`, DNS o GTM senza chiedere; non cambiare l'host dei canonical senza approvazione.
- **Comportamento:** leggere i file prima di modificarli, non buttare via lavoro esistente, mantenere design e piano allineati al codice, segnalare le decisioni prese senza aver chiesto.

## 12. Validazione finale

- 35 `<link rel="canonical">`, uno per pagina, tutti unici e che inizino con `https://adripedia.it/`, nessuno con `/index.html`.
- 35 descrizioni e 35 titoli, tutti diversi tra loro; lunghezza delle descrizioni nell'intervallo scelto.
- `sitemap.xml` ben formato, 35 URL, ognuno risponde 200; `robots.txt` servito con la riga `Sitemap:`.
- `git status` mostra solo le pagine modificate, `sitemap.xml`, `robots.txt`, `AGENTS.md` e questo documento di design.
- Nessuna modifica a `assets/`, `CNAME`, GTM o corpi dei `<main>`.

## 13. Cosa resta al builder

Il testo esatto delle 35 descrizioni e dei titoli, la data di `lastmod` di ciascun file e la stesura finale di `AGENTS.md` sono lasciate al builder, purché rispettino tema, lunghezza e regole qui sopra.
