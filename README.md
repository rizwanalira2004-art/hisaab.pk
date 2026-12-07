# Hisaab.pk — local build, NOT live

Free online calculators for Pakistan. Static HTML/CSS/JS — no backend, no
database. Planned domain: **hisaab.pk** (NOT purchased yet). This folder is
the site; upload it to hosting when ready.

**Build finished:** 7 December 2026 — final verification + packaging done.
49 English pages, 26 tools, 9 blog articles. **Update 7 December 2026:**
3 languages — English (default) + Urdu (`/ur/`, 22 pages) + Arabic (`/ar/`,
22 pages), language switcher in every header, bigger 4-column footer on
every page, SEO copyright line on every page, hreflang en/ur/ar on all
translated pages. **Total: 93 pages.** See "Tests run" below.

## How to preview locally

Option A — simple server (recommended, so all pages and links work):

```bash
cd ~/workspace/hisaab-pk
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.

Option B — open `index.html` directly in a browser (double-click). Pages
work, but the clean `/zakat-calculator/` folder URLs only resolve properly
through a server.

## Design

- Colours: white backgrounds/cards, green primary `#0b5e3a` (header, buttons,
  links, heading accents), yellow accent `#ffc107` / `#f7b500` (search button,
  badges, active-nav underline, highlights).
- Font: Poppins via Google Fonts, loaded in every page's `<head>`, fallback
  `'Poppins', system-ui, -apple-system, 'Segoe UI', sans-serif`.
- One shared stylesheet: `assets/style.css`, used by every page.
- Same header on every page: logo `hisaab.pk` + nav Home, All Tools, About Us,
  Contact Us. Same footer: About Us, Contact Us, Blog, 6 category links,
  Privacy Policy, Terms of Use, Disclaimer + copyright line.

## Languages (added 7 Dec 2026)

- **English is the default** — every page has `lang="en"`. Urdu and Arabic
  are options, not the default.
- **Urdu (`/ur/`)** — 22 pages: home, all-tools, 11 tools (zakat, zakat-on-gold,
  nisab, fitrana, ushr, salary-tax, take-home-pay, electricity-bill, gold,
  tola-gram, ups-backup), blog index + 3 posts (zakat guide, salary-tax
  guide, gold price guide), about, contact, 3 legal pages. RTL
  (`lang="ur" dir="rtl"`), Noto Nastaliq Urdu font, translated tool JS
  (`assets/*-ur.js`, same math, Urdu status strings).
- **Arabic (`/ar/`)** — same 22 pages. RTL (`lang="ar" dir="rtl"`),
  Noto Naskh Arabic font, translated tool JS (`assets/*-ar.js`).
- **Why these languages:** Pakistan (Urdu/English) is the core market;
  Saudi Arabia + UAE (Arabic) are the biggest overseas-Pakistani search
  markets (zakat, gold, salary tax) — Saudi ~1.94M overseas Pakistanis /
  $9.78B remittances FY26, UAE ~0.93M / $8.81B; UK/USA/Canada (English)
  next. Hindi/Bengali/Malay are possible future options, not built.
- **Switcher:** English / اردو / العربية in the header of every page.
  On a page with a translation it links to that page's other-language
  version; otherwise to that language's homepage.
- **SEO:** hreflang en/ur/ar + x-default on all 66 translated pages;
  canonicals point to each language version's own URL.
- **Footer:** 4 columns on every page (About blurb + language note /
  Popular Tools / Categories / Company + Legal) + bottom bar with the
  SEO copyright line (kept in English on ALL pages, including ur/ar)
  and "Made for Pakistan — Free tools, no sign-up." (translated on ur/ar).
  The copyright year auto-updates with a tiny JS snippet (2026 fallback).

## File structure

```
hisaab-pk/
├── index.html                  Homepage (live search over all 26 tools, 6 categories, popular tools, blog teaser)
├── all-tools/index.html        All 26 tools grouped by category, with live search
├── assets/
│   ├── style.css               Shared stylesheet (white/green/yellow, Poppins)
│   └── *.js                    One logic file per tool (zakat.js, salary-tax.js, ...)
├── zakat-calculator/           Zakat Calculator Pakistan (first tool)
├── zakat-on-gold/              Zakat on Gold Calculator
├── nisab-calculator/           Nisab Calculator
├── fitrana-calculator/         Fitrana Calculator
├── ushr-calculator/            Ushr Calculator
├── salary-tax-calculator/      Salary Tax Calculator 2026-27
├── take-home-pay-calculator/   Take Home Pay Calculator
├── filer-vs-non-filer-calculator/
├── bank-profit-tax-calculator/ Bank Profit Tax (WHT) Calculator
├── eobi-pension-calculator/    EOBI Pension Calculator
├── ups-backup-calculator/      UPS Backup Time Calculator
├── net-billing-calculator/     Net Billing Calculator
├── solar-panel-calculator/     Solar Panel Calculator
├── electricity-bill-calculator/
├── tola-gram-converter/        Tola to Gram Converter
├── gold-calculator/            Gold Calculator Pakistan
├── silver-price-calculator/    Silver Price Calculator
├── sar-to-pkr/                 SAR to PKR Converter
├── usd-to-pkr/                 USD to PKR Converter
├── merit-calculator/           Merit Calculator (MDCAT / NUST / ECAT)
├── prayer-times/               Prayer Times Pakistan
├── token-tax-calculator/       Token Tax Calculator Punjab
├── gas-bill-calculator/        Gas Bill Calculator (SNGPL / SSGC)
├── cgpa-to-percentage-calculator/
├── words-to-minutes-calculator/
├── case-converter/             Case Converter
├── zakat/index.html            Category: Zakat & Islamic Finance (5 tools)
├── tax-salary/index.html       Category: Tax & Salary (5 tools)
├── electricity-solar/index.html
│                               Category: Electricity, Solar & UPS (4 tools)
├── gold-currency/index.html    Category: Gold & Currency (5 tools)
├── pakistan-tools/index.html   Category: Pakistan Tools (4 tools)
├── general/index.html          Category: General Calculators (3 tools)
├── blog/
│   ├── index.html              Blog listing — all 9 articles
│   ├── how-to-calculate-zakat/
│   ├── zakat-on-gold-jewellery/
│   ├── fitrana-amount-2026/
│   ├── salary-tax-slabs-2026-27/
│   ├── how-electricity-bill-calculated/
│   ├── how-to-calculate-mdcat-aggregate/
│   ├── tola-gram-masha-ratti/
│   ├── gold-price-pakistan-guide/
│   └── ups-backup-time-guide/
├── about/index.html
├── contact/index.html          Contact form — DEMO, not connected to email yet
├── privacy-policy/index.html
├── terms/index.html
├── disclaimer/index.html
├── sitemap.xml                 49 URLs — regenerated 7 Dec 2026, matches disk exactly
├── robots.txt                  Allow all + sitemap reference
├── off-page-seo-guide.md       Backlink/content plan for after launch (NOT part of the live site)
├── DECISIONS-NEEDED.md         Everything the owner still has to decide (NOT part of the live site)
└── */seo-notes.md              Per-cluster keyword research, competitor notes, open items
```

**Total files in this folder:** 86 (49 HTML pages + 25 JS files + 1 CSS +
sitemap.xml + robots.txt + this README + off-page guide + decisions file +
6 cluster seo-notes.md files).

**Note:** `off-page-seo-guide.md`, `DECISIONS-NEEDED.md`, `README.md` and
the `*/seo-notes.md` files are working notes for the owner — they can be
uploaded or left out of `public_html`; they are not linked from any page.

## URL map (49 pages)

| Section | URLs |
|---|---|
| Home | `/` |
| All Tools | `/all-tools/` |
| Categories (6) | `/zakat/`, `/tax-salary/`, `/electricity-solar/`, `/gold-currency/`, `/pakistan-tools/`, `/general/` |
| Tools (26) | See table below |
| Blog | `/blog/` + 9 articles |
| Info | `/about/`, `/contact/` |
| Legal | `/privacy-policy/`, `/terms/`, `/disclaimer/` |

### 26 tools, all top-level

| Category | Tools |
|---|---|
| Zakat & Islamic Finance (`/zakat/`) | `/zakat-calculator/`, `/zakat-on-gold/`, `/nisab-calculator/`, `/fitrana-calculator/`, `/ushr-calculator/` |
| Tax & Salary (`/tax-salary/`) | `/salary-tax-calculator/`, `/take-home-pay-calculator/`, `/filer-vs-non-filer-calculator/`, `/bank-profit-tax-calculator/`, `/eobi-pension-calculator/` |
| Electricity, Solar & UPS (`/electricity-solar/`) | `/electricity-bill-calculator/`, `/solar-panel-calculator/`, `/ups-backup-calculator/`, `/net-billing-calculator/` |
| Gold & Currency (`/gold-currency/`) | `/tola-gram-converter/`, `/gold-calculator/`, `/silver-price-calculator/`, `/sar-to-pkr/`, `/usd-to-pkr/` |
| Pakistan Tools (`/pakistan-tools/`) | `/merit-calculator/`, `/prayer-times/`, `/token-tax-calculator/`, `/gas-bill-calculator/` |
| General (`/general/`) | `/cgpa-to-percentage-calculator/`, `/words-to-minutes-calculator/`, `/case-converter/` |

### 9 blog articles

| Article | URL |
|---|---|
| How to Calculate Zakat in Pakistan — Step by Step Guide | `/blog/how-to-calculate-zakat/` |
| Zakat on Gold Jewellery in Pakistan — Hanafi vs Other Schools | `/blog/zakat-on-gold-jewellery/` |
| Fitrana Amount 2026 in Pakistan — Rates, Who Pays & When to Pay | `/blog/fitrana-amount-2026/` |
| FBR Salary Tax Slabs 2026-27 Pakistan — Full Table & Examples | `/blog/salary-tax-slabs-2026-27/` |
| How Your Electricity Bill Is Calculated in Pakistan (2026) | `/blog/how-electricity-bill-calculated/` |
| How to Calculate MDCAT Aggregate in Pakistan — Formula & Examples | `/blog/how-to-calculate-mdcat-aggregate/` |
| Tola, Masha, Ratti, Gram & Ounce — Pakistani Gold Weight Units Explained | `/blog/tola-gram-masha-ratti/` |
| Gold Price in Pakistan: Per Tola, Per Gram, and How It Is Calculated | `/blog/gold-price-pakistan-guide/` |
| UPS Backup Time: How Long Will Your UPS Last? (Pakistan Guide) | `/blog/ups-backup-time-guide/` |

Old nested URLs (`/zakat/zakat-on-gold/`, `/tax/...`, `/electricity/...`,
`/gold-currency/...`, `/pakistan-tools/...`, `/general/...`) no longer exist —
every internal link, canonical, breadcrumb and JSON-LD URL was rewritten to
the new top-level slugs on 7 Dec 2026. Final verification found zero links
to old nested paths.

## SEO included (on-page + technical)

- Clean top-level folder URLs for all 26 tools + 6 category pages + All Tools
- Title + meta description + canonical on every page
- Open Graph tags on every page
- JSON-LD: WebSite + Organization (home), CollectionPage + BreadcrumbList
  (category / All Tools pages), SoftwareApplication + FAQPage + BreadcrumbList
  (tool pages), Article + BreadcrumbList (blog articles)
- `sitemap.xml` (49 URLs, matches disk exactly) + `robots.txt` (allow all +
  sitemap reference)
- Mobile-friendly, fast, "last updated" dates
- Internal linking: homepage → categories → tools → blog articles → tools
- Live search on homepage and All Tools page (filters by tool name + keywords)
- Off-page plan for after launch: `off-page-seo-guide.md` (backlinks,
  social routine, guest posts, content calendar, what NOT to do)

## Zakat calculator — how the maths works

- Zakat = 2.5% × (zakatable assets − short-term debts), only if net wealth
  ≥ nisab and held for one lunar year.
- 1 tola = 11.6638 g. Gold nisab = 87.48 g (7.5 tola). Silver nisab =
  612.36 g (52.5 tola). Silver nisab is the default.
- Example rates pre-filled in the tool are from 7 December 2026
  (gold Rs 35,100/g, silver Rs 454/g) — the page tells the user to update
  them with today's rate. Bank-deduction nisab 2026: Rs 503,529.
- Logic lives in `assets/zakat.js` and is unit-tested in Node (see below).

**Gold figure note (verified, do NOT "fix"):** the original brief said
1 tola at Rs 35,100/g = "Rs 409,434.60". That is wrong. The correct figure
is 11.6638 × 35,100 = **Rs 409,399.38**, and that is what the code and the
gold-price article show (Rs 409,399). The code is right; the brief was not.

## How to deploy later (when you are ready)

1. Buy the domain `hisaab.pk` and a basic shared hosting plan.
2. Point the domain to the hosting (nameservers from the host).
3. Upload the whole `hisaab-pk/` folder contents to the hosting `public_html`
   (File Manager or FTP). The ready-made zip is
   `~/workspace/your_files/hisaab-pk-complete.zip`.
4. Before going live: connect the contact form to a real email address
   (replace the demo notice on `contact/index.html` — the owner must supply
   the address; see `DECISIONS-NEEDED.md`), update the gold/silver example
   rates with the day's rates, add Google Analytics + Search Console, submit
   `sitemap.xml`, and apply for AdSense when there is enough content and
   traffic.
5. Off-page SEO (backlinks, sharing) starts after launch — see
   `off-page-seo-guide.md`. It is not code.
6. Decisions the owner still has to make are listed in
   `DECISIONS-NEEDED.md` — read it before launch. The most time-critical:
   the prayer-times page goes stale on 1 Jan 2027 and needs a January 2027
   rebuild (or a live calculator) plus a Ramadan 2027 timetable.

## Tests run (7 Dec 2026)

- Node tests on `assets/zakat.js`:
  - (a) Rs 1,000,000 net wealth → Rs 25,000 zakat ✓
  - (b) Rs 100,000 wealth (below silver nisab) → no zakat due ✓
  - (c) Gold-only 10 tola at Rs 35,000/g → gold value Rs 4,082,330,
        gold nisab Rs 3,061,800 → zakat Rs 102,058.25 ✓
- Foundation restructure (7 Dec 2026): all 25 nested tool pages moved to
  top-level slugs, old folders deleted, every internal link rewritten.
  Verification: 1,278 internal links checked — 0 broken; Poppins font link
  present in all 47 HTML files; zero links to old nested paths remain;
  local server check — homepage, All Tools, all 6 category pages and all
  26 tool pages return HTTP 200.
- Final verification + packaging (7 Dec 2026):
  - **Link sweep:** 1,810 internal references checked across all 49 HTML
    files (hrefs, srcs, canonicals, JSON-LD URLs, CSS/JS references) —
    **0 broken**; Poppins Google Fonts link present in all 49 HTML files;
    0 references to old nested paths.
  - **HTTP sweep:** local server (`python3 -m http.server`) — 77 URLs
    checked (homepage, All Tools, 6 categories, 26 tools, blog index + 9
    posts, about, contact, 3 legal pages, sitemap.xml, robots.txt,
    style.css, all 25 JS files) — **0 non-200**.
  - **Blog listing:** all 9 articles now listed on `/blog/` (was 1).
  - **Sitemap:** regenerated — 49 URLs, verified to match disk exactly
    (1 home + 1 all-tools + 6 categories + 26 tools + 1 blog index + 9
    posts + 2 info + 3 legal).
  - **Zip:** one complete zip created — see below.

## What is still placeholder / not decided

- Contact form is a demo — it shows a thank-you note but sends nothing.
- No contact email, phone number or social links anywhere on the site —
  the owner must supply them (see `DECISIONS-NEEDED.md` §1).
- The gold/silver example rates in the calculators must be updated with
  today's rates at launch, and re-checked regularly.
- Prayer times page: December 2026 timetable only — goes stale 1 Jan 2027.
- No live browser visual check was possible during this build (subagents
  have no live browser) — do a final visual check in a real browser
  before launch.
- All other open items: see `DECISIONS-NEEDED.md` (40 items, including
  live-rates API vs manual routine, madhab selector spec, DSS/duty/PTV in
  the bill calculator, Section 153 calculator, EOBI contribution
  calculator, daily rate-update routine, and new-tool ideas).

## Deliverable

One complete zip: `~/workspace/your_files/hisaab-pk-complete.zip`
— contains the full contents of this folder (86 files), nothing else.
Verified 7 Dec 2026: unzips cleanly and matches the folder.
