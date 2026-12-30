/* REMO Letters Studio (trial) — "From Remo": write, password-protect, add Memories photos, read. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const API = '/api';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { letters: [], current: null };

  /* ---------- small helpers ---------- */
  function h(tag, cls, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v);
    }
    return e;
  }
  const getTok = id => { try { return sessionStorage.getItem('rm_tok_' + id) || ''; } catch (_) { return ''; } };
  const setTok = (id, t) => { try { t ? sessionStorage.setItem('rm_tok_' + id, t) : sessionStorage.removeItem('rm_tok_' + id); } catch (_) { } };

  async function api(path, opts = {}) {
    const { method = 'GET', body, token, raw, headers = {} } = opts;
    const hd = { ...headers };
    if (token) hd['authorization'] = 'Bearer ' + token;
    let payload;
    if (raw !== undefined) payload = raw;
    else if (body !== undefined) { hd['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    try {
      const res = await fetch(API + path, { method, headers: hd, body: payload });
      let data = null;
      try { data = await res.json(); } catch (_) { }
      return { ok: res.ok, status: res.status, data };
    } catch (_) {
      return { ok: false, status: 0, data: { error: 'network' } };
    }
  }

  /* ---------- static art ---------- */
  const HEART_D = 'M50 86C20 62 4 44 4 26 4 12 15 4 27 4c10 0 18 5 23 14C55 9 63 4 73 4c12 0 23 8 23 22 0 18-16 36-46 60Z';
  const IC = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    heart: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${HEART_D}"/></svg>`,
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
  };
  const ENV_HTML = `
    <div class="rm-peek"></div>
    <div class="rm-pocket"></div>
    <div class="rm-flap"></div>
    <svg class="rm-foil" viewBox="0 0 300 197" preserveAspectRatio="none" aria-hidden="true">
      <rect x="6" y="6" width="288" height="185" fill="none" stroke="rgba(255,240,232,.5)" stroke-width="1" />
      <rect x="11" y="11" width="278" height="175" fill="none" stroke="rgba(255,240,232,.24)" stroke-width=".8" />
      <polyline points="4,193 150,98 296,193" fill="none" stroke="rgba(255,240,232,.5)" stroke-width="1.1" />
      <g fill="none" stroke="rgba(255,242,230,.55)" stroke-width="1.1" stroke-linecap="round">
        <path d="M22 30c4-8 10-12 18-12M22 30c8 1 12 3 16 8" />
        <path d="M278 30c-4-8-10-12-18-12M278 30c-8 1-12 3-16 8" />
        <path d="M22 167c4 8 10 12 18 12M22 167c8-1 12-3 16-8" />
        <path d="M278 167c-4 8-10 12-18 12M278 167c-8-1-12-3-16-8" />
      </g>
      <g fill="rgba(255,242,230,.55)">
        <circle cx="24" cy="34" r="1.6" /><circle cx="276" cy="34" r="1.6" />
        <circle cx="24" cy="163" r="1.6" /><circle cx="276" cy="163" r="1.6" />
      </g>
    </svg>
    <div class="rm-seal"><svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="43" fill="url(#rmGd)" />
      <circle cx="50" cy="50" r="35" fill="url(#rmWax)" />
      <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,236,205,.55)" stroke-width="1.2" />
      <path d="${HEART_D}" transform="translate(29 32) scale(.42)" fill="#ffe7c2" opacity=".92" />
    </svg></div>`;

  /* ---------- mount ---------- */
  function addDefs() {
    if (document.getElementById('rmDefs')) return;
    const d = h('div', '', {
      id: 'rmDefs',
      html: `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0"><defs>
        <radialGradient id="rmGd" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fbe9d0" /><stop offset=".5" stop-color="#d9a77a" /><stop offset="1" stop-color="#9c6a4a" /></radialGradient>
        <radialGradient id="rmWax" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#e58aa3" /><stop offset=".6" stop-color="#b4556f" /><stop offset="1" stop-color="#7d2c45" /></radialGradient>
      </defs></svg>`
    });
    document.body.appendChild(d);
  }

  const envCardHTML = () => `<div class="rm-env-wrap"><div class="rm-glow"></div><div class="rm-contact"></div><div class="rm-env">${ENV_HTML}</div></div>`;

  function mountHub() {
    const inner = document.querySelector('#hub .hub-inner');
    if (!inner || document.getElementById('rmSection')) return;
    const sec = h('section', 'rm-section', { id: 'rmSection', 'aria-label': "Remo's letters" });
    sec.innerHTML = `<div class="rm-head">
      <span class="rm-kicker">From Remo</span>
      <h3 class="rm-h" lang="ar" dir="rtl">رسائل ريمو</h3>
      <p class="rm-sub" lang="ar" dir="rtl">اكتبي جوابك بنفسك… بباسورد وصور ميمورز</p>
    </div>
    <div class="rm-grid" id="rmGrid"></div>`;
    const note = inner.querySelector('.hub-note');
    inner.insertBefore(sec, note || null);
    renderHub();
    loadLetters();
  }

  function renderHub() {
    const grid = document.getElementById('rmGrid');
    if (!grid) return;
    grid.textContent = '';

    const newBtn = h('button', 'hub-card rm-card rm-newcard', { type: 'button', id: 'rmNewBtn', 'aria-label': 'Write a new letter' });
    newBtn.style.setProperty('--i', 0);
    newBtn.innerHTML = `<div class="rm-new-box"><b>＋</b><span lang="ar" dir="rtl">اكتبي جواب جديد</span></div>
      <div class="hub-meta"><span class="hub-idx">New letter</span><span class="hub-name" lang="ar" dir="rtl">جواب جديد</span><span class="hub-desc" lang="ar" dir="rtl">بباسورد من اختيارك</span></div>`;
    newBtn.addEventListener('click', () => openEditor(null));
    grid.appendChild(newBtn);

    state.letters.forEach((l, i) => {
      const b = h('button', 'hub-card rm-card', { type: 'button', 'aria-label': 'Open letter: ' + l.title });
      b.style.setProperty('--i', i + 1);
      b.dataset.id = l.id;
      b.innerHTML = `${envCardHTML()}
        <div class="hub-meta"><span class="hub-idx">From Remo</span><span class="hub-name"></span><span class="hub-desc" lang="ar" dir="rtl"></span></div>`;
      b.querySelector('.hub-name').textContent = l.title;
      const desc = b.querySelector('.hub-desc');
      const n = l.photoCount || 0;
      desc.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span></span>';
      desc.querySelector('span').textContent = (l.sender || 'Remo') + (n ? ' · Memories ×' + n : '');
      b.addEventListener('click', () => openLetterById(l.id));
      grid.appendChild(b);
    });
  }

  async function loadLetters() {
    const r = await api('/letters');
    if (r.ok && r.data && Array.isArray(r.data.letters)) {
      state.letters = r.data.letters;
      renderHub();
    } else {
      const sub = document.querySelector('#rmSection .rm-sub');
      if (sub) sub.textContent = 'تعذر تحميل الرسائل دلوقتي… جربي تعملي تحديث للصفحة';
    }
  }

  /* ---------- overlays ---------- */
  function buildOverlays() {
    if (document.getElementById('rmOverlay')) return;

    const ov = h('div', 'rm-ov', { id: 'rmOverlay' });
    ov.innerHTML = `<button type="button" class="rm-close" id="rmClose">${IC.back}<span lang="ar" dir="rtl">رجوع</span></button><div class="rm-stage" id="rmStage"></div>`;
    document.body.appendChild(ov);
    ov.hidden = true;
    $('#rmClose').addEventListener('click', closeViewer);

    const ed = h('div', 'rm-ed', { id: 'rmEditor' });
    ed.innerHTML = `<form class="rm-form" id="rmForm" novalidate>
      <h3 class="rm-ed-h" id="rmEdTitle" lang="ar" dir="rtl">اكتبي جواب جديد</h3>
      <label class="rm-f"><span lang="ar" dir="rtl">اسم الجواب</span>
        <input class="rm-i" id="rmETitle" type="text" maxlength="120" placeholder="To My Fav Person" dir="auto" autocomplete="off"></label>
      <label class="rm-f"><span lang="ar" dir="rtl">من (التوقيع)</span>
        <input class="rm-i" id="rmEFrom" type="text" maxlength="120" placeholder="Remo" dir="auto" autocomplete="off"></label>
      <label class="rm-f"><span lang="ar" dir="rtl">الجواب</span>
        <textarea class="rm-i" id="rmEBody" rows="8" maxlength="20000" lang="ar" dir="rtl" placeholder="اكتبي جوابك هنا…"></textarea></label>
      <label class="rm-f"><span lang="ar" dir="rtl" id="rmEPwLabel">الباسورد (من اختيارك)</span>
        <input class="rm-i" id="rmEPw" type="password" maxlength="100" autocomplete="new-password" dir="ltr">
        <small class="rm-ed-hint" lang="ar" dir="rtl" id="rmEPwHint">3 حروف على الأقل. اللي معاه الباسورد بس هو اللي يقدر يفتح الجواب.</small></label>
      <fieldset class="rm-fs">
        <legend lang="ar" dir="rtl">Memories · صور</legend>
        <div class="rm-ephotos" id="rmEPhotos"></div>
        <label class="rm-addphoto"><input type="file" id="rmEFiles" accept="image/*" multiple><span lang="ar" dir="rtl">＋ ضيفي صور</span></label>
        <p class="rm-ed-hint" lang="ar" dir="rtl">الصور تظهر تحت الجواب في قسم Memories، وكل صورة تقدر تكتبي تحتها تعليق.</p>
      </fieldset>
      <p class="rm-ed-msg" id="rmEMsg" lang="ar" dir="rtl" role="alert"></p>
      <div class="rm-ed-actions">
        <button type="button" class="rm-btn ghost" id="rmECancel" lang="ar" dir="rtl">إلغاء</button>
        <button type="submit" class="rm-btn" id="rmESave" lang="ar" dir="rtl">حفظ الجواب</button>
      </div>
    </form>`;
    document.body.appendChild(ed);
    ed.hidden = true;

    const li = h('div', 'rm-light', { id: 'rmLight', role: 'dialog', 'aria-label': 'Photo' });
    li.innerHTML = '<img alt="">';
    document.body.appendChild(li);
    li.hidden = true;
    li.addEventListener('click', () => { li.hidden = true; li.querySelector('img').removeAttribute('src'); });

    $('#rmForm').addEventListener('submit', saveEditor);
    $('#rmECancel').addEventListener('click', () => { if (!edBusy) closeEditor(); });
    $('#rmEFiles').addEventListener('change', onFilesPicked);
  }

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const light = $('#rmLight'), ed = $('#rmEditor'), ov = $('#rmOverlay');
    if (light && !light.hidden) { light.hidden = true; e.stopPropagation(); return; }
    if (ed && !ed.hidden) { if (!edBusy) closeEditor(); e.stopPropagation(); return; }
    if (ov && !ov.hidden) { closeViewer(); e.stopPropagation(); }
  }, true);

  /* ---------- reader ---------- */
  const stage = () => $('#rmStage');
  const showOverlay = () => { $('#rmOverlay').hidden = false; };
  function closeViewer() {
    const ov = $('#rmOverlay');
    if (!ov) return;
    ov.hidden = true;
    stage().textContent = '';
    state.current = null;
    const li = $('#rmLight');
    if (li && !li.hidden) { li.hidden = true; li.querySelector('img').removeAttribute('src'); }
  }

  function renderLock(id, meta) {
    const form = h('form', 'rm-lock');
    form.setAttribute('novalidate', '');
    form.innerHTML = `<div class="rm-lock-ic">${IC.lock}</div>
      <p class="rm-lock-k" lang="ar" dir="rtl"></p>
      <h2 class="rm-lock-t"></h2>
      <label class="rm-lock-l" for="rmPw" lang="ar" dir="rtl">اكتبي الباسورد عشان تفتحي الجواب</label>
      <input class="rm-lock-in" id="rmPw" type="password" maxlength="100" autocomplete="off" dir="ltr" placeholder="• • • •">
      <p class="rm-lock-e" id="rmPwErr" role="alert" lang="ar" dir="rtl"></p>
      <button type="submit" class="rm-btn" id="rmPwBtn" lang="ar" dir="rtl">افتحي الجواب</button>`;
    form.querySelector('.rm-lock-k').textContent = 'رسالة من ' + ((meta && meta.sender) || 'Remo');
    form.querySelector('.rm-lock-t').textContent = (meta && meta.title) || '';
    const st = stage();
    st.textContent = '';
    st.appendChild(form);

    const inp = form.querySelector('#rmPw'), err = form.querySelector('#rmPwErr'), btn = form.querySelector('#rmPwBtn');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      const pw = inp.value.trim();
      if (!pw) { err.textContent = 'اكتبي الباسورد الأول'; err.classList.add('show'); return; }
      btn.disabled = true; btn.textContent = 'بفتح…';
      const r = await api(`/letters/${id}/open`, { method: 'POST', body: { password: pw } });
      btn.disabled = false; btn.textContent = 'افتحي الجواب';
      if (!r.ok) {
        err.textContent = r.status === 403 ? 'الباسورد مش صح… جربي تاني' : 'حصلت مشكلة، جربي تاني';
        err.classList.add('show');
        form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        inp.value = '';
        try { inp.focus({ preventScroll: true }); } catch (_) { }
        return;
      }
      setTok(id, r.data.token);
      state.current = r.data;
      renderEnvStage();
    });
    inp.addEventListener('input', () => err.classList.remove('show'));
    setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (_) { } }, still ? 30 : 160);
  }

  function renderEnvStage() {
    const cur = state.current;
    if (!cur) return;
    const st = stage();
    st.textContent = '';
    const title = h('p', 'rm-title', { text: 'Open it' });
    const btn = h('button', 'rm-envbtn', { type: 'button', 'aria-label': 'Open the envelope' });
    btn.innerHTML = `<div class="rm-env-wrap rm-env-big"><div class="rm-glow"></div><div class="rm-contact"></div><div class="rm-env">${ENV_HTML}</div></div>`;
    const cap = h('p', 'rm-env-cap');
    const b = h('b', '', { text: cur.letter.title });
    const sp = h('span', '', { text: 'رسالة من ' + (cur.letter.sender || 'Remo') });
    sp.setAttribute('dir', 'rtl'); sp.setAttribute('lang', 'ar');
    cap.append(b, sp);
    st.append(title, btn, cap);
    let opening = false;
    btn.addEventListener('click', () => {
      if (opening) return;
      opening = true;
      btn.classList.add('opening');
      setTimeout(() => { if (state.current === cur) renderSheet(); }, still ? 40 : 1150);
    });
    setTimeout(() => { try { btn.focus({ preventScroll: true }); } catch (_) { } }, still ? 30 : 90);
  }

  function openLight(url) {
    const li = $('#rmLight');
    if (!li) return;
    li.querySelector('img').src = url;
    li.hidden = false;
  }

  function renderSheet() {
    const cur = state.current;
    if (!cur) return;
    const L = cur.letter, M = cur.media || [];
    const sheet = h('article', 'rm-sheet');

    const head = h('header', 'rm-s-head');
    const t = h('h2', 'rm-s-title', { text: L.title });
    const f = h('p', 'rm-s-from', { text: L.sender || 'Remo' });
    const hr = h('div', 'rm-s-hr', { 'aria-hidden': 'true', html: `<i></i>${IC.heart}<i></i>` });
    head.append(t, f, hr);

    const body = h('div', 'rm-s-body', { dir: 'auto', lang: 'ar', text: L.body });
    sheet.append(head, body);

    if (M.length) {
      const mem = h('section', 'rm-mem');
      const mh = h('h3', 'rm-mem-h', { text: 'Memories' });
      const grid = h('div', 'rm-photos');
      M.forEach(m => {
        const fig = h('figure', 'rm-photo');
        const pb = h('button', 'rm-photo-btn', { type: 'button', 'aria-label': 'تكبير الصورة' });
        const img = h('img', '', { alt: m.caption || 'Memory photo', loading: 'lazy', decoding: 'async' });
        img.src = m.url;
        pb.appendChild(img);
        pb.addEventListener('click', () => openLight(m.url));
        const cap = h('figcaption', '', { text: m.caption || '' });
        fig.append(pb, cap);
        grid.appendChild(fig);
      });
      mem.append(mh, grid);
      sheet.append(mem);
    }

    const foot = h('footer', 'rm-s-foot');
    const date = h('span', 'rm-s-date');
    try { date.textContent = new Date(L.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) { }
    const edit = h('button', 'rm-btn line small', { type: 'button', text: 'تعديل الجواب', lang: 'ar', dir: 'rtl' });
    const del = h('button', 'rm-btn line small', { type: 'button', text: 'مسح الجواب', lang: 'ar', dir: 'rtl' });
    edit.addEventListener('click', () => openEditor({
      id: L.id, title: L.title, sender: L.sender, body: L.body,
      media: M.map(m => ({ mid: m.id, url: m.url, caption: m.caption || '' }))
    }));
    del.addEventListener('click', deleteCurrent);
    foot.append(date, edit, del);
    sheet.append(foot);

    const st = stage();
    st.textContent = '';
    st.appendChild(sheet);
    try { $('#rmOverlay').scrollTop = 0; } catch (_) { }
  }

  async function deleteCurrent() {
    const cur = state.current;
    if (!cur) return;
    const id = cur.letter.id;
    const ok = window.confirm('متأكدة إنك عايزة تمسحي الجواب دا؟ مش هيرجع تاني.');
    if (!ok) return;
    const r = await api(`/letters/${id}`, { method: 'DELETE', token: getTok(id) });
    if (!r.ok) { window.alert('مش قادر أمسح الجواب دلوقتي. اقفلي الجواب وافتحيه تاني وجربي.'); return; }
    setTok(id, '');
    closeViewer();
    await loadLetters();
  }

  async function openLetterById(id) {
    state.current = null;
    showOverlay();
    const st = stage();
    st.textContent = '';
    const ld = h('p', 'rm-loading', { text: 'جاري الفتح…' });
    st.appendChild(ld);
    const tok = getTok(id);
    if (tok) {
      const r = await api(`/letters/${id}/open`, { method: 'POST', token: tok, body: {} });
      if (r.ok) { state.current = r.data; setTok(id, r.data.token || tok); renderEnvStage(); return; }
      if (r.status === 403 || r.status === 404) setTok(id, '');
      if (r.status === 404) { ld.textContent = 'الجواب دا مش موجود.'; await loadLetters(); return; }
      if (r.status !== 403) { ld.textContent = 'حصلت مشكلة في الاتصال، جربي تاني.'; return; }
    }
    renderLock(id, state.letters.find(l => l.id === id));
  }

  /* ---------- editor ---------- */
  let editing = null;
  let edPhotos = [];
  let edRemoved = [];
  let edBusy = false;

  function openEditor(init) {
    editing = init ? { id: init.id } : null;
    edPhotos = init ? (init.media || []).map(m => ({ kind: 'old', mid: m.mid, url: m.url, caption: m.caption || '' })) : [];
    edRemoved = [];
    $('#rmEdTitle').textContent = editing ? 'تعديل الجواب' : 'اكتبي جواب جديد';
    $('#rmETitle').value = init ? (init.title || '') : '';
    $('#rmEFrom').value = init ? (init.sender || '') : '';
    $('#rmEBody').value = init ? (init.body || '') : '';
    $('#rmEPw').value = '';
    $('#rmEPwLabel').textContent = editing ? 'باسورد جديد (اختياري)' : 'الباسورد (من اختيارك)';
    $('#rmEPwHint').textContent = editing ? 'سيبه فاضي لو عايزة تسيبي الباسورد زي ما هو.' : '3 حروف على الأقل. اللي معاه الباسورد بس هو اللي يقدر يفتح الجواب.';
    $('#rmEMsg').textContent = '';
    $('#rmEFiles').value = '';
    renderEditorPhotos();
    const ed = $('#rmEditor');
    ed.hidden = false;
    ed.scrollTop = 0;
    setTimeout(() => { try { $('#rmETitle').focus({ preventScroll: true }); } catch (_) { } }, still ? 30 : 160);
  }

  function closeEditor() {
    $('#rmEditor').hidden = true;
    edPhotos.forEach(p => { if (p.kind === 'new' && p.url) { try { URL.revokeObjectURL(p.url); } catch (_) { } } });
    edPhotos = []; edRemoved = []; editing = null; edBusy = false;
  }

  function renderEditorPhotos() {
    const box = $('#rmEPhotos');
    if (!box) return;
    box.textContent = '';
    edPhotos.forEach((p, idx) => {
      const card = h('div', 'rm-ep');
      const img = h('img', '', { alt: 'photo' });
      img.src = p.url;
      const x = h('button', 'rm-ep-x', { type: 'button', 'aria-label': 'شيل الصورة', text: '×' });
      x.addEventListener('click', () => {
        if (p.kind === 'old') edRemoved.push(p.mid);
        else if (p.url) { try { URL.revokeObjectURL(p.url); } catch (_) { } }
        edPhotos.splice(idx, 1);
        renderEditorPhotos();
      });
      const cap = h('input', '', { type: 'text', maxlength: '160', placeholder: 'اكتبي تعليق…', dir: 'rtl', 'aria-label': 'Caption' });
      cap.value = p.caption || '';
      cap.addEventListener('input', () => { p.caption = cap.value; });
      card.append(img, x, cap);
      box.appendChild(card);
    });
  }

  function onFilesPicked(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const f of files) {
      if (!f.type || !f.type.startsWith('image/')) continue;
      if (edPhotos.length >= 24) { edMsg('أقصى عدد صور هو 24 صورة'); break; }
      edPhotos.push({ kind: 'new', file: f, url: URL.createObjectURL(f), caption: '', blob: null });
    }
    renderEditorPhotos();
  }

  async function resizeImage(file) {
    try {
      if (!('createImageBitmap' in window)) return file;
      const bmp = await createImageBitmap(file);
      const max = 1500;
      let w = bmp.width, hg = bmp.height;
      if (Math.max(w, hg) > max) { const s = max / Math.max(w, hg); w = Math.max(1, Math.round(w * s)); hg = Math.max(1, Math.round(hg * s)); }
      const c = document.createElement('canvas');
      c.width = w; c.height = hg;
      c.getContext('2d').drawImage(bmp, 0, 0, w, hg);
      try { bmp.close && bmp.close(); } catch (_) { }
      const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.84));
      return blob || file;
    } catch (_) { return file; }
  }

  function edMsg(t) {
    const m = $('#rmEMsg');
    if (m) m.textContent = t || '';
  }
  function setEdBusy(on) {
    edBusy = on;
    const b = $('#rmESave');
    if (!b) return;
    b.disabled = on;
    if (on) { b.dataset.label = b.textContent; b.textContent = 'جاري الحفظ…'; }
    else if (b.dataset.label) { b.textContent = b.dataset.label; delete b.dataset.label; }
  }

  async function saveEditor(e) {
    if (e) e.preventDefault();
    if (edBusy) return;
    const title = $('#rmETitle').value.trim();
    const sender = $('#rmEFrom').value.trim() || 'Remo';
    const body = $('#rmEBody').value.trim();
    const pw = $('#rmEPw').value.trim();
    edMsg('');
    if (!title) { edMsg('اكتبي اسم للجواب'); return; }
    if (!body) { edMsg('اكتبي الجواب الأول'); return; }
    if (!editing && pw.length < 3) { edMsg('الباسورد لازم 3 حروف على الأقل'); return; }
    if (editing && pw && pw.length < 3) { edMsg('الباسورد الجديد لازم 3 حروف على الأقل'); return; }

    setEdBusy(true);
    let id = editing ? editing.id : '';
    try {
      let token = id ? getTok(id) : '';
      if (!editing) {
        const r = await api('/letters', { method: 'POST', body: { title, sender, body, password: pw } });
        if (!r.ok) throw new Error(r.data && r.data.error === 'full' ? 'الحد الأقصى للرسائل اتعدى' : 'مش قادر أحفظ الجواب');
        id = r.data.id; token = r.data.token;
        setTok(id, token);
      } else {
        const patch = { title, sender, body };
        if (pw) patch.password = pw;
        const r = await api(`/letters/${id}`, { method: 'PUT', token, body: patch });
        if (r.status === 403) throw new Error('الجلسة انتهت، اقفلي الجواب وافتحيه تاني');
        if (!r.ok) throw new Error('مش قادر أحفظ التعديلات');
        if (r.data && r.data.token) { token = r.data.token; setTok(id, token); }
        for (const mid of edRemoved) {
          const dr = await api(`/letters/${id}/media/${mid}`, { method: 'DELETE', token });
          if (!dr.ok && dr.status !== 404) throw new Error('مش قادر أمسح صورة');
        }
      }
      for (const p of edPhotos) {
        if (p.kind !== 'old') continue;
        const cr = await api(`/letters/${id}/media/${p.mid}`, { method: 'PATCH', token, body: { caption: (p.caption || '').trim() } });
        if (cr.status === 403) throw new Error('الجلسة انتهت، اقفلي الجواب وافتحيه تاني');
      }
      for (const p of edPhotos) {
        if (p.kind !== 'new') continue;
        if (!p.blob) p.blob = await resizeImage(p.file);
        const type = (p.blob && p.blob.type) || p.file.type || 'image/jpeg';
        const up = await api(`/letters/${id}/media`, {
          method: 'POST', token, raw: p.blob,
          headers: { 'content-type': type, 'x-caption': encodeURIComponent((p.caption || '').trim()) }
        });
        if (!up.ok) throw new Error(up.status === 413 ? 'فيه صورة كبيرة أوي (أقصى حجم 8 ميجا)' : 'مش قادر أرفع صورة');
      }
      closeEditor();
      await loadLetters();
      await openLetterById(id);
    } catch (err) {
      edMsg((err && err.message) || 'حصلت مشكلة، جربي تاني');
    } finally {
      setEdBusy(false);
    }
  }

  /* ---------- init ---------- */
  function init() {
    addDefs();
    buildOverlays();
    mountHub();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
