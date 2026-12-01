# SEO e AGENTS.md — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Obiettivo:** aggiungere canonical, sitemap, robots, descrizioni riscritte e `AGENTS.md` alle 35 pagine statiche di Adripedia, senza toccare contenuti, stili, JavaScript, GTM o DNS.

**Architettura:** interventi solo nell'`<head>` di ogni HTML più tre file alla radice (`sitemap.xml`, `robots.txt`, `AGENTS.md`). Un checker PowerShell esterno al repository verifica canonical, lunghezza e unicità delle descrizioni, sitemap, robots e AGENTS dopo ogni task.

**Stack:** HTML statico, CSS e JavaScript esistenti. PowerShell solo per la validazione, fuori dal repository.

**Spec:** `docs/superpowers/specs/2026-12-01-seo-e-agents-design.md` (le sezioni §7–§11 contengono le decisioni vincolanti).

## Vincoli globali

- **35 pagine HTML** esatte: nessuna pagina nuova, nessuna pagina rimossa.
- **Canonical:** `https://adripedia.it/` per `index.html`; `https://adripedia.it/<cartella>/` per ogni `.../index.html`; `https://adripedia.it/<percorso>.html` per le pagine foglia. Mai `www`, mai `rinino.github.io`, mai `/index.html`.
- **Description:** 145–160 caratteri dopo la decodifica delle entità HTML, italiane, uniche, con un tema concreto e 2–3 termini di ricerca naturali.
- **Title:** unici, specifici, con suffisso `— Adripedia` (la home può iniziare con `Adripedia —`).
- **Niente** JSON-LD, script, meta keywords, Open Graph, Twitter card.
- **Niente modifiche** a `<main>`, `<body>`, CSS, `assets/js/site.js`, `CNAME`, GTM, DNS, README.
- **Commit locali sì, push no.** Il committente ha chiesto commit in locale e farà push da sé.
- **Validazione:** script in `C:\Users\Adr\AppData\Local\Temp\opencode\`, mai dentro il repository.
- **`lastmod`:** data dell'ultimo commit precedente a questo intervento, catturata nel Task 1; mai la data odierna.

## Review Focus

1. Canonical che puntano a `www`, a `rinino.github.io` o includono `/index.html` → il checker del Task 1 li rifiuta in ogni task.
2. Description duplicate o fuori dai 145–160 caratteri → il checker confronta tutte le pagine e misura il testo decodificato.
3. Sitemap con URL mancanti, URL inattesi o `lastmod` di oggi → il Task 7 confronta l'insieme degli URL con i canonical e rifiuta la data odierna.
4. Modifiche fuori dall'`<head>` → il Task 9 ispeziona `git diff -U0` e accetta solo righe di title, description e canonical.
5. `AGENTS.md` senza le regole per pagine e sezioni → il checker cerca le stringhe obbligatorie nel Task 8.

---

### Task 1: Banco di prova e fotografia dei `lastmod`

**Files:**
- Create: `C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
- Create: `C:\Users\Adr\AppData\Local\Temp\opencode\seo-lastmod.csv`
- Modify: nessun file del repository

**Interfaces:**
- Consumes: niente.
- Produces: comando `seo-check.ps1` che esce 0 solo con 35 pagine, canonical validi, description valide, sitemap, robots e AGENTS a posto; CSV `pagina<TAB>data` usato dal Task 7.

- [ ] **Step 1: Scrivere il checker**

Creare `C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1` con questo contenuto:

```powershell
param([string]$Root = 'C:\WS\adripedia')
$ErrorActionPreference = 'Stop'
$errors = New-Object System.Collections.Generic.List[string]

$pages = Get-ChildItem -LiteralPath $Root -Filter *.html -Recurse -File |
  Where-Object { $_.FullName -notmatch '\\docs\\' } | Sort-Object FullName
if ($pages.Count -ne 35) { $errors.Add("Pagine trovate: $($pages.Count), attese 35") }

$titles = @{}; $descs = @{}; $canonicals = @{}
foreach ($p in $pages) {
  $rel = $p.FullName.Substring($Root.Length + 1).Replace('\','/')
  $raw = Get-Content -Raw -Encoding UTF8 -LiteralPath $p.FullName
  $head = [regex]::Match($raw, '(?s)<head>.*?</head>').Value
  $title = [regex]::Match($head, '(?s)<title>(.*?)</title>').Groups[1].Value.Trim()
  $descRaw = [regex]::Match($head, '(?i)<meta\s+name=["'']description["'']\s+content="([^"]*)"').Groups[1].Value
  $desc = [System.Net.WebUtility]::HtmlDecode($descRaw)
  $can = [regex]::Match($head, '(?i)<link\s+rel=["'']canonical["'']\s+href="([^"]+)"').Groups[1].Value

  if (-not $title) { $errors.Add("$rel : title mancante") }
  elseif ($rel -ne 'index.html' -and $title -notmatch '— Adripedia$') { $errors.Add("$rel : title senza suffisso — Adripedia") }
  if (-not $desc) { $errors.Add("$rel : description mancante") }
  elseif ($desc.Length -lt 145 -or $desc.Length -gt 160) { $errors.Add("$rel : description $($desc.Length) caratteri") }

  if (-not $can) { $errors.Add("$rel : canonical mancante") }
  else {
    $expected = if ($rel -eq 'index.html') { 'https://adripedia.it/' }
      elseif ($rel -match '/index\.html$') { 'https://adripedia.it/' + ($rel -replace '/index\.html$','') + '/' }
      else { 'https://adripedia.it/' + $rel }
    if ($can -ne $expected) { $errors.Add("$rel : canonical $can, atteso $expected") }
    if ($can -match '/index\.html$') { $errors.Add("$rel : canonical contiene /index.html") }
    if ($canonicals.ContainsKey($can)) { $errors.Add("$rel : canonical duplicato") } else { $canonicals[$can] = $true }
  }

  if ($title) { if ($titles.ContainsKey($title)) { $errors.Add("$rel : title duplicato") } else { $titles[$title] = $true } }
  if ($desc) { if ($descs.ContainsKey($desc)) { $errors.Add("$rel : description duplicata") } else { $descs[$desc] = $true } }
}

$robotsPath = Join-Path $Root 'robots.txt'
if (-not (Test-Path -LiteralPath $robotsPath)) { $errors.Add('robots.txt mancante') }
else {
  $robots = Get-Content -Raw -Encoding UTF8 -LiteralPath $robotsPath
  if ($robots -notmatch '(?m)^User-agent:\s*\*') { $errors.Add('robots.txt: User-agent * mancante') }
  if ($robots -notmatch '(?m)^Allow:\s*/') { $errors.Add('robots.txt: Allow / mancante') }
  if ($robots -notmatch '(?m)^Sitemap:\s*https://adripedia\.it/sitemap\.xml') { $errors.Add('robots.txt: Sitemap mancante') }
}

$sitemapPath = Join-Path $Root 'sitemap.xml'
if (-not (Test-Path -LiteralPath $sitemapPath)) { $errors.Add('sitemap.xml mancante') }
else {
  try { [xml]$xml = Get-Content -Raw -Encoding UTF8 -LiteralPath $sitemapPath } catch { $errors.Add('sitemap.xml non valido'); $xml = $null }
  if ($xml) {
    $urlNodes = @($xml.SelectNodes("//*[local-name()='url']"))
    $urls = @($urlNodes | ForEach-Object { $_.SelectSingleNode("*[local-name()='loc']").InnerText })
    if ($urls.Count -ne 35) { $errors.Add("sitemap: $($urls.Count) URL, attese 35") }
    $missing = @($canonicals.Keys | Where-Object { $urls -notcontains $_ })
    if ($missing.Count) { $errors.Add("sitemap: URL mancanti: $($missing -join ', ')") }
    $extra = @($urls | Where-Object { -not $canonicals.ContainsKey($_) })
    if ($extra.Count) { $errors.Add("sitemap: URL inattesi: $($extra -join ', ')") }
    foreach ($node in $urlNodes) {
      $loc = $node.SelectSingleNode("*[local-name()='loc']").InnerText
      $lm = $node.SelectSingleNode("*[local-name()='lastmod']")
      if ($lm) {
        $d = [datetime]::MinValue
        if (-not [datetime]::TryParseExact($lm.InnerText, 'yyyy-MM-dd', $null, 'None', [ref]$d)) {
          $errors.Add("sitemap: lastmod non valido per $loc")
        } elseif ($lm.InnerText -eq (Get-Date -Format 'yyyy-MM-dd')) {
          $errors.Add("sitemap: lastmod di oggi per $loc")
        }
      }
    }
  }
}

$agentsPath = Join-Path $Root 'AGENTS.md'
if (-not (Test-Path -LiteralPath $agentsPath)) { $errors.Add('AGENTS.md mancante') }
else {
  $agents = Get-Content -Raw -Encoding UTF8 -LiteralPath $agentsPath
  foreach ($needle in @('Aggiungere una pagina','Aggiungere una sezione','canonical','sitemap','file://','commit')) {
    if ($agents -notmatch [regex]::Escape($needle)) { $errors.Add("AGENTS.md: manca '$needle'") }
  }
}

if ($errors.Count) { $errors | ForEach-Object { "FAIL $_" }; exit 1 }
"PASS: 35 pagine, canonical, sitemap, robots e AGENTS.md a posto."
exit 0
```

- [ ] **Step 2: Catturare i `lastmod` prima di qualsiasi modifica**

Eseguire da PowerShell:

```powershell
$root = 'C:\WS\adripedia'
$out = 'C:\Users\Adr\AppData\Local\Temp\opencode\seo-lastmod.csv'
$rows = Get-ChildItem -LiteralPath $root -Filter *.html -Recurse -File |
  Where-Object { $_.FullName -notmatch '\\docs\\' } | Sort-Object FullName |
  ForEach-Object {
    $rel = $_.FullName.Substring($root.Length + 1).Replace('\','/')
    $d = (git -C $root log -1 --format=%ad --date=short -- $rel) 2>$null
    if (-not $d) { $d = '' }
    "$rel`t$d"
  }
$rows | Set-Content -LiteralPath $out -Encoding UTF8
Get-Content -LiteralPath $out
```

Atteso: 35 righe `pagina<TAB>data`, con date reali per le pagine già committate e campo vuoto per le altre.

- [ ] **Step 3: Eseguire il checker sul sito attuale**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: FAIL con 35 canonical mancanti, `sitemap.xml mancante`, `robots.txt mancante`, `AGENTS.md mancante` e description fuori misura dove presenti.

- [ ] **Step 4: Verificare che il repository sia intatto**

Run: `git status --short`
Expected: nessun output.

---

### Task 2: Home e area Informatica

**Files:**
- Modify: `index.html`
- Modify: `informatica/index.html`

**Interfaces:**
- Consumes: formula del canonical (§8 dello spec) e checker del Task 1.
- Produces: canonical `https://adripedia.it/` e `https://adripedia.it/informatica/`.

- [ ] **Step 1: Riscrivere i due head**

Per ogni file, mantenere `charset`, `viewport`, CSS, icona e theme-color. Riscrivere `<title>` e `<meta name="description">` secondo il tema dello spec §9, poi inserire subito dopo la description:

```html
<link rel="canonical" href="https://adripedia.it/">
```

Per `informatica/index.html` usare `https://adripedia.it/informatica/`.

- [ ] **Step 2: Controllare le due pagine**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun `FAIL` che inizi con `index.html :` o `informatica/index.html :`; restano i FAIL delle pagine non ancora fatte, della sitemap, di robots e di AGENTS.

- [ ] **Step 3: Controllare il diff**

Run: `git diff -U0 -- index.html informatica/index.html`
Expected: solo righe `<title>`, `<meta name="description">` e `<link rel="canonical">` modificate o aggiunte.

- [ ] **Step 4: Commit locale**

```bash
git add index.html informatica/index.html
git commit -m "seo: canonical e descrizioni per home e area Informatica"
```

---

### Task 3: Sezione AI

**Files:**
- Modify: `informatica/ai/index.html`
- Modify: `informatica/ai/modelli.html`
- Modify: `informatica/ai/prompt.html`
- Modify: `informatica/ai/skill.html`
- Modify: `informatica/ai/mcp.html`
- Modify: `informatica/ai/agenti.html`
- Modify: `informatica/ai/laboratorio.html`

**Interfaces:**
- Consumes: formula del canonical e checker.
- Produces: canonical `https://adripedia.it/informatica/ai/` per l'indice e `https://adripedia.it/informatica/ai/<file>.html` per le altre.

- [ ] **Step 1: Riscrivere i sette head**

Applicare lo stesso schema del Task 2. Titoli e description seguono i temi dello spec §9; la description dell'indice descrive l'introduzione e il glossario, non l'intera sezione.

- [ ] **Step 2: Controllare le sette pagine**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun FAIL che inizi con `informatica/ai/`.

- [ ] **Step 3: Controllare il diff**

Run: `git diff -U0 -- informatica/ai`
Expected: solo title, description e canonical.

- [ ] **Step 4: Commit locale**

```bash
git add informatica/ai
git commit -m "seo: canonical e descrizioni per la sezione AI"
```

---

### Task 4: Sezione Linux

**Files:**
- Modify: `informatica/linux/index.html`
- Modify: `informatica/linux/installazione.html`
- Modify: `informatica/linux/kernel.html`
- Modify: `informatica/linux/filesystem.html`
- Modify: `informatica/linux/processi.html`
- Modify: `informatica/linux/systemd.html`
- Modify: `informatica/linux/vi-vim.html`

**Interfaces:**
- Consumes: formula del canonical e checker.
- Produces: canonical `https://adripedia.it/informatica/linux/` per l'indice e `https://adripedia.it/informatica/linux/<file>.html` per le altre.

- [ ] **Step 1: Riscrivere i sette head**

Temi da §9. Ogni description deve distinguere la pagina dalle altre della stessa sezione: installazione, kernel, file system, processi, systemd e Vim non devono scambiarsi i termini.

- [ ] **Step 2: Controllare le sette pagine**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun FAIL che inizi con `informatica/linux/`.

- [ ] **Step 3: Controllare il diff**

Run: `git diff -U0 -- informatica/linux`
Expected: solo title, description e canonical.

- [ ] **Step 4: Commit locale**

```bash
git add informatica/linux
git commit -m "seo: canonical e descrizioni per la sezione Linux"
```

---

### Task 5: Sezioni container, Kubernetes e WSL

**Files:**
- Modify: `informatica/git/index.html`
- Modify: `informatica/docker/index.html`
- Modify: `informatica/podman/index.html`
- Modify: `informatica/buildah/index.html`
- Modify: `informatica/kubernetes/index.html`
- Modify: `informatica/java-kubernetes/index.html`
- Modify: `informatica/k3s/index.html`
- Modify: `informatica/k9s/index.html`
- Modify: `informatica/wsl/index.html`

**Interfaces:**
- Consumes: formula del canonical e checker.
- Produces: canonical `https://adripedia.it/informatica/<sezione>/` per ogni pagina.

- [ ] **Step 1: Riscrivere i nove head**

Temi da §9. Le description di Docker, Podman e Buildah devono dire cosa distingue ciascuno strumento, non ripetere “container”. Kubernetes e Java su Kubernetes devono restare distinti: orchestrazione contro runtime Java e Spring Boot.

- [ ] **Step 2: Controllare le nove pagine**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun FAIL che inizi con `informatica/git/`, `informatica/docker/`, `informatica/podman/`, `informatica/buildah/`, `informatica/kubernetes/`, `informatica/java-kubernetes/`, `informatica/k3s/`, `informatica/k9s/` o `informatica/wsl/`.

- [ ] **Step 3: Controllare il diff**

Run: `git diff -U0 -- informatica`
Expected: solo title, description e canonical nelle pagine elencate.

- [ ] **Step 4: Commit locale**

```bash
git add informatica
git commit -m "seo: canonical e descrizioni per container, Kubernetes e WSL"
```

---

### Task 6: OpenCode e area Link

**Files:**
- Modify: `opencode/index.html`
- Modify: `opencode/installazione/windows.html`
- Modify: `opencode/installazione/linux.html`
- Modify: `opencode/agenti.html`
- Modify: `opencode/configurazione.html`
- Modify: `opencode/scorciatoie.html`
- Modify: `opencode/comandi-cli.html`
- Modify: `opencode/comandi-slash.html`
- Modify: `opencode/faq.html`
- Modify: `link/index.html`

**Interfaces:**
- Consumes: formula del canonical e checker.
- Produces: canonical `https://adripedia.it/opencode/`, `https://adripedia.it/opencode/installazione/<file>.html`, `https://adripedia.it/opencode/<file>.html` e `https://adripedia.it/link/`.

- [ ] **Step 1: Riscrivere i dieci head**

Temi da §9. `opencode/installazione/linux.html` è un segnaposto: la description deve dirlo senza sembrare una pagina completa. La pagina Link descrive la selezione di risorse esterne, non l'intero sito.

- [ ] **Step 2: Controllare le dieci pagine**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun FAIL che inizi con `opencode/` o `link/`; restano solo sitemap, robots e AGENTS.

- [ ] **Step 3: Controllare il diff**

Run: `git diff -U0 -- opencode link`
Expected: solo title, description e canonical.

- [ ] **Step 4: Commit locale**

```bash
git add opencode link
git commit -m "seo: canonical e descrizioni per OpenCode e Link"
```

---

### Task 7: `sitemap.xml` e `robots.txt`

**Files:**
- Create: `sitemap.xml`
- Create: `robots.txt`

**Interfaces:**
- Consumes: canonical di tutte le pagine, CSV `seo-lastmod.csv` del Task 1.
- Produces: sitemap con 35 URL identici ai canonical e robots che la segnala.

- [ ] **Step 1: Creare `robots.txt`**

```text
User-agent: *
Allow: /

Sitemap: https://adripedia.it/sitemap.xml
```

- [ ] **Step 2: Creare `sitemap.xml`**

Dichiarazione XML, `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` e un `<url>` per pagina, nello stesso ordine dell'inventario dello spec §9. Ogni `<loc>` è il canonical esatto. Inserire `<lastmod>` solo se il CSV ha una data per quella pagina; formato `YYYY-MM-DD`. Non usare la data odierna.

- [ ] **Step 3: Validare la sitemap**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: nessun FAIL su `sitemap` o `robots`; resta solo `AGENTS.md mancante`.

- [ ] **Step 4: Verificare che gli URL rispondano**

Run: `git status --short` e poi, per almeno home, una pagina a cartella e una pagina foglia:
`curl.exe -sS -o NUL -w "%{http_code} %{url_effective}\n" https://adripedia.it/`
`curl.exe -sS -o NUL -w "%{http_code} %{url_effective}\n" https://adripedia.it/informatica/kubernetes/`
`curl.exe -sS -o NUL -w "%{http_code} %{url_effective}\n" https://adripedia.it/opencode/agenti.html`
Expected: `200` per tutti e tre.

- [ ] **Step 5: Commit locale**

```bash
git add sitemap.xml robots.txt
git commit -m "seo: aggiungi sitemap e robots"
```

---

### Task 8: `AGENTS.md`

**Files:**
- Create: `AGENTS.md`

**Interfaces:**
- Consumes: convenzioni del README e dello spec §11.
- Produces: istruzioni operative per le AI che modificheranno il sito.

- [ ] **Step 1: Scrivere `AGENTS.md`**

Deve contenere, in italiano e in forma operativa, tutte le voci dello spec §11, incluse:

- scopo e gerarchia area → sezione → pagina;
- stack e vincoli statici (`file://`, niente `fetch`, ES modules o service worker);
- `NAV` in `assets/js/site.js` come elenco unico della navigazione;
- regola **Aggiungere una pagina** con scheletro, `data-page`, `NAV`, card, title/description/canonical, sitemap;
- regola **Aggiungere una sezione** con cartella e `index.html`, oggetto `children` in `NAV`, card nella panoramica, SEO e sitemap, aggiornamento di README e conteggi della home;
- SEO obbligatorio per ogni pagina, senza script per i metadati e senza meta keywords;
- stile, accessibilità, fonti e validazione;
- Git: commit locali consentiti, push solo su richiesta esplicita; non toccare `CNAME`, DNS o GTM senza chiedere;
- comportamento: leggere prima di modificare, non buttare lavoro esistente, segnalare le decisioni prese.

- [ ] **Step 2: Eseguire il checker completo**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: `PASS: 35 pagine, canonical, sitemap, robots e AGENTS.md a posto.`

- [ ] **Step 3: Commit locale**

```bash
git add AGENTS.md
git commit -m "docs: aggiungi AGENTS.md con le regole di sviluppo"
```

---

### Task 9: Verifica finale

**Files:**
- Modify: nessuno

**Interfaces:**
- Consumes: tutti i task precedenti.
- Produces: prova che il lavoro è completo e limitato ai file previsti.

- [ ] **Step 1: Eseguire il checker**

Run: `powershell -ExecutionPolicy Bypass -File C:\Users\Adr\AppData\Local\Temp\opencode\seo-check.ps1`
Expected: `PASS`.

- [ ] **Step 2: Verificare i file cambiati rispetto a `origin/master`**

Run: `git diff --stat origin/master...HEAD`
Expected: 35 HTML, `sitemap.xml`, `robots.txt`, `AGENTS.md`, più il documento di design e questo piano. Nessun file in `assets/`, `CNAME` o JavaScript.

- [ ] **Step 3: Verificare che i corpi non siano stati toccati**

Run: `git diff -U0 origin/master...HEAD -- "*.html"`
Expected: solo righe `<title>`, `<meta name="description">` e `<link rel="canonical">`. Se compare qualsiasi altra riga, annullare quella modifica e ripetere il task della pagina.

- [ ] **Step 4: Verificare lo stato del repository**

Run: `git status --short`
Expected: nessun output.

- [ ] **Step 5: Elencare i commit locali**

Run: `git log --oneline origin/master..HEAD`
Expected: i commit dei Task 2–8 e il commit del design, nessun push.
