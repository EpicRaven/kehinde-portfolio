# Kehinde Ogunrotimi — AI Platform Engineer Portfolio

Single-page portfolio for Kehinde Ogunrotimi, an AI Platform Engineer / Data Science undergraduate based in Oye-Ekiti, Nigeria.

**Live site:** https://kehinde-tavern.vercel.app

Fully static — no build step, no framework, no dependencies. Runs over `http://` (local server) and degrades gracefully over `file://`.

## Quick start

```bash
./serve.sh                  # http://localhost:3000
# or a specific port:
./serve.sh 8080
# or directly:
node server/server.js 4366
```

Then open the printed URL.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Single-page markup, inline SVG icon sprite, semantic sections |
| `styles.css` | All styling: layout, theme, animations, reduced-motion support |
| `main.js` | Vanilla JS: scroll reveal, nav, contact form, content rendering |
| `data/content.json` | Single source of truth for copy, projects, skills, experience, socials |
| `assets/` | favicon, og-image, resume PDF |
| `server/server.js` | Local dev server + `/api/contact` (appends to `server/inbox.jsonl`) |
| `vercel.json` | Vercel deployment config (static site, no build step) |
| `tests/verify.mjs` | Zero-dependency automated checks (52 checks) |
| `DEPLOY.md` | Static hosting + contact-form options |

## Editing content

Most visible text lives in `data/content.json`. `main.js` renders it at load; if the JSON can't be fetched (e.g. `file://`), `index.html` falls back to its inline markup. Keep the two roughly in sync when you change the hero or section headings.

## Verification

```bash
node tests/verify.mjs
```

## Deployment

The site is static and deployed on Vercel at **https://kehinde-tavern.vercel.app**. The GitHub repository (https://github.com/EpicRaven/kehinde-portfolio) is connected to the Vercel project — pushes to `main` trigger automatic deployments. The Node server is only for local development and the contact form. See `DEPLOY.md` for full hosting details.

## Design tone

This should read as a real engineer's portfolio, not a template. See `docs/DESIGN-NOTES.md` for the de-templating checklist.
