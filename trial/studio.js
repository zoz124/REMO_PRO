/* REMO Letters Studio — "From Remo/Rahma": write, password-protect, Memories photos, read. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const API = '/api';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { letters: [], current: null };
  let stageTimers = [];
  const clearStageTimers = () => { stageTimers.forEach(clearTimeout); stageTimers = []; };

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
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6"/></svg>'
  };
  const SEAL_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="45" fill="url(#rmGd)" />
    <circle cx="50" cy="50" r="37" fill="url(#rmWax)" />
    <circle cx="50" cy="50" r="31" fill="none" stroke="rgba(255,236,205,.55)" stroke-width="1.3" />
    <path d="${HEART_D}" transform="translate(28.5 31) scale(.43)" fill="#ffe7c2" opacity=".95" />
    <ellipse cx="37" cy="30" rx="15" ry="5.5" fill="#fff" opacity=".3" transform="rotate(-32 37 30)" />
  </svg>`;
  const WAX_SVG = `<svg viewBox="0 0 100 104" aria-hidden="true">
    <defs><radialGradient id="rmWaxS" cx="36%" cy="28%" r="74%"><stop offset="0" stop-color="#f3a7bc" /><stop offset=".55" stop-color="#c6607f" /><stop offset="1" stop-color="#7d2c45" /></radialGradient></defs>
    <circle cx="50" cy="52" r="46" fill="url(#rmGd)" />
    <circle cx="50" cy="52" r="37" fill="url(#rmWaxS)" />
    <circle cx="50" cy="52" r="31" fill="none" stroke="rgba(255,236,205,.55)" stroke-width="1.3" />
    <path d="${HEART_D}" transform="translate(29 33) scale(.42)" fill="#ffe7c2" opacity=".95" />
    <ellipse class="rm-shine" cx="37" cy="32" rx="15" ry="5" fill="#fff" opacity=".35" transform="rotate(-32 37 32)" />
  </svg>`;
  const CRUMBS = [
    [-54, -30, -160, .02, .9], [-30, -46, 60, 0, .7], [40, -42, -70, .04, .8], [58, -18, 120, .01, .95],
    [-66, 6, 40, .05, .7], [64, 14, -110, .03, .85], [-44, 44, 90, .07, .65], [46, 52, 30, .06, .6],
    [-20, 64, 180, .08, .6], [24, 70, -40, .09, .55]
  ].map(c => `<i style="--dx:${c[0]}px;--dy:${c[1]}px;--rot:${c[2]}deg;--dl:${c[3]}s;--sc:${c[4]}"></i>`).join('');

  /* flat pink envelope for the hub cards (same theme as Letter 01 card) */
  const CARD_ENV_HTML = `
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
    <div class="rm-seal">${SEAL_SVG}</div>`;

  /* 3D pink envelope for the reader opening sequence */
  const ENV3_HTML = `
    <span class="rm-e3-back"></span>
    <span class="rm-e3-paper"><span class="rm-e3-paperin"></span></span>
    <span class="rm-e3-front">
      <svg class="rm-e3-foil" viewBox="0 0 310 200" preserveAspectRatio="none" aria-hidden="true">
        <rect x="7" y="7" width="296" height="186" fill="none" stroke="rgba(255,242,236,.52)" stroke-width="1.1" />
        <rect x="13" y="13" width="284" height="174" fill="none" stroke="rgba(255,242,236,.26)" stroke-width=".8" />
        <polyline points="2,2 155,106 308,2" fill="none" stroke="rgba(255,244,238,.6)" stroke-width="1.2" />
        <polyline points="6,194 155,108 304,194" fill="none" stroke="rgba(255,242,236,.5)" stroke-width="1.1" />
        <g fill="rgba(255,242,230,.55)">
          <circle cx="26" cy="36" r="1.6" /><circle cx="284" cy="36" r="1.6" />
          <circle cx="26" cy="166" r="1.6" /><circle cx="284" cy="166" r="1.6" />
        </g>
      </svg>
    </span>
    <span class="rm-e3-flap">
      <svg class="rm-e3-flapfoil" viewBox="0 0 300 116" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="3,3 150,113 297,3" fill="none" stroke="rgba(255,246,240,.7)" stroke-width="1.3" />
        <path d="M150 24c-6 8-6 16 0 22 6-6 6-14 0-22Z" fill="none" stroke="rgba(255,246,240,.7)" stroke-width="1.2" />
      </svg>
    </span>
    <span class="rm-e3-seal">
      <span class="rm-e3-glow"></span>
      <span class="rm-half l">${SEAL_SVG}</span>
      <span class="rm-half r">${SEAL_SVG}</span>
      <span class="rm-crumbs">${CRUMBS}</span>
    </span>`;

  /* letter sheet decoration — mirrors Letter 01 stationery (torn paper, swag, watermark, corners, wax) in rose tones */
  const SHEET_DECO = `
    <div class="rm-paper" aria-hidden="true"><i></i></div>
    <div class="rm-frame" aria-hidden="true"></div>
    <div class="rm-wm" aria-hidden="true"><svg viewBox="0 0 100 92"><path d="${HEART_D}" /></svg></div>
    <svg class="rm-swag" viewBox="0 0 460 76" aria-hidden="true">
      <defs>
        <linearGradient id="rmGoldG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d3c6" /><stop offset=".5" stop-color="#c99a86" /><stop offset="1" stop-color="#96606a" /></linearGradient>
        <radialGradient id="rmRoseG" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#e08098" /><stop offset=".6" stop-color="#b2476a" /><stop offset="1" stop-color="#6d1e38" /></radialGradient>
      </defs>
      <g fill="none" stroke-linecap="round">
        <path d="M212 26Q132 16 30 40" stroke="url(#rmGoldG)" stroke-width="1.6" />
        <path d="M192 24q-14-10-30-9M170 22q-12-9-28-7M146 23q-12-8-26-5M120 26q-12-7-24-3M94 30q-11-6-22-2" stroke="rgba(150,112,54,.72)" stroke-width="1.2" />
        <path d="M186 26q-10 10-22 14M162 24q-9 11-20 15M136 25q-8 11-18 15M110 28q-7 10-16 14M84 32q-6 9-14 12" stroke="rgba(122,92,46,.55)" stroke-width="1.1" />
      </g>
      <g fill="none" stroke-linecap="round" transform="translate(460 0) scale(-1 1)">
        <path d="M212 26Q132 16 30 40" stroke="url(#rmGoldG)" stroke-width="1.6" />
        <path d="M192 24q-14-10-30-9M170 22q-12-9-28-7M146 23q-12-8-26-5M120 26q-12-7-24-3M94 30q-11-6-22-2" stroke="rgba(150,112,54,.72)" stroke-width="1.2" />
        <path d="M186 26q-10 10-22 14M162 24q-9 11-20 15M136 25q-8 11-18 15M110 28q-7 10-16 14M84 32q-6 9-14 12" stroke="rgba(122,92,46,.55)" stroke-width="1.1" />
      </g>
      <g>
        <circle cx="182" cy="28" r="9" fill="url(#rmRoseG)" /><path d="M177 28a5 5 0 1 1 10 0M180 24a3 3 0 1 1 4 2" fill="none" stroke="rgba(255,220,225,.5)" stroke-width="1" />
        <circle cx="278" cy="28" r="9" fill="url(#rmRoseG)" /><path d="M273 28a5 5 0 1 1 10 0M276 24a3 3 0 1 1 4 2" fill="none" stroke="rgba(255,220,225,.5)" stroke-width="1" />
        <circle cx="96" cy="36" r="5" fill="url(#rmRoseG)" /><circle cx="364" cy="36" r="5" fill="url(#rmRoseG)" />
      </g>
      <g fill="rgba(190,140,96,.78)">
        <path d="M150 17c4-5 10-6 14-4-3 5-9 7-14 4Z" /><path d="M118 21c4-4 9-5 13-3-3 4-8 6-13 3Z" />
        <path d="M310 17c-4-5-10-6-14-4 3 5 9 7 14 4Z" /><path d="M342 21c-4-4-9-5-13-3 3 4 8 6 13 3Z" />
        <circle cx="228" cy="18" r="1.7" /><circle cx="232" cy="18" r="1.7" /><circle cx="124" cy="34" r="1.4" /><circle cx="336" cy="34" r="1.4" />
      </g>
    </svg>
    <div class="rm-side l" aria-hidden="true"><svg viewBox="0 0 100 92"><path d="${HEART_D}" /></svg><i></i><svg viewBox="0 0 100 92"><path d="${HEART_D}" /></svg></div>
    <div class="rm-side r" aria-hidden="true"><svg viewBox="0 0 100 92"><path d="${HEART_D}" /></svg><i></i><svg viewBox="0 0 100 92"><path d="${HEART_D}" /></svg></div>
    ${['bl', 'br'].map(c => `<svg class="rm-bot ${c}" viewBox="0 0 82 60" aria-hidden="true">
      <g fill="none" stroke-linecap="round">
        <path d="M6 52Q30 42 70 36" stroke="rgba(170,110,110,.8)" stroke-width="1.8" />
        <path d="M14 49q6-10 6-18M26 46q6-10 7-18M40 43q6-9 8-16M54 40q6-9 9-14M18 49q12 3 22 1M34 45q12 2 21-1M48 42q11 1 19-2" stroke="rgba(160,100,106,.6)" stroke-width="1.2" />
      </g>
      <path d="M10 40c-2-10 4-19 13-21-1 7 2 12 8 15-4 7-13 10-21 6Z" fill="rgba(190,130,140,.3)" />
      <circle cx="24" cy="42" r="5.5" fill="url(#rmRoseG)" />
      <circle cx="24" cy="42" r="2" fill="none" stroke="rgba(255,220,225,.5)" />
      <circle cx="60" cy="44" r="2.2" fill="rgba(196,150,110,.7)" />
      <circle cx="68" cy="38" r="1.6" fill="rgba(196,150,110,.6)" />
    </svg>`).join('')}
    ${['tl', 'tr', 'bl', 'br'].map(c => `<svg class="rm-orn ${c}" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M2 24V7a5 5 0 0 1 5-5h17" />
      <path d="M7 18c0-6 5-11 11-11" />
      <path d="M7 10c2-1 4-1 5 1s-1 4-3 3c-2-1-2-3-2-4Z" fill="rgba(196,120,138,.38)" stroke="none" />
      <circle cx="24" cy="2" r="1.2" fill="rgba(196,120,138,.6)" stroke="none" />
      <circle cx="2" cy="24" r="1.2" fill="rgba(196,120,138,.6)" stroke="none" />
    </svg>`).join('')}
    <div class="rm-wax" aria-hidden="true">${WAX_SVG}</div>`;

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

  const envCardHTML = () => `<div class="rm-env-wrap"><div class="rm-glow"></div><div class="rm-contact"></div><div class="rm-env">${CARD_ENV_HTML}</div></div>`;

  function mountHub() {
    const inner = document.querySelector('#hub .hub-inner');
    if (!inner || document.getElementById('rmSection')) return;
    const sec = h('section', 'rm-section', { id: 'rmSection', 'aria-label': "Rahma's letters" });
    sec.innerHTML = `<div class="rm-head">
      <span class="rm-kicker">From Rahma</span>
      <h3 class="rm-h" lang="ar" dir="rtl">رسائل رحمة</h3>
      <p class="rm-sub" lang="ar" dir="rtl">اكتبي جوابك بنفسك… بباسورد وصور ميمورز</p>
    </div>
    <div class="rm-search"><input id="rmSearch" type="search" placeholder="ابحثي في الرسائل…" aria-label="بحث" dir="rtl" autocomplete="off"></div>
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

    const inp = document.getElementById('rmSearch');
    if (inp && !inp._bound) {
      inp._bound = true;
      inp.addEventListener('input', () => {
        const q = inp.value.trim().toLowerCase();
        document.querySelectorAll('#rmGrid .rm-card').forEach(c => {
          if (c.classList.contains('rm-newcard')) { c.style.display = ''; return; }
          c.style.display = (!q || (c.textContent || '').toLowerCase().includes(q)) ? '' : 'none';
        });
      });
    }

    state.letters.forEach((l, i) => {
      const b = h('button', 'hub-card rm-card', { type: 'button', 'aria-label': 'Open letter: ' + l.title });
      b.style.setProperty('--i', i + 1);
      b.dataset.id = l.id;
      b.innerHTML = `${envCardHTML()}
        <div class="hub-meta"><span class="hub-idx">From Rahma</span><span class="hub-name"></span><span class="hub-desc" lang="ar" dir="rtl"></span></div>`;
      b.querySelector('.hub-name').textContent = l.title;
      const desc = b.querySelector('.hub-desc');
      const n = l.photoCount || 0;
      desc.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span></span>';
      desc.querySelector('span').textContent = (l.sender || 'Rahma') + (n ? ' · Memories ×' + n : '');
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
    ov.innerHTML = `<canvas class="rm-petals" aria-hidden="true"></canvas><div class="rm-bokeh" aria-hidden="true">
        <i style="--x:-6%;--y:8%;--s:300px;--t:17s;--d:-3s;--dx:20px;--dy:-14px"></i>
        <i style="--x:70%;--y:2%;--s:240px;--t:14s;--d:-8s;--dx:-18px;--dy:16px"></i>
        <i style="--x:78%;--y:58%;--s:340px;--t:19s;--d:-5s;--dx:-22px;--dy:-16px"></i>
        <i style="--x:-10%;--y:62%;--s:280px;--t:16s;--d:-11s;--dx:18px;--dy:-20px"></i>
        <i style="--x:38%;--y:82%;--s:220px;--t:13s;--d:-2s;--dx:14px;--dy:-12px"></i>
      </div>
      <button type="button" class="rm-close" id="rmClose">${IC.back}<span lang="ar" dir="rtl">رجوع</span></button>
      <div class="rm-stage" id="rmStage"></div>`;
    document.body.appendChild(ov);
    ov.hidden = true;
    $('#rmClose').addEventListener('click', closeViewer);

    const ed = h('div', 'rm-ed', { id: 'rmEditor' });
    ed.innerHTML = `<canvas class="rm-petals" aria-hidden="true"></canvas><form class="rm-form" id="rmForm" novalidate>
      <div class="rm-ed-head">
        <h3 class="rm-ed-h" id="rmEdTitle" lang="ar" dir="rtl">اكتبي جواب جديد</h3>
        <p class="rm-ed-sub" lang="ar" dir="rtl">مساحة صغيرة تكتبي فيها اللي في قلبك… وهنحفظها بأمان.</p>
      </div>
      <div class="rm-row">
        <label class="rm-f"><span lang="ar" dir="rtl">اسم الجواب</span>
          <input class="rm-i" id="rmETitle" name="title" type="text" maxlength="120" placeholder="To My Fav Person" dir="auto" autocomplete="off" spellcheck="false"></label>
        <label class="rm-f"><span lang="ar" dir="rtl">من (التوقيع)</span>
          <input class="rm-i" id="rmEFrom" name="sender" type="text" maxlength="120" placeholder="Rahma" dir="auto" autocomplete="off" spellcheck="false"></label>
      </div>
      <label class="rm-f"><span lang="ar" dir="rtl">الجواب</span>
        <textarea class="rm-i" id="rmEBody" name="body" rows="8" maxlength="20000" lang="ar" dir="rtl" placeholder="اكتبي جوابك هنا…" autocomplete="off" aria-describedby="rmECount"></textarea>
        <small class="rm-ed-hint rm-count" id="rmECount" dir="ltr">0 / 20000</small></label>
      <label class="rm-f"><span lang="ar" dir="rtl" id="rmEPwLabel">الباسورد (من اختيارك)</span>
        <input class="rm-i" id="rmEPw" name="password" type="password" maxlength="100" autocomplete="new-password" spellcheck="false" dir="ltr" aria-describedby="rmEPwHint">
        <small class="rm-ed-hint" lang="ar" dir="rtl" id="rmEPwHint">3 حروف على الأقل. اللي معاه الباسورد بس هو اللي يقدر يفتح الجواب.</small></label>
      <label class="rm-f" id="rmECodeWrap" style="display:none">
        <span lang="ar" dir="rtl">كود المسح (للتعديل)</span>
        <input class="rm-i" id="rmECode" name="deleteCode" type="password" inputmode="numeric" maxlength="20" autocomplete="off" spellcheck="false" dir="ltr" placeholder="15240212" aria-label="كود المسح" aria-describedby="rmECodeHint">
        <small class="rm-ed-hint" id="rmECodeHint" lang="ar" dir="rtl">للتعديل لازم كود المسح (15240212).</small>
      </label>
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

    const del = h('div', 'rm-del', { id: 'rmDel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rmDelT' });
    del.innerHTML = `<form class="rm-del-card" id="rmDelForm" novalidate>
      <div class="rm-del-ic">${IC.trash}</div>
      <h3 class="rm-del-t" id="rmDelT" lang="ar" dir="rtl">مسح الجواب</h3>
      <p class="rm-del-p" lang="ar" dir="rtl">عشان الجواب يتمسح لازم تكتبي كود المسح.</p>
      <input class="rm-lock-in" id="rmDelIn" type="password" inputmode="numeric" maxlength="20" autocomplete="off" dir="ltr" placeholder="• • • • • • • •" aria-label="كود المسح">
      <p class="rm-lock-e" id="rmDelErr" role="alert" lang="ar" dir="rtl"></p>
      <div class="rm-ed-actions">
        <button type="button" class="rm-btn ghost" id="rmDelCancel" lang="ar" dir="rtl">إلغاء</button>
        <button type="submit" class="rm-btn" id="rmDelGo" lang="ar" dir="rtl">امسحي الجواب</button>
      </div>
    </form>`;
    document.body.appendChild(del);
    del.hidden = true;

    const li = h('div', 'rm-light', { id: 'rmLight', role: 'dialog', 'aria-label': 'Photo' });
    li.innerHTML = '<img alt="">';
    document.body.appendChild(li);
    li.hidden = true;
    li.addEventListener('click', () => { li.hidden = true; li.querySelector('img').removeAttribute('src'); });

    $('#rmForm').addEventListener('submit', saveEditor);
    $('#rmECancel').addEventListener('click', () => { if (!edBusy) closeEditor(); });
    $('#rmEFiles').addEventListener('change', onFilesPicked);
    ['rmETitle', 'rmEFrom', 'rmEBody', 'rmEPw', 'rmECode'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => { edDirty = true; if (id === 'rmEBody') updateCount(); });
    });
    updateCount();
    $('#rmDelForm').addEventListener('submit', submitDelete);
    $('#rmDelCancel').addEventListener('click', () => { if (!delBusy) closeDeleteModal(); });
    $('#rmDelIn').addEventListener('input', () => $('#rmDelErr').classList.remove('show'));
  }

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const light = $('#rmLight'), del = $('#rmDel'), ed = $('#rmEditor'), ov = $('#rmOverlay');
    if (light && !light.hidden) { light.hidden = true; e.stopPropagation(); return; }
    if (del && !del.hidden) { if (!delBusy) closeDeleteModal(); e.stopPropagation(); return; }
    if (ed && !ed.hidden) { if (!edBusy) closeEditor(); e.stopPropagation(); return; }
    if (ov && !ov.hidden) { closeViewer(); e.stopPropagation(); }
  }, true);

  /* ---------- reader ---------- */
  const stage = () => $('#rmStage');
  const showOverlay = () => { const ov = $('#rmOverlay'); ov.hidden = false; startPetals(ov); };
  function closeViewer() {
    const ov = $('#rmOverlay');
    if (!ov) return;
    clearStageTimers();
    stopPetals();
    ov.hidden = true;
    stage().textContent = '';
    state.current = null;
    const li = $('#rmLight');
    if (li && !li.hidden) { li.hidden = true; li.querySelector('img').removeAttribute('src'); }
    const dl = $('#rmDel');
    if (dl && !dl.hidden) dl.hidden = true;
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
    form.querySelector('.rm-lock-k').textContent = 'رسالة من ' + ((meta && meta.sender) || 'Rahma');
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
    clearStageTimers();
    const st = stage();
    st.textContent = '';
    const wrap = h('div', 'rm-openwrap');
    const title = h('p', 'rm-title', { text: 'Open it' });
    const box = h('div', 'rm-3d');
    const btn = h('button', 'rm-envbtn3', { type: 'button', 'aria-label': 'Open the envelope' });
    btn.innerHTML = `<span class="rm-env3">${ENV3_HTML}</span>`;
    box.appendChild(btn);
    const cap = h('p', 'rm-env-cap');
    const b = h('b', '', { text: cur.letter.title });
    const sp = h('span', '', { text: 'رسالة من ' + (cur.letter.sender || 'Rahma') });
    sp.setAttribute('dir', 'rtl'); sp.setAttribute('lang', 'ar');
    cap.append(b, sp);
    wrap.append(title, box, cap);
    st.appendChild(wrap);

    let opening = false;
    btn.addEventListener('click', () => {
      if (opening) return;
      opening = true;
      if (still) { renderSheet(); return; }
      wrap.classList.add('opening');
      btn.classList.add('press');
      stageTimers.push(setTimeout(() => { btn.classList.remove('press'); btn.classList.add('opening', 'breaking'); }, 360));
      stageTimers.push(setTimeout(() => { btn.classList.add('flap-half'); }, 880));
      stageTimers.push(setTimeout(() => { btn.classList.add('flap-open'); }, 1140));
      stageTimers.push(setTimeout(() => { btn.classList.add('emerge'); }, 1560));
      stageTimers.push(setTimeout(() => {
        if (state.current === cur && !$('#rmOverlay').hidden) { clearStageTimers(); renderSheet(); }
      }, 2420));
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
    clearStageTimers();
    const L = cur.letter, M = cur.media || [];
    const sheet = h('article', 'rm-sheet');
    sheet.innerHTML = SHEET_DECO;

    const head = h('header', 'rm-s-head');
    const title = h('h2', 'rm-s-title');
    const to = h('span', 'rm-to', { text: L.title });
    const nm = h('span', 'rm-nm', { text: L.sender || 'Rahma' });
    title.append(to, ' ', nm);
    const div = h('div', 'rm-div', { 'aria-hidden': 'true', html: `<i></i>${IC.heart}<i></i>` });
    head.append(title, div);
    sheet.appendChild(head);

    const body = h('div', 'rm-s-body');
    body.setAttribute('dir', 'auto');
    body.setAttribute('lang', 'ar');
    const lines = String(L.body || '').split(/\r?\n/);
    lines.forEach((ln, idx) => {
      const s = h('span', 'rm-ln', { text: ln === '' ? '\u00A0' : ln });
      s.style.setProperty('--i', Math.min(idx, 11));
      body.appendChild(s);
    });
    sheet.appendChild(body);

    const lineDelay = 1.35 + Math.min(lines.length, 12) * 0.28 + 0.7;

    if (M.length) {
      const mem = h('section', 'rm-mem');
      mem.style.setProperty('--d', lineDelay.toFixed(2) + 's');
      const mh = h('h3', 'rm-mem-h', { text: 'Memories' });
      const grid = h('div', 'rm-photos');
      M.forEach((m, idx) => {
        const fig = h('figure', 'rm-photo');
        fig.style.setProperty('--i', idx);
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
      sheet.appendChild(mem);
    }

    const foot = h('footer', 'rm-s-foot');
    const date = h('span', 'rm-s-date');
    try {
      const created = new Date(L.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      date.textContent = 'كتبت في ' + created;
      if (L.updatedAt && Number(L.updatedAt) !== Number(L.createdAt)) {
        const edited = new Date(L.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
        date.textContent += ' · عدّلت في ' + edited;
      }
    } catch (_) { }
    const edit = h('button', 'rm-btn line small', { type: 'button', text: 'تعديل الجواب', lang: 'ar', dir: 'rtl' });
    const copy = h('button', 'rm-btn line small', { type: 'button', text: 'نسخ الجواب', lang: 'ar', dir: 'rtl' });
    const del = h('button', 'rm-btn line small', { type: 'button', text: 'مسح الجواب', lang: 'ar', dir: 'rtl' });
    edit.addEventListener('click', () => openEditor({
      id: L.id, title: L.title, sender: L.sender, body: L.body,
      media: M.map(m => ({ mid: m.id, url: m.url, caption: m.caption || '' }))
    }));
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(L.title + '\n\n' + L.body); copy.textContent = 'تم النسخ ✓'; setTimeout(() => { copy.textContent = 'نسخ الجواب'; }, 1400); } catch (_) { }
    });
    del.addEventListener('click', deleteCurrent);
    foot.append(date, edit, copy, del);
    sheet.appendChild(foot);

    const st = stage();
    st.textContent = '';
    st.appendChild(sheet);
    try { $('#rmOverlay').scrollTop = 0; } catch (_) { }
  }

  /* ---------- delete (needs the delete code) ---------- */
  let delBusy = false;
  function openDeleteModal() {
    const d = $('#rmDel');
    if (!d || !state.current) return;
    $('#rmDelIn').value = '';
    const e = $('#rmDelErr');
    e.textContent = ''; e.classList.remove('show');
    d.hidden = false;
    setTimeout(() => { try { $('#rmDelIn').focus({ preventScroll: true }); } catch (_) { } }, 90);
  }
  function closeDeleteModal() {
    const d = $('#rmDel');
    if (d) d.hidden = true;
  }
  async function submitDelete(e) {
    if (e) e.preventDefault();
    if (delBusy || !state.current) return;
    const code = $('#rmDelIn').value.trim();
    const err = $('#rmDelErr');
    if (!code) { err.textContent = 'اكتبي كود المسح'; err.classList.add('show'); return; }
    delBusy = true;
    const btn = $('#rmDelGo');
    btn.disabled = true; btn.textContent = 'جاري المسح…';
    const id = state.current.letter.id;
    const r = await api(`/letters/${id}`, { method: 'DELETE', token: getTok(id), headers: { 'x-delete-code': code } });
    delBusy = false;
    btn.disabled = false; btn.textContent = 'امسحي الجواب';
    if (!r.ok) {
      if (r.status === 403 && r.data && r.data.error === 'delete-code') err.textContent = 'كود المسح مش صح، الجواب زي ما هو';
      else if (r.status === 403) err.textContent = 'الجلسة انتهت، اقفلي الجواب وافتحيه تاني';
      else err.textContent = 'حصلت مشكلة، جربي تاني';
      err.classList.add('show');
      const card = $('#rmDelForm');
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      $('#rmDelIn').value = '';
      try { $('#rmDelIn').focus({ preventScroll: true }); } catch (_) { }
      return;
    }
    closeDeleteModal();
    setTok(id, '');
    closeViewer();
    await loadLetters();
  }
  function deleteCurrent() { openDeleteModal(); }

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
  let edDirty = false;
  let edPhotos = [];
  let edRemoved = [];
  let edBusy = false;

  function openEditor(init) {
    editing = init ? { id: init.id } : null;
    edPhotos = init ? (init.media || []).map(m => ({ kind: 'old', mid: m.mid, url: m.url, caption: m.caption || '' })) : [];
    edRemoved = [];
    edDirty = false;
    const codeWrap = document.getElementById('rmECodeWrap');
    if (codeWrap) codeWrap.style.display = editing ? '' : 'none';
    const codeIn = document.getElementById('rmECode');
    if (codeIn) codeIn.value = '';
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
    stopPetals();
    ed.hidden = false;
    ed.scrollTop = 0;
    startPetals(ed);
    setTimeout(() => { try { $('#rmETitle').focus({ preventScroll: true }); } catch (_) { } }, still ? 30 : 160);
  }

  function closeEditor() {
    if (edDirty) {
      if (!confirm('يوجد تغييرات غير محفوظة. إلغاء؟')) return;
    }
    $('#rmEditor').hidden = true;
    edPhotos.forEach(p => { if (p.kind === 'new' && p.url) { try { URL.revokeObjectURL(p.url); } catch (_) { } } });
    edPhotos = []; edRemoved = []; editing = null; edBusy = false; edDirty = false;
    stopPetals();
    const ov = document.getElementById('rmOverlay');
    if (ov && !ov.hidden) startPetals(ov);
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
      const cap = h('input', '', { type: 'text', name: 'caption', maxlength: '160', placeholder: 'اكتبي تعليق…', dir: 'rtl', 'aria-label': 'تعليق الصورة', autocomplete: 'off' });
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
    const sender = $('#rmEFrom').value.trim() || 'Rahma';
    const body = $('#rmEBody').value.trim();
    const pw = $('#rmEPw').value.trim();
    let deleteCode = '';
    if (editing) {
      deleteCode = (document.getElementById('rmECode')?.value || '').trim();
      if (!deleteCode) { edMsg('اكتبي كود المسح (15240212) للتعديل'); return; }
    }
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
        const r = await api(`/letters/${id}`, { method: 'PUT', token, body: patch, headers: { 'x-delete-code': deleteCode } });
        if (r.status === 403 && r.data && r.data.error === 'delete-code') throw new Error('كود المسح مش صح (15240212)');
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
      edDirty = false;
      closeEditor();
      await loadLetters();
      await openLetterById(id);
    } catch (err) {
      edMsg((err && err.message) || 'حصلت مشكلة، جربي تاني');
    } finally {
      setEdBusy(false);
    }
  }

  function updateCount() {
    const t = document.getElementById('rmEBody');
    const c = document.getElementById('rmECount');
    if (t && c) c.textContent = t.value.length + ' / 20000';
  }

  /* ---------- falling petals background ---------- */
  let petalRaf = 0, petals = [], activePetal = null;
  function ensurePetal(container) {
    let c = container.querySelector('.rm-petals');
    if (!c) { c = h('canvas', 'rm-petals', { 'aria-hidden': 'true' }); container.insertBefore(c, container.firstChild); }
    return { c, ctx: c.getContext('2d') };
  }
  function sizePetal(pc) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = pc.c.clientWidth || window.innerWidth;
    const hh = pc.c.clientHeight || window.innerHeight;
    pc.c.width = Math.max(1, Math.floor(w * dpr));
    pc.c.height = Math.max(1, Math.floor(hh * dpr));
    pc.c.style.width = w + 'px';
    pc.c.style.height = hh + 'px';
    pc.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function initPetals(w, hh) {
    petals = [];
    const n = still ? 26 : 92;
    for (let i = 0; i < n; i++) petals.push({
      x: Math.random() * w, y: Math.random() * hh,
      r: 5 + Math.random() * 7,
      vy: 0.75 + Math.random() * 1.35,
      vx: -0.22 + Math.random() * 0.44,
      rot: Math.random() * Math.PI * 2,
      vr: -0.016 + Math.random() * 0.032,
      sway: 0.45 + Math.random() * 0.8,
      ph: Math.random() * Math.PI * 2,
      a: 0.45 + Math.random() * 0.3,
      hue: (['#f3b3c6', '#e89ab2', '#fce4ec', '#f7c6d4'])[Math.floor(Math.random() * 4)]
    });
  }
  function drawPetal(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.a;
    ctx.fillStyle = p.hue;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 0.5, p.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = p.a * 0.5;
    ctx.strokeStyle = 'rgba(255,238,245,.65)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -p.r * 0.82);
    ctx.lineTo(0, p.r * 0.82);
    ctx.stroke();
    ctx.restore();
  }
  function tickPetals(t) {
    if (!activePetal) return;
    const { c, ctx } = activePetal;
    const w = c.clientWidth || window.innerWidth;
    const hh = c.clientHeight || window.innerHeight;
    ctx.clearRect(0, 0, w, hh);
    for (const p of petals) {
      if (!still) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t / 1500 + p.ph) * p.sway * 0.3;
        p.rot += p.vr;
        if (p.y > hh + 18) { p.y = -18; p.x = Math.random() * w; }
        if (p.x < -18) p.x = w + 18; else if (p.x > w + 18) p.x = -18;
      }
      drawPetal(ctx, p);
    }
    petalRaf = requestAnimationFrame(tickPetals);
  }
  function startPetals(container) {
    stopPetals();
    const pc = ensurePetal(container);
    activePetal = pc;
    sizePetal(pc);
    activePetal._resize = () => sizePetal(pc);
    window.addEventListener('resize', activePetal._resize);
    initPetals(pc.c.clientWidth || window.innerWidth, pc.c.clientHeight || window.innerHeight);
    petalRaf = requestAnimationFrame(tickPetals);
  }
  function stopPetals() {
    if (petalRaf) cancelAnimationFrame(petalRaf);
    petalRaf = 0;
    if (activePetal && activePetal._resize) window.removeEventListener('resize', activePetal._resize);
    activePetal = null;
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
