# Wellness Portal — Context pentru Claude

## Despre proiect
Platformă de **meditație și wellness** multi-brand: sesiuni audio ghidate, exerciții de respirație, povești pentru somn, mood tracking, statistici de progres, articole educative, video practice.

**Branduri active** (cu base/views/styling/i18n separate per brand):
- **wellness** (Harmonoria) — brand default, în `src/`
- **wellness2** (Innerawake) — în `src/brands/wellness2/`
- **wellness3** (Calmasoul) — în `src/brands/wellness3/`

---

## Stack tehnologic
- **Frontend:** Vue 3 (Composition API) + Vite
- **State:** Pinia (cu persistență localStorage)
- **Routing:** Vue Router 4
- **i18n:** Vue i18n
- **Audio:** Howler.js (singleton la nivel de modul în `useAudioPlayer.js`)
- **Grafice:** Chart.js + vue-chartjs
- **Date:** Dayjs
- **Icoane:** Iconify
- **UI:** Componente custom (fără UI library externă)
- **Backend:** API real per brand (vezi `src/services/api.js` + `src/config/brands/*.js`)

---

## Structura `src/`

**SIMETRIE COMPLETĂ:** toate cele 3 branduri trăiesc identic sub `src/brands/{wellness,wellness2,wellness3}/`. NU există master brand — Harmonoria (`wellness`) e tratat la fel ca celelalte. `src/` la nivel top conține DOAR cod partajat.

```
src/
├── brands/
│   ├── wellness/                  # Harmonoria — assets, components, constants, i18n, styles, views
│   ├── wellness2/                 # Innerawake — assets, components, constants, i18n, styles, views
│   └── wellness3/                 # Calmasoul — assets, components, constants, i18n, styles, views
│   #
│   # Fiecare brand are structură identică:
│   #   views/      LandingView, auth/{Login,Signup}, OnboardingView, HomeView, ExploreView,
│   #               ListenView, PracticeView, PracticeVideoView, session/SessionView,
│   #               breathing/BreathingView, learn/{LearnView,ArticleView}, ProgressView, ProfileView
│   #   components/ base/ landing/ home/ explore/ player/ breathing/ learn/ progress/ onboarding/ layout/
│   #   constants/  appIcons.js, landingImages.js
│   #   styles/     variables.css, base.css, typography.css, animations.css, utilities.css
│   #   assets/     landing/ + logo-uri
│   #   i18n/locales/ {lang}.json (overrides — doar diferențele față de base)
│   #   i18n/markets/ {country}.{lang}.json (doar wellness3: gb.en, sa.en, sa.ar — overlay de piață, încărcat ultimul)
│   #
│   # ALIAS: vite.config.js redirecționează @/views/, @/components/, @/styles/, @/assets/,
│   # @/constants/ → src/brands/$brand/... pentru BRANDUL ACTIV (toate, inclusiv wellness).
│   # Deci importurile @/components/... din orice fișier se rezolvă la brandul curent.
│   #
│   # GOTCHA componente shared noi: dacă creezi o componentă în brands/wellness/components/
│   # și o imporți cu @/components/... dintr-un fișier brand-specific, TREBUIE copiată în
│   # toate 3 brandurile (altfel build-ul altui brand sparge ENOENT). Vezi memoria.
│   #
│   # GOTCHA inline rendering: wellness2/wellness3 randează frecvent INLINE în view-uri
│   # (LearnView, ExploreView) fără componentele din components/. Fix-urile trebuie aplicate
│   # în toate brandurile relevante.
│
├── legal/                       # LegalPageView.vue — view PARTAJAT (legal/about/contact/faq/
│                                # terms/privacy/cookies/unsubscribe). NU e per-brand; folosit
│                                # de router cu @/legal/ (nealiasat). Afișează navbar-ul brandului activ.
│
├── auth/                        # DoLoginView.vue — view PARTAJAT pentru ruta /dologin/:code
│                                # (auto-login din URL). NU e per-brand; @/auth/ (nealiasat).
│
├── config/
│   ├── brand.js                   # Resolver brand + country (din env / hostname / ?country=)
│   ├── market.js                  # getMarket() (GB/SE Calmasoul), fillPlaceholders(), hidesClaims()
│   ├── countries.js               # COUNTRIES (GB/CZ/SK/RO/LV/FR/SE/SA), subdomainToCountry, getCountryConfig
│   └── brands/
│       ├── wellness.js            # Harmonoria — apiBase rvdhub, portalName "Harmonoria", companyName "Runvas Digital", countries: GB+SK+LV+CZ
│       ├── wellness2.js           # Innerawake — apiBase dnaperf, portalName "Innerawake", companyName "DNA Mobile Content", countries: GB+RO
│       └── wellness3.js           # Calmasoul — apiBase dnaperf, portalName "Calmasoul", companyName "DNA Mobile Content", countries: GB+CZ+RO+FR+SE+SA
│
├── services/
│   └── api.js                     # `request()` — auto-injectează `portal_name` + `country` (UPPER) + `language` (lower)
│                                  # pe toate apelurile. Override dev: VITE_API_BASE_URL
│
├── stores/                      # auth, mood, player, products, progress, ui, user (Pinia + persist)
├── composables/                 # useAudioPlayer, useArticlePage, useBreathing, useGreeting, useNativePracticeVideoProgress
├── utils/                       # articleContent, audioDuration, cookies, i18nLabels, localeFormat (unități/zile/date localizate, plurale), productImageUrl, productKinds
├── data/                        # sessions.js, articles.js, phrases.js (mock — în uz parțial, deprecated treptat)
├── i18n/                        # index.js + locales/{en,ro,cz,sk,lv,fr,se,ar}.json BASE neutru (overrides în brands/*/i18n/locales/)
├── router/                      # index.js
├── App.vue
└── main.js
```

**Partajat (în `src/`, nealiasat — un singur exemplar pentru toate brandurile):** `stores/`, `composables/`, `utils/`, `config/`, `services/`, `data/`, `router/`, `i18n/` (index + base locales), `legal/`, `auth/`, `App.vue`, `main.js`.

---

## Backend & date

**API endpoint principal:** `/wellness/products` (GET) — returnează catalog complet de produse.

**Product response shape** (mapat în `stores/products.js → mapProduct`):
- `type`: numeric (1=meditation, 2=sleep, 3=article, 4=breathing, 5=focus, 6=meditation/MP3)
- `icon_small` / `icon_large`: thumbnail (icon unic per produs)
- `banner_small` / `banner_medium` / `banner_large`: banner (poate fi partajat între produse)
- `url`: audio MP3 / PDF (pentru articole)
- `description_short` / `description_long`
- `code`: identifier intern (folosit pentru detectare categorie via keyword matching)

Categoria e derivată prin keyword matching pe `code`/`title` (`stress`, `sleep`, `focus`, etc.); fallback la `type` numeric.

**Routing catalogue → player corect** (`src/utils/productKinds.js → routeForProduct(product)`):
- `type === 'article'` sau `isMotivationalSpeechProduct(p)` → ruta `article` (text view)
- `type === 'practice'` (yoga/video, rawType=5) → ruta `practice-video` (video player)
- restul → ruta `session` (audio player)

Folosit în ~16 call-site-uri (HomeRecommended/HomeMomentOfDay/ExploreView/ProfileView favorites/PlayerPostSession/AppMiniPlayer + HomeView pe wellness2/3). **NU folosesc helper-ul intenționat:** `AppSOSOverlay` (id hardcoded `med-010`, mereu audio) și `ArticleView.listenAudio` (forțează audio session cu autoplay pentru un articol).

**Încărcarea catalogului** (`stores/products.js`): `fetchProducts()` refolosește cererea în curs, `reload()` forțează una nouă (schimbarea limbii); niciuna nu aruncă, eroarea stă în `productsStore.error`. Explore și Learn (wellness3) arată „se încarcă” / eroare cu „Reîncearcă”, **niciodată „No sessions found” cât timp catalogul nu a venit** (era bug-ul de pe producție: pe mobil și la rețea lentă sau eșuată). Clasificarea audio (meditație / soundscape / discurs) se face întâi după calea fișierului (`/soundscapes/`, `/motivational_speeches/`), fiindcă produsele type 6 au `code` gol.

**Auto-inject pe toate apelurile** (din `services/api.js`):
- `portal_name` = brand identifier (`Harmonoria` / `Innerawake` / `Calmasoul`)
- `country` = cod țară 2 litere UPPERCASE (`GB` / `CZ` / `SK` / `RO` / `LV` / `FR` / `SE` / `SA`) — Regatul Unit e `GB` din 2026-11-09 (`billing.country` id 1 redenumit din `UK`; backend-ul caută țara după cod, deci `UK` nu mai răspunde)
- `language` = cod limbă 2 litere lowercase (`en` / `ro` / `cz` / `sk` / `lv` / `fr` / `se` / `ar`) — `cz` (ISO `cs`) și `se` (ISO `sv`; `se` e de fapt codul limbii sami de nord) sunt coduri derivate din țară, nu ISO. **Nu le „corecta"** — backend-ul caută conținutul pe ele. Ce declară pagina în `<html lang>` e altă valoare: `htmlLang` din `config/markets/*`

Pentru GET: ca query params. Pentru POST/PUT: în body.

**Pagini legale (`/wellness/legals/{faq,contact,terms,privacy,cookies_policy,unsubscribe}` + `/wellness/about`):**
- Backend-ul împachetează răspunsul într-un **envelope**: `{ treatment, error_code, error_description, <resursă> }`.
- Listele vin sub o cheie denumită după resursă (`faq`, `contact`), NU sub `data`/`items`. Paginile de conținut au `content` string direct în envelope (terms/privacy/cookies/unsubscribe).
- `LegalPageView.vue` normalizează generic: `firstArray()` găsește prima valoare-array din envelope (pt. faq/contact); altfel folosește `content`. **Nu hardcoda cheia resursei** — dacă apare o resursă nouă, `firstArray` o prinde.
- `getAbout` (în `api.js`) NU mai trimite `access_code` — se bazează doar pe `country` + `language` (auto-injectate). Celelalte `legals/*` primesc `access_code` doar dacă userul e logat, dar backend-ul nu îl folosește acolo.

**Contact — intro static + FAQ accordion** (în `LegalPageView.vue`):
- **Pagina Contact:** deasupra conținutului de la backend se randează un bloc intro static din i18n (`legal.contact_intro.{provider,faq,help}`), în ACELAȘI card (`.legal-card`) cu lista de contact, separat printr-o linie. Textul e un template per limbă cu `{brand}` (din `brand.name`) + `{company}` (din `getBrandConfig().companyName`) — deci fără duplicare per brand. Cuvântul „FAQ page" e `<RouterLink to="/faq">` randat via `<i18n-t>` (slot `faqLink`). Datele de contact (email/telefon) sunt evidențiate (mărite + bold; linkurile `mailto:`/`tel:` primesc culoarea brandului).
- **Pagina FAQ:** accordion (harmonică). Toate întrebările închise by default; click → deschide răspunsul (state `openFaqs: Set<index>`, se pot deschide mai multe simultan). Chevron rotativ + animație smooth via `grid-template-rows: 0fr → 1fr`.

**User-action logging → `store.portal_event_log`** (via `POST /wellness/logEvent`):
- Helper: `api.logEvent({ event_type, product?, page?, duration_seconds? })` în `services/api.js`. **Fire-and-forget** — nu aruncă, nu blochează caller-ul, înghite orice eroare rețea/parse. Auto-injectează `portal_name`/`country`/`language` (via `request()`); adaugă `access_code` din auth store-ul persistat în localStorage (citit direct din `localStorage['auth']`, NU prin import, ca să evite import circular — auth store importă `api`). Pe pagini publice loghează anonim.
- **Trei event types:** `602` launch (user pornește un produs), `603` page_view (fiecare navigare), `604` consumption (secunde efectiv consumate).
- **Call-sites:**
  - `router/index.js` `afterEach` → `603` la fiecare navigare; atașează `product` doar pe rutele de produs (`PRODUCT_ROUTES = {session, practice-video}`, unde `:id` e id numeric).
  - `useAudioPlayer.js` → `602` la load; `604` cu timp real ascultat (pauzele NU se numără). Flush pe final natural / schimbare sesiune / unmount / `beforeunload` → prinde și consum **parțial** (abandon la mijloc) fără heartbeat. State la nivel de modul (mirror la singleton-ul howl).
  - `useNativePracticeVideoProgress.js` → aceeași logică 602/604 pentru video native (MP4); ascultător `pause` pe `<video>`. YouTube/Vimeo iframe = out of scope.
  - `useArticlePage.js` → `602` la deschiderea unui articol (cu `product` pentru produse reale din store; fără pentru mock/demo).
- **Backend:** endpoint-ul `POST /wellness/logEvent` trebuie implementat ca datele să ajungă în `store.portal_event_log`. Până atunci apelurile eșuează silențios, fără efect pe UX.

---

## Country & limbă — arhitectură

**Detectare country** (în `src/config/brand.js → getCountryKey()`), priorități:
1. `?country=XX` URL param (dev/test override, normalizat upper)
2. Subdomain: `cz.` → CZ, `sk.` → SK, `ro.` → RO, `lv.` → LV, `fr.` → FR, `se.` → SE, `sa.` → SA, `www.`, apex, `gb.` sau `uk.` → GB
3. Fallback: prima țară din allow-list-ul brand-ului

**Matrice brand × country × limbi disponibile** (`src/config/brands/*.js` → `countries[]` + `src/config/countries.js` → `COUNTRIES`):

| Brand        | Domain principal      | Subdomenii  | Country | Limbi disponibile  | Default |
|--------------|-----------------------|-------------|---------|---------------------|---------|
| Harmonoria   | harmonoria.com        | `www`/apex  | GB      | en                  | en      |
| Harmonoria   | harmonoria.com        | `sk.`       | SK      | sk                  | sk      |
| Harmonoria   | harmonoria.com        | `lv.`       | LV      | lv                  | lv      |
| Harmonoria   | harmonoria.com        | `cz.`       | CZ      | cz                  | cz      |
| Innerawake   | innerawake.com        | `www`/apex  | GB      | en                  | en      |
| Innerawake   | innerawake.com        | `ro.`       | RO      | ro                  | ro      |
| Calmasoul    | calmasoul.com         | `gb.`, `www`/apex | GB | en              | en      |
| Calmasoul    | calmasoul.com         | `cz.`       | CZ      | cz                  | cz      |
| Calmasoul    | calmasoul.com         | `ro.`       | RO      | ro                  | ro      |
| Calmasoul    | calmasoul.com         | `fr.`       | FR      | fr                  | fr      |
| Calmasoul    | calmasoul.com         | `se.`       | SE      | se                  | se      |
| Calmasoul    | calmasoul.com         | `sa.`       | SA      | ar, en              | ar      |

**GB e doar engleză pe TOATE brandurile** din 2026-11-17 (`d71978a`, decizia owner-ului): `COUNTRIES.GB.languages = ['en']` în `countries.js`. Toate țările au o singură limbă, **în afară de SA** (Calmasoul, `ar` + `en`). Cookie-ul `ro` rămas la un vizitator GB e ignorat de `readSavedLocale()` (validat contra listei) → cade pe `en`. Fișierele `ro` rămân, le folosește piața RO.

**Înregistrare externă per instanță** (`src/config/brands/*.js → registrationUrls`):
- Unele instanțe au un URL extern de înregistrare (landing premium) în loc de fluxul intern `/signup`. **Cheie = cod țară** (rezolvat din subdomeniu), fiindcă fiecare landing premium e o instanță de țară dedicată: Harmonoria `SK` (`sk.`) → `premium.harmonoria.com/skharm/click/`, Harmonoria `LV` (`lv.`) → `premium.harmonoria.com/lvharm/mo/`, Harmonoria `CZ` (`cz.`) → `premium.harmonoria.com/czharm/click/` (**PLACEHOLDER** — confirmă URL-ul real; vezi `TODO(CZ)` în `wellness.js`), Innerawake `RO` (`ro.`) → `subscribe.innerawake.com/trezit/`, Calmasoul `CZ` (`cz.`) → `premium.calmasoul.com/czcalm/`, Calmasoul `RO` (`ro.`) → `premium.calmasoul.com/rocalm/click/`, Calmasoul `FR` (`fr.`) → `premium.calmasoul.com/frcalm/click/` (**PLACEHOLDER** — încă nu există landing FR real; vezi `TODO(FR)` în `wellness3.js`), Calmasoul `SE` (`se.`) → `premium.calmasoul.com/` (din `calmasoulSe.subscribeUrl` — pe SE comanda se face pe landing, cu MSISDN + PIN).
- `RO` e o **țară** (subdomeniu `ro.`), distinctă de limba `ro`. Calmasoul RO = piață românească dedicată cu landing premium. Analog: `FR` (Calmasoul, `fr.`) e o piață dedicată; `LV` (Harmonoria, `lv.`) o piață dedicată cu limbă proprie.
- Helper: `getRegistrationUrl()` în `brand.js` — întoarce URL-ul pentru brand + country activ (`getCountryKey()`) sau `null`.
- Ruta `/signup` are `beforeEnter` care, dacă există URL extern, face `window.location.href = url`. Astfel TOATE CTA-urile care duc la `/signup` (navbar, hero, final CTA, preview, link signup din login) redirecționează automat extern.
- `quiz-float` din LandingView (wellness/wellness3) duce la `/onboarding`, deci e tratat separat: `<a href>` extern când există URL, altfel `RouterLink` intern.
- GB: fără URL extern → `/signup` intern. Instanță nouă = țară în `countries[]` + subdomeniu în `countries.js` + o linie (cheie = cod țară) în `registrationUrls`.

**Selectorul de limbă** (`components/layout/LanguageSelector.vue`):
- Afișat în navbar (Auth + Public) **doar dacă country are 2+ limbi**. Momentan doar **SA** (Calmasoul, `ar`/`en`). La exact 2 limbi, versiunea wellness3 e un **singur buton** care arată limba în care treci (`EN` / `عربي`, din `LOCALE_SHORT_LABELS`), ca la Goal Plaza; la 3+ rămâne dropdown-ul. Pe mobil stă lângă burger (`.navbar__mobile-bar`), deci nu trebuie deschis meniul.
- La schimbare: persist în **cookie** (`{brand-storagePrefix}-locale-{country}`, ex: `harmonoria-locale-GB`), `SameSite=Lax`, max-age 1 an.
- După select, `productsStore.reload()` (catalogul vine de la backend cu noul `language=`). Player-ul și progresul nu sunt atinse: audio-ul continuă. Un răspuns vechi care sosește după unul nou e ignorat (`latestRequest` în `stores/products.js`).

**Fișiere locale** (cheie = limbă, NU țară):
- `src/i18n/locales/{en,ro,cz,sk,lv,fr,se,ar}.json` — base **NEUTRU** (fără referințe la branduri); `brand.name = "Wellness Portal"`, `footer.copy = "© 2026 All rights reserved."`, `onboarding.step4_body` fără numele brand-ului
- `src/brands/wellness/i18n/locales/{en,ro,cz,sk,lv}.json` — Harmonoria overrides (lv = piața Letonia)
- `src/brands/wellness2/i18n/locales/{en,ro}.json` — Innerawake overrides
- `src/brands/wellness3/i18n/locales/{en,ro,cz,fr,se,ar}.json` — Calmasoul overrides (fr = piața Franța, se = piața Suedia, ar = piața Arabia Saudită)

**Adăugare limbă NOUĂ** (ex: `lv`, `fr`, `se`): importurile în `src/i18n/index.js` sunt **statice**, deci nu e destul să pui fișierul JSON. Trebuie: (1) `src/i18n/locales/{lang}.json` base + (2) override-ul de brand `src/brands/{brand}/i18n/locales/{lang}.json`, apoi (3) în `index.js`: `import` base + brand, adaugă în `BASE_LOCALES`, `BRAND_LOCALES.{brand}` și `LOCALE_LABELS` (ex: `lv: 'Latviešu'`, `fr: 'Français'`, `se: 'Svenska'`).
- ⚠ Dacă limba trăiește pe o singură piață (ca `se`), **nu-ți trebuie overlay de piață** (`i18n/markets/`): formulările specifice pieței pot sta direct în override-ul de brand, fiindcă nimeni altcineva nu vede limba aceea.
- ⚠ Dacă codul de limbă nu e ISO (`se`, `cz`), piața trebuie să declare `htmlLang` (vezi `config/markets/*`), altfel pagina se anunță în altă limbă decât e scrisă.

**REGULĂ override:** în fișierele de brand pui **doar cheile care diferă** de base. `mergeMessages()` face deep-merge: cheile lipsă fallback la base. Pentru cele 3 branduri actuale, diferențele sunt în general:
- `brand.{name, tagline, description}` (mereu diferă)
- `footer.copy` (conține numele brand-ului)
- `onboarding.step4_body` (text cu numele brand-ului)
- `auth.*` (variate, fiecare brand are tagline/CTA-uri proprii pe Login/Signup)
- Pentru wellness3 (Calmasoul) în plus: `nav.cta`, `hero.*`, `home.recommended_title`, `learn.subtitle`, `progress.title`, `profile.title` (vocabular diferit "begin/stillness/your" vs base "start/balance/—")

**Nu duplica restul** — dacă în brand override apare exact aceeași valoare ca în base, șterge-o (curăță-te clutter).

**Schimbare valori brand-specifice:** modifică în `src/brands/{brand}/i18n/locales/`, NU în base (base e neutru, partajat).

**Dev override pentru test fără DNS:**
```
http://localhost:5173/?country=cz   # forțează CZ pe brand-ul curent (dacă e în allow-list)
http://localhost:5173/?country=sk   # SK
http://localhost:5173/?country=se   # SE (doar pe wellness3 — vezi allow-list-ul brandului)
http://localhost:5173/?country=sa   # SA (doar pe wellness3; arabă, RTL)
http://localhost:5173/?country=GB   # GB (sau orice case)
```
Override-ul prinde doar dacă country e în allow-list-ul brand-ului. Altfel cade pe default.

⚠ `?country=` ține **doar pe primul URL**: nu e salvat, deci după prima navigare internă apelurile API cad pe țara implicită. Pentru teste reale pe o piață, folosește subdomeniul pe localhost: `http://sa.calmasoul.localhost:5173/` (Chrome rezolvă orice `*.localhost` la 127.0.0.1, iar codul citește `sa` din host).

---

## Calmasoul GB (gb.calmasoul.com, DMB / Ofcom) — piață reglementată

- **Un singur loc de configurare:** `src/config/markets/calmasoul-gb.js` — placeholder-ele textelor legale, toate completate: `[SHORTCODE]` = `65065`, `[UK PHONE NUMBER]` = `0330 533 0410` (Customer Care, 2026-11-18), `[DATE]` = `1 December 2026` (data de intrare în vigoare a terms/privacy/customer care, 2026-11-25), `[ICO NUMBER]` = `ZC302053`. Reprezentantul UK GDPR (Art. 27) **nu mai e placeholder**: textul din bază spune „to be appointed”, iar când va fi numit se scrie acolo, nu în config. Tot aici: formularea exactă a prețului, footer-ul, URL-ul paginii de plată DMB (`pay-gb.calmasoul.com`), formatul de dată `DD/MM/YYYY`, `lang="en-GB"`. O valoare goală lasă placeholder-ul vizibil, deliberat.
- `src/config/market.js` → `getMarket()` (null peste tot în afară de wellness3 × {GB, SE}) și `fillPlaceholders()`. Textele legale vin din backend cu placeholder-ele **literal** (copiate exact din documentele validate de compliance) și se completează în `LegalPageView.toHtml`.
- Link-urile din footer-ul de piață vin din `footerLinks` (listă de chei, mapate la rute în `AppFooter.vue`): GB arată doar cele 4 pagini reglementate (fără unsubscribe — oprirea e prin SMS).
- Pagina nouă **`/customer-care`** (`legalKey: customer_care`, `GET /wellness/legals/customer_care`).
- Textele landing-ului pe GB: overlay `src/brands/wellness3/i18n/markets/gb.en.json` (fără promisiuni de rezultat, CTA „Subscribe”, engleză britanică), încărcat ultimul în `i18n/index.js` (`MARKET_LOCALES`). Pe GB sunt ascunse metricile, testimonialele și „Joined by 12,000+”; prețul (`MarketPriceNotice.vue`, importat **relativ**) stă sub fiecare buton de abonare.
- Calmasoul GB e **doar engleză**, ca toate brandurile pe GB (vezi matricea de mai sus). `countryLanguages: { GB: ['en'] }` din `wellness3.js` a rămas, dar acum e redundant.
- ⚠ `www.calmasoul.com` e tot GB: același footer, aceleași pagini legale, aceeași plată.
- **Shortcode-ul STOP e 65065** (DMB, 2026-11-10), scris o singură dată: constanta `SHORTCODE` din `calmasoul-gb.js`, citită prin `[SHORTCODE]` de preț, footer și paginile legale.
- **`merchantref` spre DMB = traveler id-ul `dtrv`** (`src/config/merchantRef.js`, brief §2.8), calculat la boot (`main.js`) **exact ca pe landing-uri** (`rvd-landings`, `landingGlobalMixin`): `?trv=` sau UUID, suprascris de `gclid` / `WBRAID…` / `GBRAID…` (tăiat la prima virgulă). Ținut în `sessionStorage`; redirect-ul din `/signup` îl adaugă la `pay-gb` ca `?merchantref=…`. Pe landing-uri aceeași valoare ajunge în `billing.subscription.affiliate_click_id`, deci notificarea DMB îl poate pune acolo și conversiile Google merg pe pipeline-ul existent. Fără apel la backend. Numele parametrului și lungimea maximă (ne trebuie ~150) nu sunt confirmate de DMB — numele stă în `merchantRef.param`. fbclid nu e tratat (nici pe landing-uri).
- **Neimplementat, deliberat:** accesul abonatului după plata DMB (`paymentReturn: null`) și bannerul de cookies.
- **TODO (amânat de owner, 2026-11-10): pagina de quiz pentru Facebook** (brief §2.8; DMB n-o acceptă în GitLab-ul lor, deci stă la noi, propus `gb.calmasoul.com/quiz`). Reguli: prețul complet vizibil de la primul ecran și pe fiecare ecran; identitatea serviciului și a merchantului; 2–4 întrebări simple, fără promisiuni de sănătate, fără timer; la final buton spre plata DMB prin `/signup` (deci cu `merchantref`); footer GB complet; fără Meta Pixel înainte de consimțământ.

## Calmasoul SE (se.calmasoul.com, Viatel) — piață reglementată

Implementat 2026-11-16 după `docs/BRIEF_SE_CALMASOUL.md` (scris din backendul real). Abonament **lunar** în SEK, facturat pe factura de telefon, **comandat pe landing cu MSISDN + PIN**, nu în portal. Portalul servește conținutul abonaților + paginile legale; SMS-ul de chitanță trimite la `se.calmasoul.com/dologin/<access_code>` după fiecare debitare.

- **Un singur loc de configurare:** `src/config/markets/calmasoul-se.js` — prețul, shortcode-ul, comanda de oprire și telefonul de suport ca **constante** (`PRICE` = `199 kr` / `SHORTCODE` = `72300` / `STOP_COMMAND` = `STOPP CALMA` / `SUPPORT_PHONE` = `070-192 09 15`, internațional `46701920915`), din care se compun notița de preț, footer-ul și placeholder-ele; `dateFormat: 'YYYY-MM-DD'`; `htmlLang: 'sv-SE'`.
- **Notița de sub butoanele de abonare e DOAR informativă** (decizia owner-ului, 2026-11-17): `Full tillgång till allt innehåll för 199 kr i månaden, moms ingår.` Fără facturare pe telefon și fără `STOPP CALMA`, care rămân în footer și în paginile legale. Nu o readuce la formularea juridică din brief.
- **Footer-ul SE** are exact trei linii: `DNA Mobile Content Ltd, 168 Triq San Kristofru, Valletta VLT 1467, Malta. Kundtjänst: 070-192 09 15 (vardagar 9–16), secs@cc-sms.com` (formulare cerută pentru Suedia), organisationsnummer/VAT și linia preț + `STOPP CALMA till 72300` (owner-ul a ales s-o păstreze). Link-uri (`footerLinks`): about, faq, terms (eticheta „Villkor”), privacy, cookies, **contact** (cerut), customer_care, unsubscribe.
- **Terminologie:** „**prenumeration**”, nu „abonnemang”, oriunde e vorba de serviciu (gen comun: „din / ingen prenumeration”). Textele legale din bază le corectează backend-ul.
- **Cele 4 deosebiri față de GB:** fără pagină de plată (`paymentUrl: null`, CTA-urile duc la `subscribeUrl` = `premium.calmasoul.com`), fără `merchantRef` (mecanism DMB, Viatel nu-l are — atribuirea se face pe landing), oprirea e **`STOPP CALMA` la 72300** (shortcode partajat: fără cuvântul-cheie SMS-ul ajunge la alt serviciu), ciclu **lunar** în SEK.
- Suedia **nu cere** notițele Ofcom de eligibilitate/wellbeing pe portal → cheile lipsesc deliberat din config, iar `MarketPriceNotice.vue` le randează doar dacă există.
- Footer-ul SE (`footerLinks`) include și `unsubscribe`: formularul din portal **funcționează pe SE** (`service_unsubman` e configurat), iar `phoneCountries` din `LegalPageView.vue` are `SE +46 /^7\d{8}$/`.
- ⚠ **`[DATUM]` și `[SE TELEFONNUMMER]` sunt literale în baza de date, de 12 ori fiecare** — se completează la randare din config. Valoare goală = marcaj vizibil, deliberat: un marcaj se vede, un număr inventat nu. `[SE TELEFONNUMMER]` e completat (`SUPPORT_PHONE`); **`[DATUM]` e încă gol** (așteaptă data de intrare în vigoare a textelor legale).
- ⚠ **`[SHORTCODE]` nu există pe SE** (doar pe GB) — pe SE shortcode-ul e deja literal în textele din bază.
- **Prețul `199 kr` e final** (2026-11-17) și corespunde bazei de date (textele de acolo au fost aduse de la 49 la 199). Portalul, landing-ul și SMS-urile trebuie să spună același preț.
- ⚠ **`<html lang>`:** `htmlLang()` din `i18n/index.js` consultă acum piața pentru **orice** locale, nu doar `en` — altfel SE s-ar declara `lang="se"`, care e **sami de nord**, nu suedeză. GB rămâne pe `en-GB`.
- ⚠ **Până când scriptul SQL cu conținutul suedez rulează pe producție**, rutele legale dau `2104` și `/wellness/about` dă `404 ERR_ABOUT_NOT_FOUND`. Nu e bug de frontend și **nu există fallback pe engleză** (join strict pe țară).
- În afara proiectului: landing-ul (alt pipeline), grila de payout și credențialele Viatel.

## Calmasoul SA (sa.calmasoul.com, Mobimind / Mobily) — arabă + engleză, RTL

Implementat 2026-12-22 (branch `feature/calmasoul-ksa-arabic`), după `BRIEF_Calmasoul_AR_Frontend.md` (Drive, `MOBIMIND KSA IRAQ`). Primul operator: Mobily. Model: iq.goalplaza.com (`fotball-portal`).

- **Țara `SA`** (`countries.js`): `defaultLanguage: 'ar'`, `languages: ['ar', 'en']`; subdomeniu `sa.`. Fără `registrationUrls.SA` încă → `/signup` intern. Fără config de piață (`getMarket()` = null): **nu apar textele UK** (£4.50/week, STOP 65065, „bill payer”).
- **Limba `ar`** e ISO, deci nu trebuie `htmlLang`. `lang="ar"` + `dir="rtl"` le pune `applyDocumentLocale()` din `i18n/index.js` (la init și la fiecare `setLocale`). `RTL_LOCALES = {'ar'}`.
- **Plurale arabe:** `pluralRules.ar` cu 4 forme, în ordinea `1 | 2 | 3–10 | 11+` (0 ia ultima formă). În vue-i18n, un apel cu parametri **nu pluralizează** decât dacă dai numărul ca al 3-lea argument: `t('learn.read_time', { minutes: n }, n)`.
- **Unități și date:** prin `src/utils/localeFormat.js` (`minutesLabel`, `minutesFromSeconds`, `daysLabel`, `daysShortLabel`, `totalTimeLabel`, `weekdayLabel`, `longDateLabel`), nu „min”/„d” hardcodat sau `dayjs().format('ddd')`. Locale-ul Intl pentru `ar` e `ar-SA-u-ca-gregory-nu-latn`: calendar gregorian și cifre occidentale (deliberat, ca pe Goal Plaza).
- **Font arab** încărcat doar pentru `ar` (`ensureLocaleFont`, `<link id="locale-font-ar">`): IBM Plex Sans Arabic (text) + Noto Naskh Arabic (titluri). În `base.css`: `:root[lang="ar"]` schimbă `--font-display`/`--font-body` și anulează `letter-spacing` / `text-transform` (stricau legăturile literelor arabe).
- **Reguli RTL în CSS (wellness3):** proprietăți logice (`inset-inline-start/end`, `margin-inline-*`, `padding-inline-*`, `text-align: start/end`) în loc de `left/right`. Excepții lăsate fizice: centrare cu `left: 50%` + `translateX(-50%)`. Icoanele direcționale (`arrow-left`, `chevron-right`) au clasa `.rtl-flip` (oglindite în RTL). **Controalele media rămân LTR** (`direction: ltr` pe progress + butoanele player-ului, `dir="ltr"` pe bara mini-player-ului): timpul curge de la stânga la dreapta oriunde.
- **Categorii arabe din backend:** `CATEGORY_KEYWORDS_AR` în `stores/products.js` (توتر, نوم, تركيز...), iar `translateTaxonomyLabel` afișează eticheta arabă ca atare (nu o golește).
- **Catalog SA/ar (backend):** 69 produse; încă în engleză: toate cele 32 titluri type 6 (meditații, soundscapes, discursuri), articolele 1802–1807 și 1840–1845, unele descrieri video. Audio/video rămân cu voce engleză (decizia owner-ului: nimic deocamdată).
- ⚠ **Pagini legale SA:** nu există încă în baza de date (terms 2009, privacy 2010, cookies 2064, faq 2007, contact 2008, unsubscribe 2011, customer_care 2104, about 4014), nici în `ar`, nici în `en`. Textele sunt în lucru pe backend (`calmasoul_legal_review_ar.csv` în Drive).
- **Telefon dezabonare:** `phoneCountries` are `SA +966 /^5\d{8}$/`. reCAPTCHA se încarcă în limba paginii (`RECAPTCHA_HL`: cz→cs, se→sv, ar→ar).
- **Fără afirmații de rezultat pe SA** (decizia owner-ului, 2026-12-22), ca pe GB: ascunse procentele de pe landing (87%), „12.000+”, testimonialele, „fără card de credit” și cercul 95% din onboarding. O singură regulă: `hidesClaims()` din `config/market.js` (adevărat pe orice piață reglementată + țările din `CLAIMS_FREE_COUNTRIES`, azi `wellness3: ['SA']`). Textele neutre de onboarding (`step2_body`, `step4_body`) vin din overlay-urile `i18n/markets/sa.{en,ar}.json`. Cercul 95% e ascuns acum și pe GB/SE (înainte rămăsese vizibil pe GB, deși textul de sub el fusese neutralizat).
- **Abonarea pe SA:** butoanele duc la `/signup` intern până vine landing-ul de abonare Mobily (separat, mai târziu) → atunci o linie în `registrationUrls.SA`.

## Navigare & auth public

**Navbar public = meniu complet (paritate cu logat).** `AppNavbarPublic` (per brand) afișează ACELEAȘI link-uri ca `AppNavbarAuth` (Home/Explore/Practice/[Listen]/Learn/Progress; wellness n-are Listen), plus în dreapta selector limbă + Login + Signup. Apare pe landing și pe paginile legale când nu ești logat. Link-urile duc la rute `requiresAuth` → guard-ul din `router/index.js` redirecționează la `/login?redirect=...`. Deci „blocarea cu access code" e implicită prin guard, nu prin ascunderea meniului.

**Pagina de login are header.** `LoginView` (toate 3 brandurile) randează `AppNavbarPublic` în partea de sus; layout-ul rezervă spațiu cu `padding-top: var(--navbar-height)` (wellness2 e split-screen, logo-ul propriu din panou a fost scos ca să nu se dubleze).

**Flux CTA pe landing:**
- Header „Începe" + hero „Începe Călătoria" + FinalCTA + Preview → `/signup` → `beforeEnter` redirecționează la landing premium extern (când instanța are `registrationUrl`), altfel signup intern. **Direct, fără chestionar.**
- `quiz-float` (popup stânga jos) → MEREU `/onboarding` (chestionar). La final, `OnboardingView.finish()`: dacă `!auth.isLoggedIn` → `/signup` (deci → landing premium când există, sau signup intern GB); dacă logat → `/home`. (Userul a cerut explicit acest comportament.)

**Auto-login din URL — `/dologin/:code`** (`src/auth/DoLoginView.vue`, partajat, `meta.public`):
- Codul de la final acceptă fie **6 cifre** (`123456`), fie **prefix 2 litere mari + 6 cifre** (`RO123456`) — prefixul se ignoră (regex `^[A-Z]{2}\d{6}$` → `slice(2)`).
- Apelează `auth.login(code)`, apoi același flux ca LoginView (profil → `/home`, fără profil → `/onboarding`). La eroare → `router.replace('/login?error=invalid_code')`, iar LoginView afișează mesaj generic „cod invalid" (backend-ul nu distinge expirat vs invalid).
- NU are `hideForAuth` → rulează mereu, chiar dacă userul e deja logat (re-loghează cu noul cod).

**Footer — `unsubscribe` per brand.** `AppFooter` la **Harmonoria (wellness)** și **Calmasoul (wellness3)** ascunde link-ul pe RO (`isRO = getCountryKey() === 'RO'` → `v-if="!isRO"`; dezabonarea e gestionată pe landing-ul premium). **Innerawake (wellness2) îl afișează MEREU** (inclusiv RO) — e flux DCB Orange RO cu **abonament recurent** (ca Workinfit), deci unsubscribe trebuie accesibil în portal. Ruta `/unsubscription` rămâne oricum accesibilă direct prin URL pe toate brandurile.

**Formular de dezabonare (`/unsubscription`)** — în `src/legal/LegalPageView.vue`, sub conținutul de la backend:
- **Endpoint:** `api.unsubscribePhoneNumber({ country, language, phoneNumber, recaptchaToken })` → `GET /store/UnsubscribePhoneNumber` (cu `service` = `portal_name`). Verificat în RVDPlatform (`store_webapi.py:943-976`): `/store/`, `/wellness/` și `/football/UnsubscribePhoneNumber` sunt **aceeași funcție**, diferă doar forma răspunsului. Rămânem pe `/store/` (envelope `{treatment, error_code, error_description}`, HTTP 200/500), pe care handler-ul îl tratează deja. Backend-ul normalizează numărul (acceptă `7…`, `07…`, `46…`, `+46…`); `language` și `portal_name` sunt acceptate, dar ignorate.
- **reCAPTCHA v2** blochează butonul de submit în UI. ⚠ **Backend-ul NU verifică `recaptcha_token`** (nicio referință în RVDPlatform): singura protecție reală sunt limitele pe IP (`2027`, `2053`). Pentru protecție adevărată, verificarea trebuie adăugată pe backend. Site key din `VITE_RECAPTCHA_SITE_KEY` (are fallback hardcodat în fișier). Widget-ul se re-randează la schimbarea temei; token-ul se resetează după fiecare submit și pe `expired-callback`.
- **Țara formularului** = `locale === 'ro'` → `RO`, altfel `getCountryKey()`. Se poate schimba în runtime (selector limbă) → `watch` resetează inputul ca să nu rămână cifre de la țara precedentă.
- **Validare telefon** (`phoneCountries`, doar cifre, tăiat la `length`): GB `/^7\d{9}$/`, RO `/^7\d{8}$/`, CZ `/^[67]\d{8}$/` (mobilele cehe încep cu **6 SAU 7** — fix în 9887e22), SK `/^9\d{8}$/`, SE `/^7\d{8}$/` (mobilele suedeze = `07x` fără zeroul de trunchi). Validarea e doar UX-gating pentru buton; verificarea autoritativă o face backend-ul (`error_code` 2031).
- **Error codes → mesaje localizate** (`legal.unsubscribe_form.*` în toate locale-urile `{en,ro,cz,sk,lv,fr,se,ar}.json`). `request()` din `api.js` pune `error_code` din body pe `err.errorCode`, deci handler-ul nu vede „HTTP 500":
  | Cod | Cheie i18n | Afișare |
  |------|----------------------|----------|
  | 2057 | `already_canceled` | mesaj **pozitiv** (`submitMessage`), nu eroare roșie — starea dorită e deja atinsă |
  | 2048 | `not_found` | eroare |
  | 2031 | `invalid_format` | eroare (userul poate corecta) |
  | 2027 | `blacklisted` | eroare (IP în blacklist) |
  | 2053 | `too_many_requests` | eroare (rate limit) |
  | alt cod (2001/2054/2055/2056/999) | `error` generic | bug intern/frontend, nu-l expunem |

---

## Audio player — arhitectură

`useAudioPlayer.js` e **singleton la nivel de modul** — toate componentele (SessionView, PlayerAudio, AppMiniPlayer) împart același Howl.

**View ≠ Play (decoupled):**
- Click pe card → doar `router.push` (NU mai face `loadSession`)
- SessionView mount → fetch în `viewSession` local (NU `load()`)
- Pre-play afișează `viewSession`; mini-player + audio reflectă `playerStore.currentSession`
- `startPlay()` → `load(viewSession)` + `play()` → distruge howl-ul anterior

Comportament cerut explicit de user: audio-ul curent NU se oprește la navigare, doar la click pe Play. Nu modifica fără confirmare.

---

## Starea curentă a funcționalităților

### Implementat
- 3 branduri (Harmonoria / Innerawake / Calmasoul) cu override-uri views/styling/i18n
- Backend integration pentru catalog produse (`productsStore`)
- Player audio Howler.js (fișiere MP3 reale de la API)
- Player video pentru practice (`PracticeVideoView`)
- Onboarding multi-pas (8 pași)
- Catalog sesiuni cu filtrare pe categorii
- Mood check-in zilnic
- Exerciții de respirație (animație vizuală)
- Favorite sesiuni
- Buton SOS (pentru crize de anxietate)
- Statistici progres (streak, ore, grafice Chart.js)
- Articole educative (cu PDF de la API)
- Persistență date (localStorage via Pinia)
- Multi-country routing (subdomain → country, `?country=` dev override) — GB, SK, RO, CZ, LV, FR, SE, SA
- Multi-language i18n (en, ro, cz, sk, lv, fr, se, ar), o limbă per țară în afară de SA (ar/en); selector în navbar + persist în cookie, activ doar pe țări cu 2+ limbi (SA)
- RTL complet pentru arabă pe Calmasoul (vezi secțiunea Calmasoul SA)
- User-action logging (602 launch / 603 page_view / 604 consumption) → `store.portal_event_log` via `api.logEvent` (fire-and-forget; necesită endpoint backend `POST /wellness/logEvent`)
- Formular de dezabonare cu reCAPTCHA v2, validare telefon per țară (GB/RO/CZ/SK/SE/SA) și mesaje localizate pe error-code-urile backend (2057/2048/2031/2027/2053)

### În tranziție / parțial
- **Migrare mock → API:** multe componente încă referă `thumbnailGradient` (placeholder) în loc de `thumbnail`/`banner` reale. Pattern recurent de bug-uri "imaginile nu apar pe X".
- **Brand override inline rendering:** wellness2/wellness3 randează frecvent inline în loc să folosească componentele partajate — fix-urile trebuie aplicate și în `src/brands/*/views/`.
- **Traduceri ro/cz/sk:** fișierele locale există ca stub-uri `{}`. Sursa de adevăr = `src/i18n/locales/en.json` (434 chei-frunză) + brand overrides. Audit hardcoded EN finalizat — toate textele vizibile (titluri, butoane, labels, placeholder, tooltips, aria-labels) trec prin `t()`. User-ul va completa traducerile cu altă sesiune Claude.
- **`ar` (arabă, Calmasoul SA):** base + override complete (paritate cu `en.json`, 461 chei efective pe Calmasoul), revizuite de un agent Claude separat (38 corecturi aplicate, 2026-12-22). Fișierul de revizuire pentru owner: `calmasoul_ui_ar_review.csv` în Drive (`MOBIMIND KSA IRAQ\calmasoul_ar\`). **Nerevizuite de un vorbitor nativ saudit** — recomandat înainte de lansare. ⚠ Cheile noi adăugate pentru arabă (`common.minutes_n`, `days_n`, `explore.loading`, `cat_relax`...) există doar în `en`/`ar`; celelalte limbi cad pe engleză pentru ele.
- **`se` (suedeză):** base + override Calmasoul complete (paritate 434/434 chei cu `en.json`), dar **nerevizuite de un vorbitor nativ** — intră în aceeași revizuire ca textele legale suedeze, înainte de lansare.

### Lipsește / De făcut
- [ ] Autentificare reală (JWT / OAuth) — momentan auth mock
- [ ] Push notificări
- [ ] Pagina de profil completată
- [ ] Traduceri complete în ro/cz/sk

---

## Task-uri în lucru
- [ ] **Calmasoul SA — lansare** (cod pe `main` din 2026-12-22, `89193b9`; încă nedeployat). Ordinea la owner (Angelo): (1) cele 3 scripturi SQL de backend + restart flaskapplication; (2) DNS `sa.calmasoul.com` → aceeași distribuție CloudFront ca `www.calmasoul.com`, adăugat ca nume alternativ (certificat ACM `us-east-1` pentru `sa.` dacă nu e `*.calmasoul.com`); (3) deploy-ul Calmasoul obișnuit (scriptul nu e în repo-ul ăsta), apoi `curl -sI https://www.calmasoul.com/ | grep -i last-modified` = data deploy-ului — pe 2026-11-16 un deploy nu ajunsese pe server; (4) verificare în browser pe `sa.calmasoul.com`, arabă și engleză.
- [ ] **Calmasoul SA — de la backend:** pagini legale / FAQ / About / Contact pentru SA (azi nu există în baza de date, în nicio limbă; textele sunt în `calmasoul_legal_review_ar.csv`); titlurile încă engleze în `language=ar` (32 audio type 6, articolele 1802–1807 și 1840–1845, unele descrieri video); typo „Meditation for Strees Relief”.
- [ ] **Calmasoul SA — abonare:** landing-ul Mobily vine separat → o linie în `registrationUrls.SA` (`wellness3.js`). Până atunci `/signup` intern.
- [ ] **SOS → `med-010`** (`AppSOSOverlay`): id mock, nu există în catalogul real, deci butonul de sesiune SOS nu merge pe nicio piață. Lăsat neschimbat (era marcat intenționat); de decis.
- [ ] **Movingvita RO** (alt repo: `webportal`, `portal_setup/Movingvita/views/Home.vue`): linkurile „Gestionează abonamentul/abonarea” ascunse pe RO — **necomis** la 2026-12-22 (în `webportal` mai e o modificare străină în `package.json`, de neatins).
