# REMO Letters Studio — "From Rahma" (رسائل رحمة)

A section where Rahma can write her own letters (pink Letter-01 theme), protect each
letter with her own password, add photos with captions ("Memories"), and edit or
delete them from inside the site.

- Production site ("To My Fav Person"): `7d3f9c2a-8b41-4f6e-9a52-1c0d5e8b7a93`
  - production env `def6ca78-075a-4da4-9a2d-efdfe2edf603` — https://site-def6ca78075a4da49a2defdfe2edf603.freebuff.page
  - storage: D1 `DB` + R2 `FILES`
- Trial site ("Remo Letters Studio (Trial)"): `a3b7c9e1-4f2d-4b8a-9c6e-1d5f7a2b9c34`
  - production env `cafae9af-67bf-438a-895e-5e13f655db8e` — https://remo-letters-studio-trial-jib0la.freebuff.site
  - storage: D1 `DB` + R2 `FILES`

## Files

- `worker.js` — Cloudflare Worker: serves static assets plus `/api/*` and `/media/*`.
- `studio.css`, `studio.js` — add-on UI injected into a copy of `index.html` at build
  time (hub section "رسائل رحمة", pink envelopes, password lock, 3D pink envelope
  opening with seal break + crumbs + flap + paper slide, Letter-01-style torn-paper
  sheet with swag / watermark / wax seal / corner ornaments and staggered lines,
  Memories photo grid + lightbox, editor, delete-code modal). The root `index.html`
  is not edited.
- `build.mjs` — builds `../trial-build/` and `../freebuff-sites-build/` (both
  gitignored): copies site assets, injects `studio.css` / `studio.js` into a copy of
  `index.html`, copies the worker and writes `manifest.json`.

## Build and deploy

```bash
node trial/build.mjs
```

Then deploy `trial-build/manifest.json` (trial site) or
`freebuff-sites-build/manifest.json` (production site) with the `sites` deploy tool
(production environment, new request id per deploy).

## API

- `GET /api/letters` — list (id, title, sender, photo count, theme, unlockAt, openCount; no body)
- `POST /api/backup` — full JSON backup of all letters + media + songs (needs `x-delete-code: 15240212`)
- `POST /api/letters` `{title, sender, body, password, theme, unlockAt}` — create; returns `{id, token}`
  - `theme` one of `rose | ivory | night | garden | moon | lace`
  - `unlockAt` is a future epoch-ms timestamp (0 = open now); before that, open returns 423 `{error:'locked', unlockAt}`
- `POST /api/letters/:id/open` — body `{password}` or `Authorization: Bearer <token>`;
  returns the letter, its media list and a fresh token. A password open increments `openCount`.
  After 5 wrong passwords from the same IP+letter, returns 429 `{error:'rate', retryAt}` for 5 minutes.
- `PUT /api/letters/:id` — update (Bearer token + `x-delete-code: 15240212`); optional new `password`, plus `theme` and `unlockAt`
- `DELETE /api/letters/:id` — delete letter + photos. Needs BOTH the Bearer token
  AND the delete code header `x-delete-code: 15240212` (set in `worker.js` as
  `DELETE_CODE`). Without the code the server answers 403 `delete-code`.
- `POST /api/letters/:id/media` — raw image or video body + `x-caption` header (Bearer token);
  images up to 8 MB, videos (`mp4/webm/quicktime/ogg`) up to 40 MB
- `PATCH /api/letters/:id/media/:mid` — update caption (Bearer token)
- `DELETE /api/letters/:id/media/:mid` — delete photo (Bearer token)
- `PUT /api/letters/:id/order` — reorder photos, body `{ ids: [...] }` (Bearer token)
- `POST /api/letters/:id/song` — raw audio body + `x-name` header (Bearer token); replaces any old song
- `DELETE /api/letters/:id/song` — remove the letter's song (Bearer token)
- `GET /media/:id` — serve photo/video from R2 (supports Range requests)
- `GET /song/:id` — serve song/audio from R2 (supports Range requests)

## Limits (trial)

- Up to 60 letters, 24 photos/videos per letter, 8 MB per uploaded photo (the browser resizes
  photos to max 1500 px JPEG before upload) and 40 MB per uploaded video.
- Passwords are checked on the server (salted SHA-256); tokens last 12 hours.
- Photo URLs are random 128-bit ids and are not password-gated. Do not use it
  for secrets.
