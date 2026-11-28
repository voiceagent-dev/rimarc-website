# RIMARC AI website

Source of **https://www.rimarcai.com**: a fast, static React site hosted free on GitHub Pages.
Demo and contact form entries are saved to a Google Sheet by a Google Apps Script, which also emails
an alert for every new entry.

**Full handover, accounts, architecture and how to make changes: see [CLAUDE.md](CLAUDE.md).**

## Quick start

```bash
npm ci
npm run dev -w client        # local preview at http://localhost:5173
npm run build -w client      # production build into client/dist (pre-renders every page)
npm run typecheck -w client
```

Push to `main` to publish: GitHub Actions builds the site and deploys it to GitHub Pages in about
two minutes (`.github/workflows/pages.yml`).

## Layout

| Folder | Contents |
|---|---|
| `client/` | The website (React 19, Vite 6, Tailwind CSS 4, React Router 7) |
| `google-sheets/` | Apps Script that saves form entries and sends email alerts (deployed manually; see CLAUDE.md) |
| `brand-kit/` | Logos, icons, link-preview image and HTML email signature |
| `scripts/` | Image optimisation and brand-kit generators |
| `server/` | Legacy Node/Express API from the Render era (not used by the live site) |
| `n8n/` | n8n workflow for live Vapi demo calls (future use) |

## Legacy Node server (optional)

`server/` is a hardened Express API (Zod validation, rate limits, CSRF checks, strict security headers,
22 tests) with demo modes `mock`, `live` (Vapi), `n8n` and `sheet`. It is only needed if the site moves
back to a host that runs Node (for example Render or Cloud Run): `cp .env.example .env`, set the values,
then `npm run build && npm start`, or use the `Dockerfile`. Run its tests with `npm test`.
