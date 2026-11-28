# RIMARC AI website: handover and working notes

This file is read automatically by Claude Code when it opens this repository. It describes how the
website works, every account and service it depends on, and the rules for making changes.
Last full review: 28 Nov 2026.

## 1. What this is

- **Live site:** https://www.rimarcai.com (the bare `rimarcai.com` redirects to www).
- **Purpose:** first-launch marketing site for RIMARC AI, focused on one product: the AI Voice Sales
  Agent. Visitors request a demo through a form; entries are saved to a Google Sheet and emailed.
- **Pages:** `/` (home), `/demos/ai-voice-sales-agent` (demo form + sample call), `/about`, `/contact`,
  `/privacy`, plus a 404 page. Unlisted helper page: `/email/signature.html` (Gmail signature).
- **Code:** https://github.com/voiceagent-dev/rimarc-website (public), branch `main`.

## 2. Accounts and services (who owns what)

| Service | Account / location | What it does |
|---|---|---|
| Domain `rimarcai.com` + DNS | GoDaddy | Points the domain to GitHub Pages; holds verification TXT records |
| Hosting | GitHub Pages, repo `voiceagent-dev/rimarc-website` | Serves the built site, free, HTTPS (Let's Encrypt), always on |
| Code + auto-publish | GitHub `voiceagent-dev` | Every push to `main` rebuilds and publishes in ~2 min (Actions → "Publish website") |
| Official email | `rimarcaiofficial@gmail.com` (free Gmail) | Contact address on the site, receives lead alerts, owns the sheet and script |
| Form storage | Google Sheet **"RIMARC Website Demo Leads"** in rimarcaiofficial's Drive, tabs `Leads` and `Contact` | One row per demo request / contact message |
| Form handler | Apps Script project **"RIMARC demo leads"**, bound to that sheet, deployed as a Web app (Execute as: Me, Access: Anyone) | Validates entries, saves rows, emails alerts |
| Search | Google Search Console, Domain property `rimarcai.com`, sole verified owner rimarcaiofficial | Indexing, sitemap |
| Brand kit | `brand-kit/` in this repo + shared Drive folder "RIMARC AI" | Logos, icons, link preview, email signature |

Retired (do not use): Render web service (deleted), the old sheet "My- RIMARC Website Demo Leads"
and its script deployment (archived), the Urban Acres Search Console access (removed).

### DNS records at GoDaddy (keep these)

| Type | Name | Value | Purpose |
|---|---|---|---|
| A | @ | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 | GitHub Pages |
| CNAME | www | voiceagent-dev.github.io | GitHub Pages |
| TXT | @ | google-site-verification=fbbSQT6twTpb-fWjF8vZy5XuJcABgmEq-1_t0is-kPs | Search Console ownership (rimarcaiofficial). Removing it removes ownership. |
| TXT | @ | canva-domain-verify=… | Canva |
| TXT | _dmarc | GoDaddy default | Email policy for the domain (no mailboxes on the domain today) |

GitHub repo → Settings → Pages: Source = GitHub Actions, custom domain `www.rimarcai.com`, Enforce HTTPS on.

## 3. How it works

```
Visitor ──► www.rimarcai.com (GitHub Pages: pre-rendered HTML + React)
              │  demo / contact form (browser POST, text/plain JSON)
              ▼
        Google Apps Script web app (VITE_LEADS_URL)
              │ validates · bot checks · 24 h duplicate check · 30/hour cap
              ├──► Google Sheet "RIMARC Website Demo Leads" (Leads / Contact tabs)
              └──► Email alert to rimarcaiofficial@gmail.com (reply-to = visitor)
```

- **Static site, no server.** Pages are pre-rendered to HTML at build time (fast first paint, readable
  by Google), then React takes over in the browser.
- **The forms post straight from the browser to Apps Script.** The URL is public by design; the script
  does all checking. The worst a spammer can do is add rows; nothing else is reachable.
- **Security in the page:** strict Content-Security-Policy as a `<meta>` tag in `client/index.html`
  (GitHub Pages can't send headers). It only allows our own files plus `script.google.com` /
  `script.googleusercontent.com` for the forms. Add a host there if a new external service is needed.

## 4. Tech stack

React 19 · TypeScript 5.8 · Vite 6 · Tailwind CSS 4 (`@utility` classes in `client/src/styles/index.css`) ·
React Router 7 · lucide-react icons · Inter variable font (self-hosted) · AVIF/WebP images made with Sharp ·
GitHub Actions + GitHub Pages · Google Apps Script. Node 22 for building.

## 5. Repository map

| Path | What's there |
|---|---|
| `client/src/pages/` | One file per page: Home, VoiceDemo, About, Contact, Privacy, NotFound |
| `client/src/sections/` | Home sections (`WhatItSolves.tsx`); `FutureSections.tsx` holds hidden Services/Demos sections for a later launch |
| `client/src/components/` | Layout (header/footer), Brand (logo, arc, Reveal fade-in), DemoCallForm, ContactForm, HeroAnimation, PhoneMockup, Picture |
| `client/src/data/site.ts` | Site name, contact email, LinkedIn URL, menu (`NAV`) |
| `client/src/data/seo.ts` | Title + description for every page (used in the browser and at build time) |
| `client/src/data/formOptions.ts` | Form choices (locations, purposes, configurations, dial codes). Must match the Apps Script lists. |
| `client/src/lib/api.ts` | `submitForm()`: sends forms to Apps Script (or `/api` when `VITE_LEADS_URL` is unset) |
| `client/index.html` | Page shell: meta tags, CSP, icons |
| `client/public/` | Static files: favicons, app icons, `og-image.png`, `robots.txt`, `site.webmanifest`, `images/`, `email/`, `.well-known/security.txt` |
| `client/scripts/prerender.mjs` | Writes `about.html` etc. with per-page meta, plus `sitemap.xml` |
| `google-sheets/demo-leads.gs` | Source of the Apps Script (validation, saving, email alerts) |
| `.github/workflows/pages.yml` | Build + publish; holds `VITE_LEADS_URL` |
| `brand-kit/` | Logo/icon SVG + PNG, link preview, `email-signature.html`, zip, README |
| `scripts/brand/` | Regenerates the brand kit and site icons from the header logo geometry |
| `scripts/optimize-images.mjs` | Downloads Unsplash photos and makes AVIF/WebP sizes + `images.json` |
| `server/` | **Legacy** Node/Express API from the Render era (mock / live Vapi / n8n / sheet modes, 22 tests). Not used by the live site; kept in case the site moves back to a Node host. |
| `n8n/` | Importable n8n workflow for live Vapi calls (future use) |
| `Dockerfile`, `.env.example` | For the legacy server only |

## 6. Making changes

### Run locally
```bash
npm ci                     # once
npm run dev -w client      # http://localhost:5173 (hot reload)
npm run build -w client    # full production build into client/dist (includes pre-render)
npm run typecheck -w client   # TypeScript check
```
In local dev the forms post to `/api` (no server running → they show a network error). To test forms
end to end, build with `VITE_LEADS_URL=<script URL>`; that writes real rows, so delete them afterwards.

### Publish
Commit and push to `main`. GitHub Actions builds and publishes; check **Actions → Publish website** for
a green tick, then hard-refresh the site (Cmd + Shift + R). Nothing else is needed.

### Common edits
| Change | Where |
|---|---|
| Text on a page | `client/src/pages/*.tsx` (home sections also in `client/src/sections/`) |
| Page title / Google description | `client/src/data/seo.ts` |
| Contact email, LinkedIn, menu | `client/src/data/site.ts` |
| Form options | `client/src/data/formOptions.ts` **and** the lists at the top of `google-sheets/demo-leads.gs` (then redeploy the script) |
| Colours, fonts, button styles | `client/src/styles/index.css` (`@theme` tokens, `@utility` classes) |
| New page | Add a route in `client/src/App.tsx`, a page in `client/src/pages/`, an entry in `client/src/data/seo.ts` (the sitemap updates itself) |
| Images | Add an Unsplash id to `scripts/optimize-images.mjs`, run `npm run images`, use `<Picture slug="…">` |
| Logo / icons | Edit `scripts/brand/make_brand_svgs.py`, then run the three commands in `brand-kit/README.md` |

### Changing the form handler (Apps Script): not automatic
Editing `google-sheets/demo-leads.gs` in git does **not** change the live script. After editing:
1. Signed in as rimarcaiofficial@gmail.com, open the sheet → Extensions → Apps Script.
2. Replace `Code.gs` with the new file, Save.
3. Deploy → Manage deployments → Edit (pencil) → Version: **New version** → Deploy. (Keeps the same URL.)
Only if a **new** deployment is created does the URL change; then update `VITE_LEADS_URL` in
`.github/workflows/pages.yml` and push. Alert recipient: `NOTIFY_EMAIL` at the top of the script
(empty = the script owner).

## 7. Rules for Claude Code sessions in this repo

- **Commit author:** set this once per new clone, before the first commit:
  `git config user.name "nit.megha" && git config user.email "nit.megha@gmail.com"`.
- Push to `main` only when the user asks for a change to go live; every push publishes the site.
- Never commit secrets (API keys, passwords, `.env`). The repository is public.
- Keep **one "Try a Live Demo" button on screen at a time**: the header button hides while a button
  marked `data-demo-cta` is visible and on the demo page. Mark any new in-page demo button with
  `data-demo-cta`, and don't add the demo back to the menu.
- Keep pages pre-renderable: no `window`/`document` access during render (only in `useEffect`).
  `Reveal` content must stay visible in the HTML.
- Don't use Danube / Shahrukhz or other client branding publicly, and don't publish internal price lists.
- Before pushing: typecheck and `npm run build -w client` must pass. Check the page in a browser
  (Playwright is available in Claude Code cloud sessions) for layout and console errors.
- After pushing: confirm the Actions run succeeded and the live page shows the change.

## 8. Working from another Claude Code session

- **Claude Code on the web / app (claude.ai/code):** start a new session and choose the repository
  `voiceagent-dev/rimarc-website`. The Claude GitHub App must be installed on the `voiceagent-dev`
  account with access to this repo (GitHub → Settings → Applications → Claude → Configure) so the
  session can push. This file loads automatically; just describe the change.
- **Claude Code on your computer:** `git clone https://github.com/voiceagent-dev/rimarc-website.git`,
  `cd rimarc-website`, `npm ci`, then run `claude` in that folder. Pushing needs your computer to be
  signed in to GitHub as voiceagent-dev (for example `gh auth login`).
- Things a session cannot do for you (needs your login): GoDaddy DNS, Google Apps Script deploys,
  Search Console, Gmail settings, GitHub repository settings.

## 9. History (how it was built)

1. Designed in Canva (rimarcdemo.my.canva.site); brand "RIMARC AI · Automate Beyond Limits", logo "Arc Beyond".
2. Built as React + a secure Node/Express API (Zod validation, rate limits, CSRF checks, Helmet headers),
   with a live Vapi voice-call demo (left in mock mode; the phone line had one-way audio).
3. Hosted on Render (Docker) with GoDaddy DNS; then pre-rendering was added for speed and Google.
4. Forms switched to saving into a Google Sheet; hosting moved to free GitHub Pages; Render deleted.
5. Calls to action simplified to one demo button on screen; brand kit, icons and link preview rebuilt
   to match the header logo; email alerts added; everything moved to rimarcaiofficial@gmail.com;
   Search Console ownership moved to rimarcaiofficial.

## 10. Open items

- Google indexing: "Discovered – currently not indexed" (new domain). Use Pages → Validate fix and
  URL inspection → Request indexing for `/` and `/demos/ai-voice-sales-agent`; add links from LinkedIn,
  Instagram, a Google Business Profile and directories.
- `SITE.linkedin` in `client/src/data/site.ts` is a placeholder URL; replace it with the real company page.
- Live AI calls: when a working phone line exists, an n8n workflow can watch the sheet for new rows and
  start the Vapi call (see `n8n/`), with no change to the website.
