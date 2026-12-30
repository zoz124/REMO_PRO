# REMO Letters Studio — trial site ("From Remo")

A separate trial site where Remo can write her own letters (pink Letter-01 theme),
protect each letter with her own password, add photos with captions ("Memories"),
and edit or delete them from inside the site. The main published site
(`To My Fav Person`) is not changed by this folder.

- Site: `Remo Letters Studio (Trial)`
- Site ID: `a3b7c9e1-4f2d-4b8a-9c6e-1d5f7a2b9c34`
- Environment: `production` (`cafae9af-67bf-438a-895e-5e13f655db8e`)
- URL: https://remo-letters-studio-trial-jib0la.freebuff.site
- Storage: D1 `DB` (letters, media rows) + R2 `FILES` (photos)

## Files

- `worker.js` — Cloudflare Worker: serves static assets plus `/api/*` and `/media/*`.
- `studio.css`, `studio.js` — add-on UI injected into the trial copy of `index.html`
  (hub section "رسائل ريمو", pink envelopes, password lock, letter sheet, Memories
  grid, lightbox, editor). The main `index.html` is not edited.
- `build.mjs` — builds `../trial-build/` (gitignored): copies the site assets,
  injects `studio.css` / `studio.js` into a copy of `index.html`, copies the worker
  and writes `manifest.json`.

## Build and deploy

```bash
node trial/build.mjs
```

Then deploy `trial-build/manifest.json` to the trial site above (production
environment) with the `sites` deploy tool. Producing a new build needs a new
request id.

## API

- `GET /api/letters` — list (id, title, sender, photo count; no body)
- `POST /api/letters` `{title, sender, body, password}` — create; returns `{id, token}`
- `POST /api/letters/:id/open` — body `{password}` or `Authorization: Bearer <token>`;
  returns the letter, its media list and a fresh token
- `PUT /api/letters/:id` — update (Bearer token); optional new `password`
- `DELETE /api/letters/:id` — delete letter + photos (Bearer token)
- `POST /api/letters/:id/media` — raw image body + `x-caption` header (Bearer token)
- `PATCH /api/letters/:id/media/:mid` — update caption (Bearer token)
- `DELETE /api/letters/:id/media/:mid` — delete photo (Bearer token)
- `GET /media/:id` — serve photo from R2

## Limits (trial)

- Up to 60 letters, 24 photos per letter, 8 MB per uploaded photo
  (the browser resizes photos to max 1500 px JPEG before upload).
- Passwords are checked on the server (salted SHA-256); tokens last 12 hours.
- Photo URLs are random 128-bit ids and are not password-gated. Do not use it
  for secrets.
