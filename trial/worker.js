// REMO Letters Studio (trial) — static assets + password-protected letters API (D1 + R2).

const enc = new TextEncoder();
const J = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
});

const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const rid = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const clean = (v, max) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const pwHash = (pw, salt) => sha(`remo-letter::${salt}::${pw}`);

async function hmac(keyStr, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
async function issueToken(id, hash) {
  const exp = Date.now() + 12 * 3600 * 1000;
  return `${exp}.${await hmac(hash, `${id}.${exp}`)}`;
}
async function tokenOk(tok, id, hash) {
  if (!tok || typeof tok !== 'string') return false;
  const i = tok.indexOf('.');
  if (i < 1) return false;
  const exp = tok.slice(0, i), sig = tok.slice(i + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const want = await hmac(hash, `${id}.${exp}`);
  let d = want.length ^ sig.length;
  for (let k = 0; k < Math.min(want.length, sig.length); k++) d |= want.charCodeAt(k) ^ sig.charCodeAt(k);
  return d === 0;
}
const bearer = req => {
  const h = req.headers.get('authorization') || '';
  return h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : '';
};

let schema = null;
function ensure(env) {
  if (!schema) {
    schema = (async () => {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS letters (id TEXT PRIMARY KEY, title TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)').run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, letter_id TEXT NOT NULL, r2_key TEXT NOT NULL, mime TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS songs (id TEXT PRIMARY KEY, letter_id TEXT NOT NULL UNIQUE, r2_key TEXT NOT NULL, mime TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)").run();
    })().catch(e => { schema = null; throw e; });
  }
  return schema;
}

const DELETE_CODE = '15240212';
const MAX_LETTERS = 60;
const MAX_PHOTOS = 24;
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_SONG_BYTES = 15 * 1024 * 1024;
const AUDIO_MIMES = new Set(['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/flac', 'audio/x-m4a']);

async function letterRow(env, id) {
  return env.DB.prepare('SELECT * FROM letters WHERE id = ?').bind(id).first();
}
async function mediaList(env, id) {
  const r = await env.DB.prepare('SELECT id, caption FROM media WHERE letter_id = ? ORDER BY sort ASC, created_at ASC').bind(id).all();
  return (r.results || []).map(m => ({ id: m.id, caption: m.caption, url: `/media/${m.id}` }));
}
async function mediaCount(env, id) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS c FROM media WHERE letter_id = ?').bind(id).first();
  return (r && r.c) || 0;
}
async function songFor(env, letterId) {
  const s = await env.DB.prepare('SELECT id, mime, name, size FROM songs WHERE letter_id = ?').bind(letterId).first();
  return s ? { id: s.id, mime: s.mime, name: s.name || 'أغنية الجواب', size: s.size || 0, url: `/song/${s.id}` } : null;
}
function badOrigin(req) {
  const o = req.headers.get('origin');
  if (!o) return false;
  try { return new URL(o).origin !== new URL(req.url).origin; } catch (_) { return true; }
}
const readJson = async req => { try { return await req.json(); } catch (_) { return null; } };

async function handleApi(req, env, url) {
  await ensure(env);
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/health' && m === 'GET') {
    return J({ ok: true, db: !!env.DB, files: !!env.FILES });
  }

  // ---- list letters (public: title/sender/photo count only) ----
  if (p === '/api/letters' && m === 'GET') {
    const rows = await env.DB.prepare(`SELECT l.id, l.title, l.sender, l.created_at, l.updated_at,
      (SELECT COUNT(*) FROM media md WHERE md.letter_id = l.id) AS photo_count,
      (SELECT COUNT(*) FROM songs sg WHERE sg.letter_id = l.id) AS song_count
      FROM letters l ORDER BY l.created_at DESC`).all();
    return J({
      letters: (rows.results || []).map(r => ({
        id: r.id, title: r.title, sender: r.sender,
        createdAt: r.created_at, updatedAt: r.updated_at, photoCount: r.photo_count || 0,
        hasSong: (r.song_count || 0) > 0
      }))
    });
  }

  // ---- create letter ----
  if (p === '/api/letters' && m === 'POST') {
    if (badOrigin(req)) return J({ error: 'origin' }, 403);
    const b = await readJson(req) || {};
    const title = clean(b.title, 120);
    const sender = clean(b.sender, 120) || 'Rahma';
    const body = clean(b.body, 20000);
    const pw = typeof b.password === 'string' ? b.password.trim() : '';
    if (!title) return J({ error: 'title' }, 400);
    if (!body) return J({ error: 'body' }, 400);
    if (pw.length < 3 || pw.length > 100) return J({ error: 'password' }, 400);
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS c FROM letters').first();
    if (((cnt && cnt.c) || 0) >= MAX_LETTERS) return J({ error: 'full' }, 400);
    const id = rid(8), salt = rid(8), hash = await pwHash(pw, salt), now = Date.now();
    await env.DB.prepare('INSERT INTO letters (id, title, sender, body, salt, hash, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, title, sender, body, salt, hash, now, now).run();
    return J({ id, token: await issueToken(id, hash) }, 201);
  }

  const mm = p.match(/^\/api\/letters\/([a-f0-9]{4,64})(?:\/(open|media|song|order)(?:\/([a-f0-9]{4,64}))?)?$/);
  if (!mm) return J({ error: 'not found' }, 404);
  const id = mm[1], action = mm[2] || '', mid = mm[3] || '';
  const row = await letterRow(env, id);
  if (!row) return J({ error: 'not found' }, 404);

  // ---- open letter (password or valid token) ----
  if (action === 'open' && m === 'POST') {
    let ok = false;
    const tok = bearer(req);
    if (tok) {
      ok = await tokenOk(tok, id, row.hash);
    } else {
      const b = await readJson(req) || {};
      const pw = typeof b.password === 'string' ? b.password.trim() : '';
      if (pw) ok = (await pwHash(pw, row.salt)) === row.hash;
    }
    if (!ok) return J({ error: 'wrong' }, 403);
    return J({
      letter: { id: row.id, title: row.title, sender: row.sender, body: row.body, createdAt: row.created_at, updatedAt: row.updated_at },
      media: await mediaList(env, id),
      song: await songFor(env, id),
      token: await issueToken(id, row.hash)
    });
  }

  // ---- everything below needs the letter's token ----
  if (m !== 'GET' && badOrigin(req)) return J({ error: 'origin' }, 403);
  if (!(await tokenOk(bearer(req), id, row.hash))) return J({ error: 'auth' }, 403);

  // ---- update letter ---- needs the delete code too
  if (!action && m === 'PUT') {
    const b = await readJson(req) || {};
    const code = (req.headers.get('x-delete-code') || (typeof b.deleteCode === 'string' ? b.deleteCode : '')).trim();
    if (code !== DELETE_CODE) return J({ error: 'delete-code' }, 403);
    const title = clean(b.title, 120);
    const sender = clean(b.sender, 120) || 'Rahma';
    const body = clean(b.body, 20000);
    if (!title) return J({ error: 'title' }, 400);
    if (!body) return J({ error: 'body' }, 400);
    let salt = row.salt, hash = row.hash, newTok = null;
    const pw = typeof b.password === 'string' ? b.password.trim() : '';
    if (pw) {
      if (pw.length < 3 || pw.length > 100) return J({ error: 'password' }, 400);
      salt = rid(8); hash = await pwHash(pw, salt);
      newTok = await issueToken(id, hash);
    }
    await env.DB.prepare('UPDATE letters SET title = ?, sender = ?, body = ?, salt = ?, hash = ?, updated_at = ? WHERE id = ?')
      .bind(title, sender, body, salt, hash, Date.now(), id).run();
    return J({ ok: true, token: newTok });
  }

  // ---- delete letter (with its photos) — needs the delete code ----
  if (!action && m === 'DELETE') {
    let code = (req.headers.get('x-delete-code') || '').trim();
    if (!code) { const b = await readJson(req); if (b && typeof b.deleteCode === 'string') code = b.deleteCode.trim(); }
    if (code !== DELETE_CODE) return J({ error: 'delete-code' }, 403);
    const rows = await env.DB.prepare('SELECT r2_key FROM media WHERE letter_id = ?').bind(id).all();
    for (const r of (rows.results || [])) {
      try { await env.FILES.delete(r.r2_key); } catch (_) { }
    }
    const srow = await env.DB.prepare('SELECT r2_key FROM songs WHERE letter_id = ?').bind(id).first();
    if (srow) { try { await env.FILES.delete(srow.r2_key); } catch (_) { } }
    await env.DB.prepare('DELETE FROM media WHERE letter_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM songs WHERE letter_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM letters WHERE id = ?').bind(id).run();
    return J({ ok: true });
  }

  // ---- upload photo (raw image body) ----
  if (action === 'media' && !mid && m === 'POST') {
    const mime = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!MIMES.has(mime)) return J({ error: 'mime' }, 400);
    if (await mediaCount(env, id) >= MAX_PHOTOS) return J({ error: 'photos' }, 400);
    const buf = await req.arrayBuffer();
    if (!buf || buf.byteLength < 16) return J({ error: 'empty' }, 400);
    if (buf.byteLength > MAX_MEDIA_BYTES) return J({ error: 'big' }, 413);
    let caption = '';
    const rawCap = req.headers.get('x-caption') || '';
    if (rawCap) { try { caption = clean(decodeURIComponent(rawCap), 160); } catch (_) { } }
    const newId = rid(16);
    const key = `m/${newId}`;
    await env.FILES.put(key, buf, { httpMetadata: { contentType: mime } });
    const r = await env.DB.prepare('SELECT COALESCE(MAX(sort), 0) AS s FROM media WHERE letter_id = ?').bind(id).first();
    const sort = ((r && r.s) || 0) + 1;
    await env.DB.prepare('INSERT INTO media (id, letter_id, r2_key, mime, caption, sort, created_at) VALUES (?,?,?,?,?,?,?)')
      .bind(newId, id, key, mime, caption, sort, Date.now()).run();
    return J({ id: newId, url: `/media/${newId}`, caption }, 201);
  }

  // ---- song (one optional audio attachment per letter) ----
  if (action === 'song' && !mid && m === 'POST') {
    const mime = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!AUDIO_MIMES.has(mime)) return J({ error: 'mime' }, 400);
    const buf = await req.arrayBuffer();
    if (!buf || buf.byteLength < 16) return J({ error: 'empty' }, 400);
    if (buf.byteLength > MAX_SONG_BYTES) return J({ error: 'big' }, 413);
    let name = '';
    const rawName = req.headers.get('x-name') || '';
    if (rawName) { try { name = clean(decodeURIComponent(rawName), 120); } catch (_) { } }
    const old = await env.DB.prepare('SELECT id, r2_key FROM songs WHERE letter_id = ?').bind(id).first();
    const sid = rid(16), key = `s/${sid}`;
    await env.FILES.put(key, buf, { httpMetadata: { contentType: mime } });
    if (old) {
      try { await env.FILES.delete(old.r2_key); } catch (_) { }
      await env.DB.prepare('DELETE FROM songs WHERE id = ?').bind(old.id).run();
    }
    await env.DB.prepare('INSERT INTO songs (id, letter_id, r2_key, mime, name, size, created_at) VALUES (?,?,?,?,?,?,?)')
      .bind(sid, id, key, mime, name || 'أغنية الجواب', buf.byteLength, Date.now()).run();
    return J({ song: { id: sid, mime, name: name || 'أغنية الجواب', size: buf.byteLength, url: `/song/${sid}` } }, 201);
  }
  if (action === 'song' && !mid && m === 'DELETE') {
    const old = await env.DB.prepare('SELECT id, r2_key FROM songs WHERE letter_id = ?').bind(id).first();
    if (old) {
      try { await env.FILES.delete(old.r2_key); } catch (_) { }
      await env.DB.prepare('DELETE FROM songs WHERE id = ?').bind(old.id).run();
    }
    return J({ ok: true });
  }

  // ---- reorder photos ----
  if (action === 'order' && !mid && m === 'PUT') {
    const b = await readJson(req) || {};
    const ids = Array.isArray(b.ids) ? b.ids.filter(x => typeof x === 'string' && /^[a-f0-9]{4,64}$/.test(x)) : [];
    for (let i = 0; i < ids.length; i++) {
      await env.DB.prepare('UPDATE media SET sort = ? WHERE id = ? AND letter_id = ?').bind(i + 1, ids[i], id).run();
    }
    return J({ ok: true });
  }

  // ---- update caption / delete photo ----
  if (action === 'media' && mid && m === 'PATCH') {
    const b = await readJson(req) || {};
    const caption = clean(b.caption, 160);
    const res = await env.DB.prepare('UPDATE media SET caption = ? WHERE id = ? AND letter_id = ?').bind(caption, mid, id).run();
    if (!res.meta || !res.meta.changes) return J({ error: 'not found' }, 404);
    return J({ ok: true });
  }
  if (action === 'media' && mid && m === 'DELETE') {
    const mrow = await env.DB.prepare('SELECT r2_key FROM media WHERE id = ? AND letter_id = ?').bind(mid, id).first();
    if (!mrow) return J({ error: 'not found' }, 404);
    try { await env.FILES.delete(mrow.r2_key); } catch (_) { }
    await env.DB.prepare('DELETE FROM media WHERE id = ? AND letter_id = ?').bind(mid, id).run();
    return J({ ok: true });
  }

  return J({ error: 'method' }, 405);
}

async function serveMedia(env, id) {
  const mrow = await env.DB.prepare('SELECT r2_key, mime FROM media WHERE id = ?').bind(id).first();
  if (!mrow) return new Response('Not found', { status: 404 });
  const obj = await env.FILES.get(mrow.r2_key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, {
    headers: {
      'content-type': mrow.mime || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff'
    }
  });
}

async function serveSong(request, env, id) {
  const srow = await env.DB.prepare('SELECT r2_key, mime, size FROM songs WHERE id = ?').bind(id).first();
  if (!srow) return new Response('Not found', { status: 404 });
  const total = srow.size || 0;
  const range = request.headers.get('range');
  let obj, status = 200, headers = { 'content-type': srow.mime || 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' };
  if (range) {
    const m = range.match(/^bytes=(\d*)-(\d*)$/);
    if (m) {
      let start = m[1] ? Number(m[1]) : 0;
      let end = m[2] ? Number(m[2]) : Math.max(0, total - 1);
      if (!m[1] && m[2]) { start = Math.max(0, total - Number(m[2])); end = total - 1; }
      if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < total) {
        end = Math.min(end, total - 1);
        obj = await env.FILES.get(srow.r2_key, { range: { offset: start, length: end - start + 1 } });
        if (obj) {
          status = 206;
          headers['content-range'] = `bytes ${start}-${end}/${total}`;
          headers['content-length'] = String(end - start + 1);
        }
      } else return new Response('Range Not Satisfiable', { status: 416, headers: { 'content-range': `bytes */${total}` } });
    }
  }
  if (!obj) obj = await env.FILES.get(srow.r2_key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) {
        if (!env.DB || !env.FILES) return J({ error: 'storage not bound' }, 500);
        return await handleApi(request, env, url);
      }
      const m = url.pathname.match(/^\/media\/([a-f0-9]{8,64})$/);
      if (m) {
        if (!env.DB || !env.FILES) return new Response('Storage not bound', { status: 500 });
        await ensure(env);
        return await serveMedia(env, m[1]);
      }
      const sm = url.pathname.match(/^\/song\/([a-f0-9]{8,64})$/);
      if (sm) {
        if (!env.DB || !env.FILES) return new Response('Storage not bound', { status: 500 });
        await ensure(env);
        return await serveSong(request, env, sm[1]);
      }
      return env.ASSETS.fetch(request);
    } catch (e) {
      if (url.pathname.startsWith('/api/')) return J({ error: 'server', detail: String(e && e.message || e).slice(0, 200) }, 500);
      return new Response('Something went wrong', { status: 500 });
    }
  }
};
