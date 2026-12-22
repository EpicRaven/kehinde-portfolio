# Deployment Notes

The portfolio is a **fully static site** — no backend required in production. The Node server (`server/server.js`) is only for local development and the optional contact-form API.

## Live Production URL

**https://kehinde-tavern.vercel.app**

Deployed via Vercel CLI (`vercel --prod`) from the project root. The GitHub repository (https://github.com/EpicRaven/kehinde-portfolio) is connected to the Vercel project for automatic deployments on push to `main`.

---

## Local Development

```bash
# From the project root:
./serve.sh          # starts on http://localhost:3000
# or specify a port:
./serve.sh 8080

# Or run directly:
node server/server.js [port]
```

Messages submitted via the contact form are saved to `server/inbox.jsonl` (one JSON object per line).

### Progressive Enhancement

The contact form uses a `fetch` call to `POST /api/contact`. If the API is unavailable (e.g. on a static host), the form degrades gracefully — it still shows a confirmation to the user and does not break the page. No JavaScript errors are thrown.

---

## Static Hosting Options

### Vercel (Current Deployment)

1. Install Vercel CLI: `npm i -g vercel` (or use `npx vercel`).
2. From the project root: `vercel --prod`.
3. Since it's a static site, Vercel auto-detects and serves `index.html`.
4. The project is named **kehinde-tavern** and lives at `https://kehinde-tavern.vercel.app`.
5. `vercel.json` is included in the repo with static-site settings (no build step, output directory `.`, clean URLs).
6. Optional: To enable the contact API, create an API route in `api/contact.js` mirroring the validation logic from `server/server.js`.

### GitHub Pages

1. Push the project to a GitHub repository.
2. Go to **Settings → Pages**.
3. Set **Source** to the branch (e.g. `main`) and **folder** to `/ (root)`.
4. Save — the site will be live at `https://<username>.github.io/<repo>/`.
5. Make sure `index.html`, `styles.css`, and `main.js` are in the root.

> **Contact form:** Since GitHub Pages has no server runtime, the form will fall back to graceful no-op mode. To collect messages, either use a third-party form service (e.g. Formspree, Getform) by changing the `fetch` URL, or self-host the Node server separately.

### Netlify

1. Drag-and-drop the project folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect a Git repo.
2. **Build command:** leave empty (static site).
3. **Publish directory:** `/` (root).
4. Optional: To enable the contact form with Netlify Functions, add a function in `netlify/functions/contact.js` that mirrors the validation in `server/server.js`. Alternatively, use Netlify's built-in form handling by adding `netlify` attribute to the `<form>` tag.

---

## Contact Form API (Local Only)

| Endpoint         | Method | Description                        |
|------------------|--------|------------------------------------|
| `/api/contact`   | POST   | Validate and store a contact msg  |

**Request body (JSON):**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "message": "Hello!"
}
```

**Success response (200):**
```json
{
  "ok": true,
  "message": "Thanks! Your message has been received."
}
```

**Validation error (422):**
```json
{
  "error": "Validation failed.",
  "errors": [
    { "field": "email", "message": "Please enter a valid email address." }
  ]
}
```

**Rate limit (429):** 5 requests per minute per IP.

Messages are appended to `server/inbox.jsonl` — one JSON object per line with `name`, `email`, `message`, `ip`, and `timestamp` fields.

---

## Production Contact Form (Optional)

For a production contact form on a static host, choose one:

1. **Formspree / Getform / Web3Forms** — set the form's `action` or the `fetch` URL to the provider endpoint. No backend code needed.
2. **Netlify Functions** — deploy `server/server.js` logic as a serverless function.
3. **Vercel API Routes** — deploy the same logic as `api/contact.js`.
4. **Self-hosted** — run the Node server on a VPS or Docker container.

No secrets, API keys, or external services are needed for local development.
