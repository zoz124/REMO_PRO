/* REMO Letters Studio — "From Remo/Rahma": write, password-protect, Memories photos, read. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const API = '/api';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const readLsArr = k => { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (_) { return []; } };
  const state = { letters: [], current: null, hubFilter: 'all', hubQuery: '', hubOrdering: false, pins: new Set(readLsArr('rm_hub_pins')), order: readLsArr('rm_hub_order') };
  let stageTimers = [];
  let sheetAudio = null;
  const clearStageTimers = () => { stageTimers.forEach(clearTimeout); stageTimers = []; };
  const stopSheetAudio = () => { if (sheetAudio) { try { sheetAudio.pause(); } catch (_) { } sheetAudio = null; } };
  function toast(msg) {
    const t = document.getElementById('rmToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove('show'), 2800);
  }
  function fmtDate(ts) {
    try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts)); } catch (_) { return ''; }
  }
  function fmtDateTime(ts) {
    try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts)); } catch (_) { return ''; }
  }
  function toLocalInput(ts) {
    if (!ts) return '';
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function fmtCountdown(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(total / 86400), h = Math.floor((total % 86400) / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    const p = n => String(n).padStart(2, '0');
    if (d) return `${d} يوم ${p(h)}:${p(m)}:${p(s)}`;
    return `${p(h)}:${p(m)}:${p(s)}`;
  }
  function occasionGreeting() {
    const now = new Date(), mo = now.getMonth() + 1, day = now.getDate();
    if ((mo === 12 && day >= 24) || (mo === 1 && day <= 7)) return 'كل سنة وأنتم بخير… سنة جديدة مليانة حب ورسائل.';
    if (mo === 2 && day >= 10 && day <= 18) return 'كل سنة وأنت الحب… عيد حب سعيد.';
    if (mo === 3 && day >= 18 && day <= 24) return 'كل سنة وأنت طيب… عيد الأم سعيد.';
    if (mo === 5 && day >= 1 && day <= 5) return 'ربيع سعيد… ورسائل أحلى.';
    if (mo === 10 && day >= 1 && day <= 7) return 'ذكرى جميلة… وأيام أحلى.';
    return '';
  }

  const THEME_STYLES = {
    rose: { bg: ['#fff8f6', '#fbeae8', '#f4d9da'], ink: '#2c1a20', accent: '#8c3550', border: 'rgba(190,110,130,.38)', deco: '#e8a9bb' },
    ivory: { bg: ['#fffdf5', '#f8f0dd', '#efe2c3'], ink: '#3b2c1d', accent: '#8a6430', border: 'rgba(170,130,70,.38)', deco: '#d9b27c' },
    night: { bg: ['#2a1330', '#1b0d22', '#0f0715'], ink: '#f6eaf2', accent: '#f0c17d', border: 'rgba(232,190,140,.4)', deco: '#a86d9d' },
    birthday: { bg: ['#fffdf8', '#fff2e4', '#fbe0d4'], ink: '#3a2326', accent: '#b83d63', border: 'rgba(220,150,120,.42)', deco: '#e8a6b8' },
    garden: { bg: ['#f8fcf5', '#e9f2e4', '#d7e6d2'], ink: '#213220', accent: '#4e6b4a', border: 'rgba(96,130,90,.38)', deco: '#e6a9bb' },
    moon: { bg: ['#1d2749', '#111a37', '#090f22'], ink: '#eaf0ff', accent: '#e4d4a6', border: 'rgba(186,202,255,.38)', deco: '#8fa3dc' },
    lace: { bg: ['#ffffff', '#fbf7f7', '#f2e9ea'], ink: '#2e2428', accent: '#8b5a68', border: 'rgba(150,110,120,.34)', deco: '#e5c7cf' },
    love: { bg: ['#fff8f9', '#fde6eb', '#f7ccd6'], ink: '#38131c', accent: '#a3243f', border: 'rgba(200,90,110,.4)', deco: '#e47d92' }
  };
  const ROSE_SVG = `<svg viewBox="0 0 140 126" aria-hidden="true">
    <defs>
      <radialGradient id="rmRosA" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="#ffe8f0"/><stop offset=".42" stop-color="#f0a0ba"/><stop offset="1" stop-color="#8f3052"/></radialGradient>
      <radialGradient id="rmRosB" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fbd2df"/><stop offset=".55" stop-color="#dc7d9c"/><stop offset="1" stop-color="#7e2645"/></radialGradient>
      <linearGradient id="rmLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8aa682"/><stop offset="1" stop-color="#3c5945"/></linearGradient>
    </defs>
    <g class="rm-rose-stem">
      <path d="M70 120C68 98 72 82 70 64" fill="none" stroke="#5f7d62" stroke-width="3" stroke-linecap="round"/>
      <path d="M69 96C56 89 45 91 36 100c12 7 25 5 33-4Z" fill="url(#rmLeaf)"/>
      <path d="M71 91c13-9 25-8 36-2-11 9-25 10-36 2Z" fill="url(#rmLeaf)"/>
    </g>
    <g class="rm-rose-bloom">
      <ellipse cx="70" cy="50" rx="33" ry="29" fill="url(#rmRosB)"/>
      <ellipse cx="47" cy="42" rx="20" ry="23" fill="url(#rmRosA)" transform="rotate(-28 47 42)"/>
      <ellipse cx="93" cy="42" rx="20" ry="23" fill="url(#rmRosA)" transform="rotate(28 93 42)"/>
      <ellipse cx="52" cy="64" rx="20" ry="17" fill="url(#rmRosB)" transform="rotate(18 52 64)"/>
      <ellipse cx="88" cy="64" rx="20" ry="17" fill="url(#rmRosB)" transform="rotate(-18 88 64)"/>
      <ellipse cx="70" cy="38" rx="17" ry="15" fill="url(#rmRosA)"/>
      <path d="M58 48c3-10 11-16 12-16 2 0 10 6 12 16-5 6-19 6-24 0Z" fill="#ffdbe7" opacity=".85"/>
      <path d="M63 48c2-5 6-9 7-9 2 0 5 4 7 9-3 3-11 3-14 0Z" fill="#e47f9f"/>
      <path d="M70 44c-2 5-2 10 0 14 2-4 2-9 0-14Z" fill="#b95072"/>
      <path d="M50 49c4 9 12 15 20 15s16-6 20-15" fill="none" stroke="rgba(255,235,242,.5)" stroke-width="1.4" stroke-linecap="round"/>
    </g>
  </svg>`;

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
  const ROSE_SHEET_DECO = `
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

  const WM_ART = {
    heart: `<svg viewBox="0 0 100 92"><path d="${HEART_D}"/></svg>`,
    night: `<svg viewBox="0 0 100 100"><path d="M50 6v88M6 50h88M19 19l62 62M81 19L19 81M50 24l-8-8M50 24l8-8M50 76l-8 8M50 76l8 8M24 50l-8-8M24 50l-8 8M76 50l8-8M76 50l8 8"/></svg>`,
    birthday: `<svg viewBox="0 0 100 100"><path d="M22 78h56M25 62h50v14H25zM30 47h40v13H30zM35 33h30v12H35z"/><path d="M50 20v11M42 20v11M58 20v11M25 67c6-6 12 5 17 0s11 5 16 0 11 5 17 0"/></svg>`,
    garden: `<svg viewBox="0 0 100 100"><circle cx="50" cy="36" r="12"/><circle cx="33" cy="45" r="11"/><circle cx="67" cy="45" r="11"/><circle cx="39" cy="62" r="11"/><circle cx="61" cy="62" r="11"/><circle cx="50" cy="47" r="7"/><path d="M50 68v24M50 80c-8-6-16-5-22 1 6 6 15 6 22-1ZM50 76c8-6 16-5 22 1-6 6-15 6-22-1Z"/></svg>`,
    moon: `<svg viewBox="0 0 100 100"><path d="M62 20a32 32 0 1 0 0 60 26 26 0 1 1 0-60Z"/><path d="M72 28l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5Zm10 29l1.6 4.4 4.4 1.6-4.4 1.6L72 69l-1.6-4.4-4.4-1.6 4.4-1.6Z"/></svg>`,
    lace: `<svg viewBox="0 0 100 92"><path d="${HEART_D}"/><circle cx="50" cy="40" r="22" stroke-dasharray="2 6"/><path d="M50 54c-8-3-15-8-19-15M50 54c8-3 15-8 19-15"/></svg>`,
    love: `<svg viewBox="0 0 100 92"><path d="${HEART_D}"/><path d="M50 74C34 62 25 52 25 42c0-8 6-14 14-14 5 0 9 3 11 8 2-5 6-8 11-8 8 0 14 6 14 14 0 10-9 20-25 32Z" stroke-dasharray="3 5"/></svg>`
  };
  const SEAL_IC = {
    heart: `<path d="${HEART_D}" transform="translate(29 33) scale(.42)" fill="#ffe7c2" opacity=".95"/>`,
    star: `<path d="M50 30l5.8 12.3 13.2 1.7-9.7 9.2 2.5 13.1L50 59.8 38.2 66.3l2.5-13.1L31 44l13.2-1.7Z" fill="#ffe7c2"/>`,
    flower: `<g fill="#f7f4df"><circle cx="50" cy="36" r="8"/><circle cx="34" cy="45" r="8"/><circle cx="66" cy="45" r="8"/><circle cx="40" cy="61" r="8"/><circle cx="60" cy="61" r="8"/></g><circle cx="50" cy="48" r="6" fill="#f0c97a"/>`,
    moon: `<path d="M60 32a20 20 0 1 0 0 40 16 16 0 1 1 0-40Z" fill="#f7f2dd"/>`
  };
  const SEAL_ART = {
    ivory: { ring: ['#fbe9d0', '#d9a77a', '#9c6a4a'], wax: ['#f3d79d', '#c99a54', '#7c561d'], ic: 'heart' },
    night: { ring: ['#fbe9d0', '#d9a77a', '#9c6a4a'], wax: ['#c22c44', '#7c1226', '#3a0610'], ic: 'star' },
    birthday: { ring: ['#fff0d9', '#e6b98a', '#a36b45'], wax: ['#f0a2b8', '#c95b7e', '#7c2945'], ic: 'star' },
    garden: { ring: ['#f6ecd2', '#c9b07a', '#7c6a3d'], wax: ['#cfe3c4', '#6f9268', '#36553a'], ic: 'flower' },
    moon: { ring: ['#f6f0dd', '#c9bd96', '#746a52'], wax: ['#b9c9f2', '#5468a0', '#222c55'], ic: 'moon' },
    lace: { ring: ['#fff7f4', '#e6cfd4', '#a87a88'], wax: ['#fff5f7', '#e8cdd5', '#a87a88'], ic: 'heart' },
    love: { ring: ['#fbe9d0', '#d9a77a', '#9c6a4a'], wax: ['#ef6b78', '#b41f3a', '#600a18'], ic: 'heart' }
  };
  function sealSvg(theme) {
    const s = SEAL_ART[theme] || SEAL_ART.love;
    return `<svg viewBox="0 0 100 104" aria-hidden="true"><defs>
      <radialGradient id="rmWaxG" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${s.ring[0]}"/><stop offset=".5" stop-color="${s.ring[1]}"/><stop offset="1" stop-color="${s.ring[2]}"/></radialGradient>
      <radialGradient id="rmWaxW" cx="36%" cy="28%" r="72%"><stop offset="0" stop-color="${s.wax[0]}"/><stop offset=".6" stop-color="${s.wax[1]}"/><stop offset="1" stop-color="${s.wax[2]}"/></radialGradient>
    </defs>
    <circle cx="50" cy="52" r="46" fill="url(#rmWaxG)"/>
    <circle cx="50" cy="52" r="37" fill="url(#rmWaxW)"/>
    <circle cx="50" cy="52" r="31" fill="none" stroke="rgba(255,236,205,.55)" stroke-width="1.3"/>
    ${SEAL_IC[s.ic]}
    <ellipse class="rm-shine" cx="37" cy="32" rx="15" ry="5" fill="#fff" opacity=".35" transform="rotate(-32 37 32)"/></svg>`;
  }
  function sideDeco(star) {
    const m = star
      ? `<svg viewBox="0 0 24 24"><path d="M12 2l2.5 7.5H22l-6 4.5 2.3 7.5L12 17l-6.3 4.5L8 14 2 9.5h7.5Z"/></svg>`
      : `<svg viewBox="0 0 100 92"><path d="${HEART_D}"/></svg>`;
    return `<div class="rm-side l" aria-hidden="true">${m}<i></i>${m}</div><div class="rm-side r" aria-hidden="true">${m}<i></i>${m}</div>`;
  }
  function cornerDeco() {
    return ['tl', 'tr', 'bl', 'br'].map(c => `<svg class="rm-orn ${c}" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M2 24V7a5 5 0 0 1 5-5h17" /><path d="M7 18c0-6 5-11 11-11" />
      <path d="M7 10c2-1 4-1 5 1s-1 4-3 3c-2-1-2-3-2-4Z" fill="rgba(196,120,138,.38)" stroke="none" />
      <circle cx="24" cy="2" r="1.2" fill="rgba(196,120,138,.6)" stroke="none" /><circle cx="2" cy="24" r="1.2" fill="rgba(196,120,138,.6)" stroke="none" />
    </svg>`).join('');
  }
  const IVORY_SWAG = `<svg class="rm-swag rm-swag-ivory" viewBox="0 0 460 76" aria-hidden="true">
    <defs><linearGradient id="rmIvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecd7a2"/><stop offset=".5" stop-color="#b98f4d"/><stop offset="1" stop-color="#7b5a25"/></linearGradient></defs>
    <g fill="none" stroke="url(#rmIvG)" stroke-linecap="round">
      <path d="M206 22Q130 16 28 42" stroke-width="1.8"/>
      <path d="M186 20q-14-9-30-8M164 20q-13-8-28-6M140 22q-12-8-25-5M116 25q-12-7-23-4M92 29q-11-6-21-3" stroke-width="1.2"/>
      <path d="M184 24q-10 10-22 14M160 23q-9 11-20 15M134 24q-8 11-18 15M108 27q-7 10-16 14M82 32q-6 9-14 12" stroke-width="1.1"/>
    </g>
    <g fill="none" stroke="url(#rmIvG)" stroke-linecap="round" transform="translate(460 0) scale(-1 1)">
      <path d="M206 22Q130 16 28 42" stroke-width="1.8"/>
      <path d="M186 20q-14-9-30-8M164 20q-13-8-28-6M140 22q-12-8-25-5M116 25q-12-7-23-4M92 29q-11-6-21-3" stroke-width="1.2"/>
      <path d="M184 24q-10 10-22 14M160 23q-9 11-20 15M134 24q-8 11-18 15M108 27q-7 10-16 14M82 32q-6 9-14 12" stroke-width="1.1"/>
    </g>
    <g fill="#c9a25c"><circle cx="148" cy="16" r="2.8"/><circle cx="312" cy="16" r="2.8"/><circle cx="96" cy="36" r="2"/><circle cx="364" cy="36" r="2"/></g>
    <g fill="#b98a45"><path d="M230 19l4 7-6 4-5-6Z"/><path d="M222 27l3 5-4 3-3-4Z"/><path d="M238 27l-3 5 4 3 3-4Z"/></g>
  </svg>`;
  const IVORY_DECO = `    <svg class="d-bl" viewBox="0 0 96 68"><g fill="none" stroke="rgba(170,130,66,.7)" stroke-linecap="round"><path d="M6 60Q34 48 82 40" stroke-width="1.8"/><path d="M16 55q7-11 8-20M30 52q7-11 9-20M46 48q7-10 10-17M62 44q7-9 10-15M20 56q13 4 24 1M38 51q12 3 22 0M54 47q11 2 20-2" stroke-width="1.2"/></g><circle cx="28" cy="47" r="5" fill="rgba(201,162,92,.5)"/><circle cx="28" cy="47" r="2" fill="#f6e8c4"/><circle cx="72" cy="42" r="2" fill="rgba(185,138,69,.8)"/></svg>
    <svg class="d-br" viewBox="0 0 96 68"><g fill="none" stroke="rgba(170,130,66,.7)" stroke-linecap="round"><path d="M6 60Q34 48 82 40" stroke-width="1.8"/><path d="M16 55q7-11 8-20M30 52q7-11 9-20M46 48q7-10 10-17M62 44q7-9 10-15M20 56q13 4 24 1M38 51q12 3 22 0M54 47q11 2 20-2" stroke-width="1.2"/></g><circle cx="28" cy="47" r="5" fill="rgba(201,162,92,.5)"/><circle cx="28" cy="47" r="2" fill="#f6e8c4"/><circle cx="72" cy="42" r="2" fill="rgba(185,138,69,.8)"/></svg>`;
  const LOVE_SWAG = `<svg class="rm-swag rm-swag-love" viewBox="0 0 460 78" aria-hidden="true">
    <defs><linearGradient id="rmLvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef7a8e"/><stop offset=".55" stop-color="#c02a48"/><stop offset="1" stop-color="#7c1028"/></linearGradient></defs>
    <path d="M12 16Q230 56 448 16" fill="none" stroke="rgba(170,45,70,.45)" stroke-width="1.4"/>
    <g fill="url(#rmLvG)">
      <path d="${HEART_D}" transform="translate(26 12) scale(.16)"/>
      <path d="${HEART_D}" transform="translate(76 22) scale(.11)"/>
      <path d="${HEART_D}" transform="translate(122 29) scale(.17)"/>
      <path d="${HEART_D}" transform="translate(176 35) scale(.11)"/>
      <path d="${HEART_D}" transform="translate(226 39) scale(.18)"/>
      <path d="${HEART_D}" transform="translate(280 35) scale(.11)"/>
      <path d="${HEART_D}" transform="translate(330 29) scale(.17)"/>
      <path d="${HEART_D}" transform="translate(380 22) scale(.11)"/>
      <path d="${HEART_D}" transform="translate(418 12) scale(.16)"/>
    </g>
    <g fill="#d5a55e"><circle cx="52" cy="17" r="1.6"/><circle cx="100" cy="25" r="1.5"/><circle cx="150" cy="33" r="1.5"/><circle cx="204" cy="38" r="1.4"/><circle cx="256" cy="38" r="1.4"/><circle cx="306" cy="33" r="1.5"/><circle cx="358" cy="25" r="1.5"/><circle cx="404" cy="17" r="1.6"/></g>
  </svg>`;
  const LOVE_DECO = `<svg class="d-fill" viewBox="0 0 620 880" preserveAspectRatio="xMidYMid slice"><g fill="rgba(190,55,85,.38)">
    <path d="${HEART_D}" transform="translate(56 180) scale(.14)"/><path d="${HEART_D}" transform="translate(536 250) scale(.1)"/><path d="${HEART_D}" transform="translate(72 520) scale(.09)"/><path d="${HEART_D}" transform="translate(524 640) scale(.13)"/><path d="${HEART_D}" transform="translate(92 760) scale(.11)"/>
  </g><g fill="rgba(213,165,94,.55)"><circle cx="72" cy="300" r="2"/><circle cx="548" cy="420" r="2.2"/><circle cx="60" cy="640" r="1.8"/><circle cx="552" cy="760" r="1.8"/><circle cx="500" cy="150" r="1.6"/></g></svg>`;
  const LACE_GARLAND = `<svg class="rm-swag rm-swag-lace" viewBox="0 0 460 74" aria-hidden="true">
    <g fill="none" stroke="rgba(190,125,145,.42)" stroke-linecap="round">
      <path d="M10 18Q230 46 450 18" stroke-width="1.2"/>
      <path d="M28 22q12 20 24 0M76 27q12 20 24 0M124 31q12 20 24 0M172 34q12 20 24 0M220 36q12 20 24 0M268 34q12 20 24 0M316 31q12 20 24 0M364 27q12 20 24 0M412 22q12 20 24 0" stroke-width="1" stroke-dasharray="1 4"/>
    </g>
    <g fill="#fffafb" stroke="rgba(190,125,145,.5)" stroke-width=".7"><circle cx="40" cy="43" r="3"/><circle cx="88" cy="47" r="2.6"/><circle cx="136" cy="51" r="3"/><circle cx="184" cy="54" r="2.4"/><circle cx="232" cy="56" r="3.2"/><circle cx="280" cy="54" r="2.4"/><circle cx="328" cy="51" r="3"/><circle cx="376" cy="47" r="2.6"/><circle cx="424" cy="43" r="3"/></g>
    <g fill="none" stroke="rgba(200,140,158,.6)" stroke-width="1.4"><path d="M40 20q-8-12-16-4 4 8 16 4Zm0 0q8-12 16-4-4 8-16 4Z"/><path d="M420 20q-8-12-16-4 4 8 16 4Zm0 0q8-12 16-4-4 8-16 4Z"/></g>
  </svg>`;
  const LACE_MED = `<svg viewBox="0 0 70 70"><g fill="none" stroke="rgba(190,125,145,.55)"><circle cx="35" cy="35" r="27" stroke-dasharray="2 5"/><circle cx="35" cy="35" r="19"/><path d="M35 14v6M35 50v6M14 35h6M50 35h6M20 20l4 4M46 46l4 4M50 20l-4 4M24 46l-4 4"/></g><path d="${HEART_D}" transform="translate(29.5 26) scale(.11)" fill="rgba(190,125,145,.45)"/></svg>`;
  const LACE_DECO = `<div class="d-pearls l"></div><div class="d-pearls r"></div>
    <div class="d-bl">${LACE_MED}</div><div class="d-br">${LACE_MED}</div>`;
  const NIGHT_SWAG = `<svg class="rm-swag rm-swag-night" viewBox="0 0 460 76" aria-hidden="true">
    <defs><linearGradient id="rmNtBell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fae6b2"/><stop offset=".55" stop-color="#c99c4e"/><stop offset="1" stop-color="#7f571d"/></linearGradient>
      <linearGradient id="rmNtRib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3203a"/><stop offset="1" stop-color="#560b18"/></linearGradient></defs>
    <g fill="none" stroke-linecap="round">
      <path d="M210 22Q128 16 26 42" stroke="#1e3f2b" stroke-width="2.4"/>
      <path d="M188 21l-18-11M170 21l-20-10M150 22l-20-8M128 24l-18-8M104 27l-17-7M80 31l-16-6M56 36l-14-4" stroke="#3a6a4b" stroke-width="1.5"/>
      <path d="M186 24l-15 12M166 24l-16 14M144 25l-15 14M122 27l-14 14M98 30l-12 13M74 34l-11 12M50 38l-9 10" stroke="#2c593e" stroke-width="1.4"/>
    </g>
    <g fill="none" stroke-linecap="round" transform="translate(460 0) scale(-1 1)">
      <path d="M210 22Q128 16 26 42" stroke="#1e3f2b" stroke-width="2.4"/>
      <path d="M188 21l-18-11M170 21l-20-10M150 22l-20-8M128 24l-18-8M104 27l-17-7M80 31l-16-6M56 36l-14-4" stroke="#3a6a4b" stroke-width="1.5"/>
      <path d="M186 24l-15 12M166 24l-16 14M144 25l-15 14M122 27l-14 14M98 30l-12 13M74 34l-11 12M50 38l-9 10" stroke="#2c593e" stroke-width="1.4"/>
    </g>
    <path d="M192 26c-8-10-22-11-28-4 7 4 9 11 5 16 8 1 18-3 23-12Z" fill="#214a32" stroke="#163322" stroke-width=".7"/>
    <path d="M268 26c8-10 22-11 28-4-7 4-9 11-5 16-8 1-18-3-23-12Z" fill="#214a32" stroke="#163322" stroke-width=".7"/>
    <path d="M214 34L196 58l14-4 8 8 6-26" fill="url(#rmNtRib)" opacity=".9"/>
    <path d="M246 34l18 24-14-4-8 8-6-26" fill="url(#rmNtRib)" opacity=".9"/>
    <path d="M180 34c-4 0-6 6-7 10h14c-1-4-3-10-7-10Z" fill="url(#rmNtBell)"/><circle cx="180" cy="45" r="1.8" fill="#7c5419"/>
    <path d="M280 34c-4 0-6 6-7 10h14c-1-4-3-10-7-10Z" fill="url(#rmNtBell)"/><circle cx="280" cy="45" r="1.8" fill="#7c5419"/>
    <g><circle cx="164" cy="24" r="3.2" fill="#a3203a"/><circle cx="170" cy="29" r="2.8" fill="#c22940"/><circle cx="160" cy="31" r="2.5" fill="#7d1424"/><circle cx="296" cy="24" r="3.2" fill="#a3203a"/><circle cx="290" cy="29" r="2.8" fill="#c22940"/><circle cx="300" cy="31" r="2.5" fill="#7d1424"/><circle cx="94" cy="29" r="2.5" fill="#a3203a"/><circle cx="366" cy="29" r="2.5" fill="#a3203a"/></g>
    <path d="M126 14l1.2 3.2 3.3.8-3.3 1L126 22l-1.2-3-3.3-1 3.3-.8Z" fill="#c99f55"/><path d="M334 14l1.2 3.2 3.3.8-3.3 1L334 22l-1.2-3-3.3-1 3.3-.8Z" fill="#c99f55"/>
  </svg>`;
  const NIGHT_DECO = `<svg class="d-tl d-snow" viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5 12l-2-2M5 12l-2 2M19 12l2-2M19 12l2 2"/></svg>
    <svg class="d-tr d-snow" viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5 12l-2-2M5 12l-2 2M19 12l2-2M19 12l2 2"/></svg>
    <svg class="d-bl" viewBox="0 0 74 56"><g fill="none" stroke-linecap="round"><path d="M6 48Q28 38 62 34" stroke="#1e3f2b" stroke-width="2"/><path d="M14 45l4-14M26 42l6-14M38 39l6-12M50 36l6-10M18 45l14 6M32 42l12 6M44 39l11 5" stroke="#3a6a4b" stroke-width="1.35"/></g><path d="M10 38c-2-10 4-20 13-22-1 7 2 13 8 16-4 7-13 10-21 6Z" fill="#214a32"/><circle cx="22" cy="40" r="3.4" fill="#a3203a"/><circle cx="28" cy="44" r="2.8" fill="#c22940"/><circle cx="17" cy="45" r="2.6" fill="#7d1424"/><path d="M56 14l1.2 3.2 3.3.8-3.3 1L56 22l-1.2-3-3.3-1 3.3-.8Z" fill="#c99f55"/></svg>
    <svg class="d-br" viewBox="0 0 74 56"><g fill="none" stroke-linecap="round"><path d="M6 48Q28 38 62 34" stroke="#1e3f2b" stroke-width="2"/><path d="M14 45l4-14M26 42l6-14M38 39l6-12M50 36l6-10M18 45l14 6M32 42l12 6M44 39l11 5" stroke="#3a6a4b" stroke-width="1.35"/></g><path d="M10 38c-2-10 4-20 13-22-1 7 2 13 8 16-4 7-13 10-21 6Z" fill="#214a32"/><circle cx="22" cy="40" r="3.4" fill="#a3203a"/><circle cx="28" cy="44" r="2.8" fill="#c22940"/><circle cx="17" cy="45" r="2.6" fill="#7d1424"/><path d="M56 14l1.2 3.2 3.3.8-3.3 1L56 22l-1.2-3-3.3-1 3.3-.8Z" fill="#c99f55"/></svg>`;

  const BIRTHDAY_BUNTING = `<svg class="rm-swag rm-swag-birthday" viewBox="0 0 460 76" aria-hidden="true">
    <path d="M10 12Q230 46 450 12" fill="none" stroke="rgba(190,140,90,.7)" stroke-width="1.5"/>
    <g stroke="rgba(150,95,95,.18)" stroke-width=".8">
      <path d="M26 16L44 18 35 43Z" fill="#e9a6b8"/><path d="M70 22L88 24 79 49Z" fill="#f0d094"/><path d="M114 27L132 29 123 54Z" fill="#b8d0b0"/><path d="M158 31L176 33 167 58Z" fill="#f6ead2"/><path d="M202 34L220 36 211 61Z" fill="#c76b88"/>
      <path d="M246 34L264 36 255 61Z" fill="#f0d094"/><path d="M290 31L308 33 299 58Z" fill="#e9a6b8"/><path d="M334 27L352 29 343 54Z" fill="#b8d0b0"/><path d="M378 22L396 24 387 49Z" fill="#f6ead2"/><path d="M420 16L438 18 429 43Z" fill="#c76b88"/>
    </g>
    <g fill="#d9b27c"><circle cx="57" cy="20" r="1.6"/><circle cx="101" cy="25" r="1.6"/><circle cx="145" cy="30" r="1.6"/><circle cx="189" cy="34" r="1.6"/><circle cx="233" cy="35" r="1.6"/><circle cx="277" cy="34" r="1.6"/><circle cx="321" cy="30" r="1.6"/><circle cx="365" cy="25" r="1.6"/><circle cx="409" cy="20" r="1.6"/></g>
    <g fill="rgba(240,208,148,.9)"><path d="M12 10l4 4-4 4-4-4Z"/><path d="M448 10l4 4-4 4-4-4Z"/></g>
  </svg>`;
  const BIRTHDAY_DECO = `<svg class="d-fill d-confetti" viewBox="0 0 620 900" preserveAspectRatio="xMidYMid slice"><g opacity=".72">
      <circle cx="70" cy="150" r="3.2" fill="#e9a6b8"/><circle cx="540" cy="120" r="2.8" fill="#d9b27c"/><circle cx="90" cy="360" r="2.6" fill="#9db996"/><circle cx="556" cy="320" r="3" fill="#e9a6b8"/><circle cx="64" cy="560" r="2.8" fill="#d9b27c"/><circle cx="540" cy="540" r="2.6" fill="#c76b88"/><circle cx="84" cy="740" r="3" fill="#9db996"/><circle cx="548" cy="720" r="3" fill="#d9b27c"/><circle cx="150" cy="110" r="2.4" fill="#c76b88"/><circle cx="480" cy="170" r="2.4" fill="#9db996"/>
      <rect x="112" y="210" width="10" height="4" rx="1" fill="#e9a6b8" transform="rotate(32 117 212)"/><rect x="498" y="250" width="10" height="4" rx="1" fill="#9db996" transform="rotate(-38 503 252)"/><rect x="56" y="440" width="9" height="4" rx="1" fill="#c76b88" transform="rotate(-24 60 442)"/><rect x="558" y="600" width="10" height="4" rx="1" fill="#e9a6b8" transform="rotate(40 563 602)"/><rect x="118" y="680" width="9" height="4" rx="1" fill="#d9b27c" transform="rotate(-34 122 682)"/><rect x="500" y="800" width="10" height="4" rx="1" fill="#9db996" transform="rotate(18 505 802)"/>
      <path d="M134 290l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#d9b27c"/><path d="M482 390l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" fill="#e9a6b8"/><path d="M102 600l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" fill="#9db996"/><path d="M526 460l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" fill="#d9b27c"/>
      <path d="M140 470c8 6 14 14 14 24M500 180c-8 6-12 14-12 22M92 260c6 10 6 20 2 30M544 650c-8 8-10 18-8 28" fill="none" stroke="#e9a6b8" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    </g></svg>
    <svg class="d-bl d-balloons" viewBox="0 0 110 190"><defs><radialGradient id="rmBalA" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fbd3de"/><stop offset="1" stop-color="#d46a8c"/></radialGradient><radialGradient id="rmBalB" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fbe8b8"/><stop offset="1" stop-color="#d3a04e"/></radialGradient><radialGradient id="rmBalC" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#d6e8cf"/><stop offset="1" stop-color="#7fa17b"/></radialGradient></defs>
      <g fill="none" stroke="rgba(150,95,105,.5)" stroke-width="1"><path d="M38 82c-8 34-6 66 4 98"/><path d="M60 66c6 42 8 78 2 114"/><path d="M82 86c4 32 0 60-10 90"/></g>
      <g><ellipse cx="38" cy="48" rx="23" ry="28" fill="url(#rmBalA)"/><path d="M33 78l5-5 5 5-5 4Z" fill="#c95b7e"/><ellipse cx="30" cy="37" rx="6" ry="9" fill="rgba(255,255,255,.4)" transform="rotate(-25 30 37)"/>
      <ellipse cx="60" cy="38" rx="20" ry="25" fill="url(#rmBalB)"/><path d="M55 65l5-5 5 5-5 4Z" fill="#b98a45"/><ellipse cx="53" cy="29" rx="5" ry="8" fill="rgba(255,255,255,.42)" transform="rotate(-25 53 29)"/>
      <ellipse cx="82" cy="54" rx="18" ry="23" fill="url(#rmBalC)"/><path d="M78 79l4-4 4 4-4 4Z" fill="#5f7f5c"/><ellipse cx="76" cy="46" rx="4.5" ry="7" fill="rgba(255,255,255,.4)" transform="rotate(-25 76 46)"/></g></svg>
    <svg class="d-br d-balloons" viewBox="0 0 110 190"><defs><radialGradient id="rmBalD" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fbd3de"/><stop offset="1" stop-color="#d46a8c"/></radialGradient><radialGradient id="rmBalE" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fbe8b8"/><stop offset="1" stop-color="#d3a04e"/></radialGradient><radialGradient id="rmBalF" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#d6e8cf"/><stop offset="1" stop-color="#7fa17b"/></radialGradient></defs>
      <g fill="none" stroke="rgba(150,95,105,.5)" stroke-width="1"><path d="M38 82c-8 34-6 66 4 98"/><path d="M60 66c6 42 8 78 2 114"/><path d="M82 86c4 32 0 60-10 90"/></g>
      <g><ellipse cx="38" cy="48" rx="23" ry="28" fill="url(#rmBalD)"/><path d="M33 78l5-5 5 5-5 4Z" fill="#c95b7e"/><ellipse cx="30" cy="37" rx="6" ry="9" fill="rgba(255,255,255,.4)" transform="rotate(-25 30 37)"/>
      <ellipse cx="60" cy="38" rx="20" ry="25" fill="url(#rmBalE)"/><path d="M55 65l5-5 5 5-5 4Z" fill="#b98a45"/><ellipse cx="53" cy="29" rx="5" ry="8" fill="rgba(255,255,255,.42)" transform="rotate(-25 53 29)"/>
      <ellipse cx="82" cy="54" rx="18" ry="23" fill="url(#rmBalF)"/><path d="M78 79l4-4 4 4-4 4Z" fill="#5f7f5c"/><ellipse cx="76" cy="46" rx="4.5" ry="7" fill="rgba(255,255,255,.4)" transform="rotate(-25 76 46)"/></g></svg>`;
  const GARDEN_SWAG = `<svg class="rm-swag rm-swag-garden" viewBox="0 0 460 86" aria-hidden="true">
    <g fill="none" stroke-linecap="round"><path d="M14 58Q120 18 230 30T446 58" stroke="#5f8059" stroke-width="1.8"/><path d="M96 26q-10-10-22-8M134 24q-8-12-20-11M176 25q-8-11-20-10M286 26q8-11 20-10M328 25q8-12 20-11M368 27q10-10 22-8M52 44q8-10 20-8M400 44q-8-10-20-8" stroke="#7a9a72" stroke-width="1.2"/></g>
    <g fill="#7a9a72"><ellipse cx="52" cy="38" rx="11" ry="4" transform="rotate(-26 52 38)"/><ellipse cx="88" cy="28" rx="10" ry="4" transform="rotate(-42 88 28)"/><ellipse cx="120" cy="23" rx="9" ry="3.6" transform="rotate(-50 120 23)"/><ellipse cx="172" cy="24" rx="9" ry="3.6" transform="rotate(-38 172 24)"/><ellipse cx="288" cy="24" rx="9" ry="3.6" transform="rotate(38 288 24)"/><ellipse cx="340" cy="23" rx="9" ry="3.6" transform="rotate(50 340 23)"/><ellipse cx="372" cy="28" rx="10" ry="4" transform="rotate(42 372 28)"/><ellipse cx="408" cy="38" rx="11" ry="4" transform="rotate(26 408 38)"/></g>
    <g fill="#557a57"><ellipse cx="68" cy="46" rx="10" ry="3.6" transform="rotate(24 68 46)"/><ellipse cx="108" cy="36" rx="9" ry="3.4" transform="rotate(36 108 36)"/><ellipse cx="148" cy="31" rx="8" ry="3.2" transform="rotate(42 148 31)"/><ellipse cx="392" cy="46" rx="10" ry="3.6" transform="rotate(-24 392 46)"/><ellipse cx="352" cy="36" rx="9" ry="3.4" transform="rotate(-36 352 36)"/><ellipse cx="312" cy="31" rx="8" ry="3.2" transform="rotate(-42 312 31)"/></g>
    <g transform="translate(78 26)"><circle cx="0" cy="-7" r="5" fill="#fffaf2"/><circle cx="6.7" cy="-2.2" r="5" fill="#fffaf2"/><circle cx="4.1" cy="5.7" r="5" fill="#fffaf2"/><circle cx="-4.1" cy="5.7" r="5" fill="#fffaf2"/><circle cx="-6.7" cy="-2.2" r="5" fill="#fffaf2"/><circle cx="0" cy="0" r="4" fill="#e6b95c"/></g>
    <g transform="translate(382 26)"><circle cx="0" cy="-7" r="5" fill="#fffaf2"/><circle cx="6.7" cy="-2.2" r="5" fill="#fffaf2"/><circle cx="4.1" cy="5.7" r="5" fill="#fffaf2"/><circle cx="-4.1" cy="5.7" r="5" fill="#fffaf2"/><circle cx="-6.7" cy="-2.2" r="5" fill="#fffaf2"/><circle cx="0" cy="0" r="4" fill="#e6b95c"/></g>
    <g transform="translate(114 34)"><circle cx="-4" cy="0" r="4" fill="#e9a6b8"/><circle cx="4" cy="0" r="4" fill="#e9a6b8"/><circle cx="0" cy="-4" r="4" fill="#e9a6b8"/><circle cx="0" cy="4" r="4" fill="#e9a6b8"/><circle cx="0" cy="0" r="2.6" fill="#f6e2a4"/></g>
    <g transform="translate(346 34)"><circle cx="-4" cy="0" r="4" fill="#e9a6b8"/><circle cx="4" cy="0" r="4" fill="#e9a6b8"/><circle cx="0" cy="-4" r="4" fill="#e9a6b8"/><circle cx="0" cy="4" r="4" fill="#e9a6b8"/><circle cx="0" cy="0" r="2.6" fill="#f6e2a4"/></g>
  </svg>`;
  const GARDEN_VINE = `<svg viewBox="0 0 60 340"><g fill="none" stroke="#5f8059" stroke-width="1.8" stroke-linecap="round"><path d="M18 0C40 46 4 96 26 142s-16 100 6 148 0 40 6 50"/></g><g fill="#7a9a72"><ellipse cx="30" cy="44" rx="11" ry="4" transform="rotate(34 30 44)"/><ellipse cx="12" cy="86" rx="10" ry="3.6" transform="rotate(-34 12 86)"/><ellipse cx="32" cy="132" rx="10" ry="3.6" transform="rotate(32 32 132)"/><ellipse cx="10" cy="182" rx="10" ry="3.6" transform="rotate(-32 10 182)"/><ellipse cx="32" cy="228" rx="10" ry="3.6" transform="rotate(30 32 228)"/><ellipse cx="14" cy="276" rx="9" ry="3.4" transform="rotate(-30 14 276)"/></g><g fill="#557a57"><ellipse cx="14" cy="66" rx="9" ry="3.4" transform="rotate(-28 14 66)"/><ellipse cx="36" cy="108" rx="9" ry="3.4" transform="rotate(28 36 108)"/><ellipse cx="12" cy="158" rx="9" ry="3.4" transform="rotate(-28 12 158)"/><ellipse cx="36" cy="204" rx="9" ry="3.4" transform="rotate(28 36 204)"/><ellipse cx="16" cy="252" rx="9" ry="3.4" transform="rotate(-28 16 252)"/></g><g transform="translate(22 310)"><circle cx="0" cy="-6" r="4.4" fill="#fffaf2"/><circle cx="5.7" cy="-1.9" r="4.4" fill="#fffaf2"/><circle cx="3.5" cy="4.9" r="4.4" fill="#fffaf2"/><circle cx="-3.5" cy="4.9" r="4.4" fill="#fffaf2"/><circle cx="-5.7" cy="-1.9" r="4.4" fill="#fffaf2"/><circle cx="0" cy="0" r="3.4" fill="#e6b95c"/></g></svg>`;
  const GARDEN_BLOOM = `<svg viewBox="0 0 100 86"><g fill="#7a9a72"><ellipse cx="26" cy="56" rx="14" ry="5" transform="rotate(-32 26 56)"/><ellipse cx="44" cy="68" rx="13" ry="4.6" transform="rotate(12 44 68)"/></g><g fill="#557a57"><ellipse cx="14" cy="72" rx="12" ry="4.4" transform="rotate(18 14 72)"/><ellipse cx="52" cy="54" rx="11" ry="4" transform="rotate(40 52 54)"/></g><g transform="translate(34 42)"><circle cx="0" cy="-9" r="6.4" fill="#fffaf2"/><circle cx="8.6" cy="-2.8" r="6.4" fill="#fffaf2"/><circle cx="5.3" cy="7.3" r="6.4" fill="#fffaf2"/><circle cx="-5.3" cy="7.3" r="6.4" fill="#fffaf2"/><circle cx="-8.6" cy="-2.8" r="6.4" fill="#fffaf2"/><circle cx="0" cy="0" r="5" fill="#e6b95c"/></g><g transform="translate(64 64) scale(.72)"><circle cx="0" cy="-9" r="6.4" fill="#fbe4ea"/><circle cx="8.6" cy="-2.8" r="6.4" fill="#fbe4ea"/><circle cx="5.3" cy="7.3" r="6.4" fill="#fbe4ea"/><circle cx="-5.3" cy="7.3" r="6.4" fill="#fbe4ea"/><circle cx="-8.6" cy="-2.8" r="6.4" fill="#fbe4ea"/><circle cx="0" cy="0" r="5" fill="#e6b95c"/></g></svg>`;
  const GARDEN_DECO = `<div class="d-vine l">${GARDEN_VINE}</div><div class="d-vine r">${GARDEN_VINE}</div>
    <svg class="d-bl d-bloom" viewBox="0 0 100 86">${GARDEN_BLOOM.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
    <svg class="d-br d-bloom" viewBox="0 0 100 86">${GARDEN_BLOOM.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
    <svg class="d-bfly" viewBox="0 0 60 50"><g fill="none" stroke="rgba(170,120,90,.55)" stroke-width="1.2"><path d="M30 26c-10-18-26-22-20-6 4 10 14 10 20 6Zm0 0c10-18 26-22 20-6-4 10-14 10-20 6Zm0 0c-8 12-18 16-14 5 3-7 9-7 14-5Zm0 0c8 12 18 16 14 5-3-7-9-7-14-5Z" fill="rgba(233,166,184,.3)"/><path d="M30 18v16" stroke-linecap="round"/><path d="M30 18c-2-5-5-6-7-8M30 18c2-5 5-6 7-8" stroke-linecap="round"/></g></svg>`;

  const MOON_STAR = `<path d="M0-9l2.6 5.8 6.3.7-4.7 4.2 1.4 6.1L0 4.2l-5.6 3.6 1.4-6.1L-8.9-2.5l6.3-.7Z"/>`;
  const MOON_GARLAND = `<svg class="rm-swag rm-swag-moon" viewBox="0 0 460 86" aria-hidden="true">
    <defs><linearGradient id="rmMnG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset=".6" stop-color="#c9d6ff"/><stop offset="1" stop-color="#8fa3dc"/></linearGradient></defs>
    <path d="M10 16Q230 54 450 16" fill="none" stroke="rgba(190,205,255,.5)" stroke-width="1.3"/>
    <g fill="url(#rmMnG)"><g transform="translate(46 28) scale(1.2)">${MOON_STAR}</g><g transform="translate(96 38) scale(.8)">${MOON_STAR}</g><g transform="translate(140 45) scale(1.05)">${MOON_STAR}</g><g transform="translate(320 45) scale(1.05)">${MOON_STAR}</g><g transform="translate(364 38) scale(.8)">${MOON_STAR}</g><g transform="translate(414 28) scale(1.2)">${MOON_STAR}</g></g>
    <g fill="#e4d4a6"><circle cx="70" cy="33" r="1.7"/><circle cx="118" cy="41" r="1.5"/><circle cx="160" cy="48" r="1.4"/><circle cx="300" cy="48" r="1.4"/><circle cx="342" cy="41" r="1.5"/><circle cx="390" cy="33" r="1.7"/></g>
  </svg>`;
  const MOON_CLOUD = `<svg viewBox="0 0 120 60"><g fill="rgba(190,205,255,.1)" stroke="rgba(190,205,255,.4)" stroke-width="1" stroke-linecap="round"><path d="M12 46c8-12 24-14 34-6 6-12 26-14 36-2 10-4 22 2 24 12-6 6-16 8-26 6-10 8-28 8-38 0-12 4-24 0-30-10Z"/><path d="M34 38c4-6 12-7 17-3 3-6 13-7 18-1 5-2 11 1 12 6" fill="none"/></g><g fill="#e4d4a6"><circle cx="96" cy="18" r="1.6"/><circle cx="108" cy="10" r="1.1"/></g></svg>`;
  const MOON_DECO = `<svg class="d-fill d-starfield" viewBox="0 0 620 900" preserveAspectRatio="xMidYMid slice"><defs><path id="rmStarSm" d="M0-6l1.8 4 4.3.5-3.2 2.9 1 4.2L0 3l-3.9 2.6 1-4.2L-6.1-1.5l4.3-.5Z"/></defs><g fill="rgba(210,220,255,.62)"><use href="#rmStarSm" x="72" y="150"/><use href="#rmStarSm" x="540" y="118" transform="scale(1.2)"/><use href="#rmStarSm" x="96" y="420"/><use href="#rmStarSm" x="520" y="390"/><use href="#rmStarSm" x="64" y="690"/><use href="#rmStarSm" x="552" y="650"/><use href="#rmStarSm" x="154" y="250"/><use href="#rmStarSm" x="470" y="230"/><circle cx="120" cy="330" r="1.8"/><circle cx="500" cy="300" r="2"/><circle cx="86" cy="560" r="1.6"/><circle cx="534" cy="500" r="1.8"/><circle cx="120" cy="790" r="2"/><circle cx="506" cy="770" r="1.6"/><circle cx="568" cy="200" r="1.4"/><circle cx="48" cy="260" r="1.4"/></g></svg>
    <svg class="d-tl d-crescent" viewBox="0 0 48 48"><path d="M30 8a18 18 0 1 0 0 32 14 14 0 1 1 0-32Z" fill="rgba(228,212,166,.72)"/><path d="M36 10l1.8 4.6 4.6 1.8-4.6 1.8L36 23l-1.8-4.8-4.6-1.8 4.6-1.8Z" fill="rgba(210,220,255,.8)"/></svg>
    <svg class="d-tr d-crescent" viewBox="0 0 48 48"><path d="M30 8a18 18 0 1 0 0 32 14 14 0 1 1 0-32Z" fill="rgba(228,212,166,.72)"/><path d="M36 10l1.8 4.6 4.6 1.8-4.6 1.8L36 23l-1.8-4.8-4.6-1.8 4.6-1.8Z" fill="rgba(210,220,255,.8)"/></svg>
    <svg class="d-bl d-cloud" viewBox="0 0 120 60">${MOON_CLOUD.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
    <svg class="d-br d-cloud" viewBox="0 0 120 60">${MOON_CLOUD.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  const sheetDeco = function (theme) {
    if (!theme || theme === 'rose') return ROSE_SHEET_DECO;
    const swags = { ivory: IVORY_SWAG, love: LOVE_SWAG, lace: LACE_GARLAND, night: NIGHT_SWAG, birthday: BIRTHDAY_BUNTING, garden: GARDEN_SWAG, moon: MOON_GARLAND };
    const decos = { ivory: IVORY_DECO, love: LOVE_DECO, lace: LACE_DECO, night: NIGHT_DECO, birthday: BIRTHDAY_DECO, garden: GARDEN_DECO, moon: MOON_DECO };
    const sides = ['ivory', 'love', 'lace'].includes(theme) ? sideDeco(false) : (['night', 'moon'].includes(theme) ? sideDeco(true) : '');
    const corners = ['ivory', 'love', 'lace'].includes(theme) ? cornerDeco() : '';
    const wm = WM_ART[theme] || WM_ART.heart;
    return `
    <div class="rm-paper" aria-hidden="true"><i></i></div>
    <div class="rm-frame" aria-hidden="true"></div>
    <div class="rm-wm" aria-hidden="true">${wm}</div>
    ${swags[theme] || ''}
    ${sides}
    ${corners}
    <div class="rm-deco d-${theme}" aria-hidden="true">${decos[theme] || ''}</div>
    <div class="rm-wax rm-wax-${theme}" aria-hidden="true">${sealSvg(theme)}</div>`;
  };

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
  const HUB_IC = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-9 9"/></svg>',
    song: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    lock: IC.lock,
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9.5 8.5c.3 3 2.5 5.2 5.5 5.5.6.1 1.2-.5 1.2-1.1 0-.4-.3-.7-.7-.8l-1.4-.4c-.4-.1-.8 0-1 .4l-.3.4c-.9-.5-1.5-1.1-2-2l.4-.3c.4-.2.5-.6.4-1l-.4-1.4c-.1-.4-.4-.7-.8-.7-.6 0-1.2.6-1.1 1.2Z" fill="currentColor" stroke="none"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 3v1H7v-1l3-3-1-6Z"/><path d="M12 14v6"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    order: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16M7 4L4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7l4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  function closeShareMenus() {
    document.querySelectorAll('.rm-share-menu:not([hidden])').forEach(m => {
      m.hidden = true;
      const btn = m.closest('.rm-card') && m.closest('.rm-card').querySelector('.t-share');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }
  const arPlural = (n, one, two, few) => (n === 1 ? one : (n === 2 ? two : few));
  const hubTheme = l => THEME_STYLES[l.theme] ? l.theme : 'rose';
  const saveHubPrefs = () => { try { localStorage.setItem('rm_hub_pins', JSON.stringify([...state.pins])); localStorage.setItem('rm_hub_order', JSON.stringify(state.order)); } catch (_) { } };
  function hubOrderedAll() {
    const base = state.letters || [];
    const byId = new Map(base.map(l => [l.id, l]));
    const seen = new Set(), ordered = [];
    for (const id of state.order) { const l = byId.get(id); if (l && !seen.has(id)) { ordered.push(l); seen.add(id); } }
    const full = base.filter(l => !seen.has(l.id)).concat(ordered);
    return full.filter(l => state.pins.has(l.id)).concat(full.filter(l => !state.pins.has(l.id)));
  }
  function hubMatches(l) {
    const q = state.hubQuery.trim().toLowerCase();
    if (q && !((l.title || '') + ' ' + (l.sender || '')).toLowerCase().includes(q)) return false;
    const f = state.hubFilter;
    if (f === 'memories') return (Number(l.photoCount) || 0) > 0;
    if (f === 'song') return !!l.hasSong;
    if (f === 'locked') return !!(l.unlockAt && Number(l.unlockAt) > Date.now());
    return true;
  }
  function hubShown() { return hubOrderedAll().filter(hubMatches); }
  function togglePin(id) {
    if (state.pins.has(id)) { state.pins.delete(id); toast('اتشالت من التثبيت'); }
    else { state.pins.add(id); state.hubOrdering = false; toast('اتثبتت في الأعلى ✓'); }
    saveHubPrefs(); renderHub();
  }
  function moveLetter(id, dir) {
    const shown = hubShown();
    const i = shown.findIndex(l => l.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= shown.length) return;
    const a = shown[i], b = shown[j];
    if (state.pins.has(a.id) !== state.pins.has(b.id)) return;
    const base = state.letters || [], byId = new Map(base.map(l => [l.id, l])), seen = new Set(), seq = [];
    for (const oid of state.order) { const l = byId.get(oid); if (l && !seen.has(oid)) { seq.push(l); seen.add(oid); } }
    for (const l of base) if (!seen.has(l.id)) seq.push(l);
    const ia = seq.findIndex(l => l.id === a.id), ib = seq.findIndex(l => l.id === b.id);
    if (ia < 0 || ib < 0) return;
    [seq[ia], seq[ib]] = [seq[ib], seq[ia]];
    state.order = seq.map(l => l.id);
    saveHubPrefs(); renderHub();
  }
  const letterLink = id => { const u = new URL(location.href); u.hash = ''; u.search = ''; u.searchParams.set('letter', id); return u.href; };
  async function copyPlain(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { }
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (_) { return false; }
  }
  function copyLetterLink(l) { const link = letterLink(l.id); copyPlain(link).then(ok => toast(ok ? 'تم نسخ لينك الجواب ✓' : 'تعذر النسخ، جربي تاني')); }
  function shareLetterWA(l) {
    const link = letterLink(l.id);
    const text = (l.title ? 'جواب من رحمة: ' + l.title + '\n' : '') + link;
    try { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
    catch (_) { copyPlain(link); toast('تم نسخ اللينك للمشاركة'); }
  }
  let deepOpened = false;
  function tryDeepLink() {
    if (deepOpened) return;
    const p = new URLSearchParams(location.search);
    let lid = p.get('letter') || '';
    if (!lid && location.hash.startsWith('#letter=')) lid = decodeURIComponent(location.hash.slice(8));
    if (!lid) return;
    deepOpened = true;
    if (!state.letters.some(l => l.id === lid)) { toast('الجواب اللي في اللينك مش موجود'); return; }
    setTimeout(() => { try { openLetterById(lid); } catch (_) { } }, 160);
  }

  function mountHub() {
    const inner = document.querySelector('#hub .hub-inner');
    if (!inner || document.getElementById('rmSection')) return;
    const sec = h('section', 'rm-section', { id: 'rmSection', 'aria-label': "Rahma's letters" });
    sec.innerHTML = `<canvas class="rm-hub-canvas" id="rmHubCanvas" aria-hidden="true"></canvas>
    <div class="rm-shell">
      <div class="rm-head">
        <div class="rm-emblem"><img class="rm-hub-rose" src="rose-emblem.jpg" alt="" width="520" height="520" loading="lazy" decoding="async"></div>
        <span class="rm-kicker">From Rahma · Letters &amp; Memories</span>
        <div class="rm-h-row"><h3 class="rm-h" lang="ar" dir="rtl">رسائل رحمة</h3><span class="rm-count-badge" id="rmCountBadge" lang="ar" dir="rtl" hidden></span></div>
        <div class="rm-head-line" aria-hidden="true"><i></i>${IC.heart}<i></i></div>
      </div>
      <div class="rm-stats" id="rmStats" aria-label="إحصائيات الرسائل"></div>
      <div class="rm-toolbar">
        <label class="rm-search">${HUB_IC.search}<input id="rmSearch" type="search" placeholder="ابحثي بين رسائل رحمة…" aria-label="بحث في الرسائل" dir="rtl" autocomplete="off"><button type="button" class="rm-search-clear" id="rmSearchClear" aria-label="مسح البحث" title="مسح البحث" hidden>${HUB_IC.x}</button></label>
        <button type="button" class="rm-bk-btn" id="rmBackupBtn" lang="ar" dir="rtl">${HUB_IC.download}نسخة احتياطية</button>
      </div>
      <div class="rm-filterbar">
        <div class="rm-filters" role="group" aria-label="تصفية الرسائل">
          <button type="button" class="rm-filter" data-filter="all" aria-pressed="true" lang="ar" dir="rtl">الكل</button>
          <button type="button" class="rm-filter" data-filter="memories" aria-pressed="false" lang="ar" dir="rtl">فيها ذكريات</button>
          <button type="button" class="rm-filter" data-filter="song" aria-pressed="false" lang="ar" dir="rtl">فيها أغنية</button>
          <button type="button" class="rm-filter" data-filter="locked" aria-pressed="false" lang="ar" dir="rtl">مقفولة</button>
        </div>
        <button type="button" class="rm-order-btn" id="rmOrderBtn" aria-pressed="false" lang="ar" dir="rtl">${HUB_IC.order}<span>ترتيب</span></button>
      </div>
      <div class="rm-grid" id="rmGrid"></div>
      <p class="rm-hint" id="rmHint" lang="ar" dir="rtl" hidden>لسه مفيش رسائل… ابدأي بأول جواب من الكارت اللي فوق.</p>
    </div>`;
    const note = inner.querySelector('.hub-note');
    inner.insertBefore(sec, note || null);
    sec.querySelector('#rmBackupBtn').addEventListener('click', openBackupModal);
    const sclear = sec.querySelector('#rmSearchClear');
    if (sclear) sclear.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      state.hubQuery = '';
      const inp = document.getElementById('rmSearch');
      if (inp) { inp.value = ''; renderHub(); try { inp.focus({ preventScroll: true }); } catch (_) { } }
    });
    document.addEventListener('click', closeShareMenus);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeShareMenus(); });
    if (!still && matchMedia('(hover: hover)').matches) {
      let pRaf = 0, px = 0, py = 0;
      const apply = () => { pRaf = 0; sec.style.setProperty('--rose-x', px.toFixed(2) + 'px'); sec.style.setProperty('--rose-y', py.toFixed(2) + 'px'); };
      sec.addEventListener('pointermove', e => {
        const r = sec.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width - .5) * 10;
        py = ((e.clientY - r.top) / r.height - .5) * 7;
        if (!pRaf) pRaf = requestAnimationFrame(apply);
      });
      sec.addEventListener('pointerleave', () => { px = 0; py = 0; if (!pRaf) pRaf = requestAnimationFrame(apply); });
    }
    sec.querySelectorAll('.rm-filter').forEach(btn => btn.addEventListener('click', () => { state.hubFilter = btn.dataset.filter || 'all'; renderHub(); }));
    sec.querySelector('#rmOrderBtn').addEventListener('click', () => {
      state.hubOrdering = !state.hubOrdering;
      renderHub();
      if (state.hubOrdering) toast('رتّبي الكروت بأسهم ▲ ▼ تحت كل جواب');
    });
    renderHub();
    loadLetters();
    requestAnimationFrame(startHubPetals);
  }

  function renderHub() {
    const grid = document.getElementById('rmGrid');
    const sec = document.getElementById('rmSection');
    if (!grid) return;
    grid.textContent = '';

    const letters = state.letters || [];
    const shown = letters.length ? hubShown() : [];
    const stats = document.getElementById('rmStats');
    if (stats) {
      const photos = letters.reduce((sum, l) => sum + (Number(l.photoCount) || 0), 0);
      const songs = letters.filter(l => l.hasSong).length;
      stats.innerHTML = `<div class="rm-stat">${HUB_IC.mail}<b></b><span>رسائل</span></div>
        <div class="rm-stat">${HUB_IC.photo}<b></b><span>ذكريات</span></div>
        <div class="rm-stat">${HUB_IC.song}<b></b><span>أغاني</span></div>`;
      const nums = stats.querySelectorAll('.rm-stat b');
      const labels = stats.querySelectorAll('.rm-stat span');
      if (nums[0]) nums[0].textContent = String(letters.length);
      if (nums[1]) nums[1].textContent = String(photos);
      if (nums[2]) nums[2].textContent = String(songs);
      if (labels[0]) labels[0].textContent = arPlural(letters.length, 'رسالة', 'رسالتين', 'رسائل');
      if (labels[1]) labels[1].textContent = arPlural(photos, 'ذكرى', 'ذكرتين', 'ذكريات');
      if (labels[2]) labels[2].textContent = arPlural(songs, 'أغنية', 'أغنيتين', 'أغاني');
    }
    if (sec) sec.classList.toggle('ordering', !!state.hubOrdering);
    const cb = document.getElementById('rmCountBadge');
    if (cb) {
      cb.hidden = !letters.length;
      cb.textContent = letters.length ? letters.length + ' ' + arPlural(letters.length, 'رسالة', 'رسالتين', 'رسائل') : '';
    }
    document.querySelectorAll('#rmSection .rm-filter').forEach(btn => {
      const on = (btn.dataset.filter || 'all') === state.hubFilter;
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('on', on);
    });
    const ob = document.getElementById('rmOrderBtn');
    if (ob) {
      ob.setAttribute('aria-pressed', String(!!state.hubOrdering));
      ob.classList.toggle('on', !!state.hubOrdering);
      const lab = ob.querySelector('span'); if (lab) lab.textContent = state.hubOrdering ? 'إنهاء الترتيب' : 'ترتيب';
    }
    const inp = document.getElementById('rmSearch');
    if (inp && !inp._bound) {
      inp._bound = true;
      inp.value = state.hubQuery;
      inp.addEventListener('input', () => { state.hubQuery = inp.value; renderHub(); });
    }
    if (inp && inp.value !== state.hubQuery) inp.value = state.hubQuery;
    const clr = document.getElementById('rmSearchClear');
    if (clr) clr.hidden = !state.hubQuery;
    const hint = document.getElementById('rmHint');
    if (hint) {
      hint.hidden = letters.length > 0 && shown.length > 0;
      if (!letters.length) hint.textContent = 'لسه مفيش رسائل… ابدأي بأول جواب من الكارت اللي فوق.';
      else if (!shown.length) hint.textContent = 'مفيش رسائل مطابقة للفلتر أو البحث.';
    }

    const filtering = state.hubFilter !== 'all' || !!state.hubQuery.trim();
    if (!filtering) {
      const newBtn = h('button', 'hub-card rm-card rm-newcard', { type: 'button', id: 'rmNewBtn', 'aria-label': 'Write a new letter' });
      newBtn.style.setProperty('--i', 0);
      newBtn.innerHTML = `<div class="rm-new-box"><span class="rm-new-plus" aria-hidden="true">＋</span><span class="rm-new-t" lang="ar" dir="rtl">اكتبي جواب جديد</span><small class="rm-new-s" lang="ar" dir="rtl">بباسورد وصور وذكريات</small></div>
        <div class="hub-meta"><span class="hub-idx">New letter</span><span class="hub-name" lang="ar" dir="rtl">جواب جديد</span><span class="hub-desc" lang="ar" dir="rtl">ابدأي من هنا</span></div>`;
      newBtn.addEventListener('click', () => { if (!state.hubOrdering) openEditor(null); });
      grid.appendChild(newBtn);
    }

    shown.forEach((l, i) => {
      const th = hubTheme(l), pinned = state.pins.has(l.id);
      const prev = shown[i - 1], next = shown[i + 1];
      const canUp = !!prev && state.pins.has(prev.id) === pinned;
      const canDown = !!next && state.pins.has(next.id) === pinned;
      const b = h('div', 'hub-card rm-card env-' + th + (pinned ? ' is-pinned' : ''));
      b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.style.setProperty('--i', i + 1);
      b.dataset.id = l.id; b.dataset.theme = th;
      b.setAttribute('aria-label', 'Open letter: ' + l.title);
      b.innerHTML = `${envCardHTML()}
        ${pinned ? `<span class="rm-pin-flag" aria-hidden="true">${HUB_IC.pin}</span>` : ''}
        <div class="hub-meta"><span class="hub-idx">From Rahma</span><span class="hub-name"></span><span class="hub-desc" lang="ar" dir="rtl"></span></div>
        <div class="rm-badges"></div>
        <div class="rm-card-tools">
          <button type="button" class="rm-tool t-pin" aria-pressed="${pinned}" aria-label="${pinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}" title="${pinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}">${HUB_IC.pin}</button>
          <button type="button" class="rm-tool t-share" aria-haspopup="true" aria-expanded="false" aria-label="مشاركة الجواب" title="مشاركة الجواب">${HUB_IC.share}</button>
          <button type="button" class="rm-tool t-move t-up" aria-label="قدّم الجواب" title="قدّم الجواب"${canUp ? '' : ' disabled'}>${HUB_IC.up}</button>
          <button type="button" class="rm-tool t-move t-down" aria-label="أخّر الجواب" title="أخّر الجواب"${canDown ? '' : ' disabled'}>${HUB_IC.down}</button>
          <div class="rm-share-menu" role="menu" hidden>
            <button type="button" class="rm-share-opt s-wa" role="menuitem">${HUB_IC.wa}<span lang="ar" dir="rtl">واتساب</span></button>
            <button type="button" class="rm-share-opt s-copy" role="menuitem">${HUB_IC.link}<span lang="ar" dir="rtl">نسخ اللينك</span></button>
          </div>
        </div>`;
      b.querySelector('.hub-name').textContent = l.title;
      b.querySelector('.hub-desc').textContent = 'من ' + (l.sender || 'Rahma');
      const badges = b.querySelector('.rm-badges');
      const n = Number(l.photoCount) || 0;
      const locked = l.unlockAt && Number(l.unlockAt) > Date.now();
      const addBadge = (ic, text, cls, title) => {
        const el = h('span', 'rm-badge' + (cls ? ' ' + cls : ''));
        el.innerHTML = ic;
        el.appendChild(document.createTextNode(text));
        if (title) el.title = title;
        badges.appendChild(el);
      };
      if (pinned) addBadge(HUB_IC.pin, 'مثبتة', 'pin');
      if (n) addBadge(HUB_IC.photo, n + ' ' + arPlural(n, 'ذكرى', 'ذكرتين', 'ذكريات'));
      if (l.hasSong) addBadge(HUB_IC.song, 'أغنية');
      if (Number(l.lastOpenedAt) > 0) addBadge(HUB_IC.clock, 'آخر فتح ' + fmtDateTime(l.lastOpenedAt), 'open', l.openCount ? 'فُتحت ' + l.openCount + ' مرة' : '');
      if (locked) addBadge(HUB_IC.lock, 'مقفولة مؤقتًا', 'warn', 'تفتح ' + fmtDateTime(l.unlockAt));
      if (!badges.children.length) addBadge(HUB_IC.spark, 'جاهزة للفتح');
      const tools = b.querySelectorAll('.rm-tool');
      tools.forEach(t => t.addEventListener('click', e => e.stopPropagation()));
      b.querySelector('.t-pin').addEventListener('click', () => togglePin(l.id));
      const shareBtn = b.querySelector('.t-share');
      const shareMenu = b.querySelector('.rm-share-menu');
      shareBtn.addEventListener('click', () => {
        const openIt = shareMenu.hidden;
        closeShareMenus();
        shareMenu.hidden = !openIt;
        shareBtn.setAttribute('aria-expanded', String(openIt));
      });
      shareMenu.addEventListener('click', e => e.stopPropagation());
      shareMenu.querySelector('.s-wa').addEventListener('click', () => { shareMenu.hidden = true; shareBtn.setAttribute('aria-expanded', 'false'); shareLetterWA(l); });
      shareMenu.querySelector('.s-copy').addEventListener('click', () => { shareMenu.hidden = true; shareBtn.setAttribute('aria-expanded', 'false'); copyLetterLink(l); });
      b.querySelector('.t-up').addEventListener('click', () => moveLetter(l.id, -1));
      b.querySelector('.t-down').addEventListener('click', () => moveLetter(l.id, 1));
      const open = () => { if (state.hubOrdering) return; openLetterById(l.id); };
      b.addEventListener('click', e => { if (e.target.closest('.rm-tool')) return; open(); });
      b.addEventListener('keydown', e => { if (e.target !== b) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      grid.appendChild(b);
    });
  }

  async function loadLetters() {
    const r = await api('/letters');
    if (r.ok && r.data && Array.isArray(r.data.letters)) {
      state.letters = r.data.letters;
      renderHub();
      tryDeepLink();
    } else {
      toast('تعذر تحميل الرسائل دلوقتي… جربي تعملي تحديث للصفحة');
    }
  }

  /* ---------- overlays ---------- */
  function buildOverlays() {
    if (document.getElementById('rmOverlay')) return;

    const ov = h('div', 'rm-ov', { id: 'rmOverlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'قراءة الرسالة' });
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

    const ed = h('div', 'rm-ed', { id: 'rmEditor', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'كتابة الجواب' });
    ed.innerHTML = `<canvas class="rm-petals" aria-hidden="true"></canvas><form class="rm-form" id="rmForm" novalidate>
      <div class="rm-ed-head">
        <div class="rm-ed-orn" aria-hidden="true"><i></i><span>${IC.heart}</span><i></i></div>
        <h3 class="rm-ed-h" id="rmEdTitle" lang="ar" dir="rtl">اكتبي جواب جديد</h3>
        <p class="rm-ed-sub" lang="ar" dir="rtl">مساحة صغيرة تكتبي فيها اللي في قلبك… وهنحفظها بأمان.</p>
        <span class="rm-draft" id="rmEDraft" role="status" aria-live="polite"></span>
      </div>
      <div class="rm-row">
        <label class="rm-f"><span lang="ar" dir="rtl">اسم الجواب</span>
          <input class="rm-i" id="rmETitle" name="title" type="text" maxlength="120" placeholder="To My Fav Person" dir="auto" autocomplete="off" spellcheck="false"></label>
        <label class="rm-f"><span lang="ar" dir="rtl">من (التوقيع)</span>
          <input class="rm-i" id="rmEFrom" name="sender" type="text" maxlength="120" placeholder="Rahma" dir="auto" autocomplete="off" spellcheck="false"></label>
      </div>
      <label class="rm-f"><span lang="ar" dir="rtl" id="rmEPwLabel">الباسورد (من اختيارك)</span>
        <input class="rm-i" id="rmEPw" name="password" type="password" maxlength="100" autocomplete="new-password" spellcheck="false" dir="ltr" aria-describedby="rmEPwHint">
        <small class="rm-ed-hint" lang="ar" dir="rtl" id="rmEPwHint">3 حروف على الأقل. اللي معاه الباسورد بس هو اللي يقدر يفتح الجواب.</small></label>
      <label class="rm-f" id="rmECodeWrap" style="display:none">
        <span lang="ar" dir="rtl">كود المسح (للتعديل)</span>
        <input class="rm-i" id="rmECode" name="deleteCode" type="password" inputmode="numeric" maxlength="20" autocomplete="off" spellcheck="false" dir="ltr" placeholder="15240212" aria-label="كود المسح" aria-describedby="rmECodeHint">
        <small class="rm-ed-hint" id="rmECodeHint" lang="ar" dir="rtl">للتعديل لازم كود المسح (15240212).</small>
      </label>
      <label class="rm-f"><span lang="ar" dir="rtl">يتفتح في (اختياري)</span>
        <input class="rm-i rm-date" id="rmEUnlock" name="unlockAt" type="datetime-local" lang="ar" dir="ltr" autocomplete="off" aria-describedby="rmEUnlockHint">
        <small class="rm-ed-hint" id="rmEUnlockHint" lang="ar" dir="rtl">سيبه فاضي لو عايزاه يفتح فورًا. لو حد حاول قبله هيشوف عدّاد.</small></label>
      <fieldset class="rm-fs">
        <legend lang="ar" dir="rtl">Memories · صور <span class="rm-fs-count" id="rmEPhotoCount" hidden></span></legend>
        <div class="rm-ephotos" id="rmEPhotos"></div>
        <label class="rm-addphoto"><input type="file" id="rmEFiles" accept="image/*,video/*" multiple><span lang="ar" dir="rtl">＋ ضيفي صور أو فيديوهات</span></label>
        <p class="rm-ed-hint" lang="ar" dir="rtl">الصور والفيديوهات تظهر تحت الجواب في Memories. اسحبيها أو استخدمي الأسهم لترتيبها.</p>
      </fieldset>
      <fieldset class="rm-fs rm-fs-song">
        <legend lang="ar" dir="rtl">أغنية الجواب · اختياري</legend>
        <div class="rm-song-pick">
          <label class="rm-addphoto rm-song-add"><input type="file" id="rmESongFile" accept="audio/*"><span lang="ar" dir="rtl">♪ اختاري أغنية</span></label>
          <button type="button" class="rm-addphoto rm-song-rec" id="rmESongRec" lang="ar" dir="rtl">● سجلي صوتك</button>
        </div>
        <div class="rm-song-prev" id="rmESongPrev" hidden>
          <div class="rm-song-head">
            <span class="rm-song-note" aria-hidden="true">♪</span>
            <div class="rm-song-info"><b id="rmESongName"></b><span id="rmESongState" lang="ar" dir="rtl"></span></div>
            <button type="button" class="rm-song-del" id="rmESongDel" aria-label="شيل الأغنية">×</button>
          </div>
          <audio id="rmESongAudio" class="rm-song-audio" controls preload="metadata" hidden></audio>
        </div>
        <small class="rm-ed-hint" lang="ar" dir="rtl">أغنية أو تسجيل صوتي قصير يشتغل مع الجواب. أقصى حجم 15 ميجا.</small>
      </fieldset>
      <fieldset class="rm-fs rm-fs-theme">
        <legend lang="ar" dir="rtl">شكل الورقة</legend>
        <p class="rm-ed-hint" lang="ar" dir="rtl">نفس شكل الورقة… وكل شكل بديكور مختلف.</p>
        <div class="rm-themes" id="rmEThemes" role="group" aria-label="شكل الورقة">
          <button type="button" class="rm-theme-opt" data-theme="rose" aria-pressed="true"><span class="rm-theme-sw sw-rose"></span><span lang="ar" dir="rtl">وردي</span></button>
          <button type="button" class="rm-theme-opt" data-theme="ivory" aria-pressed="false"><span class="rm-theme-sw sw-ivory"></span><span lang="ar" dir="rtl">كلاسيك</span></button>
          <button type="button" class="rm-theme-opt" data-theme="night" aria-pressed="false"><span class="rm-theme-sw sw-night"></span><span lang="ar" dir="rtl">ليلي</span></button>
          <button type="button" class="rm-theme-opt" data-theme="birthday" aria-pressed="false"><span class="rm-theme-sw sw-birthday"></span><span lang="ar" dir="rtl">عيد ميلاد</span></button>
          <button type="button" class="rm-theme-opt" data-theme="garden" aria-pressed="false"><span class="rm-theme-sw sw-garden"></span><span lang="ar" dir="rtl">حديقة</span></button>
          <button type="button" class="rm-theme-opt" data-theme="moon" aria-pressed="false"><span class="rm-theme-sw sw-moon"></span><span lang="ar" dir="rtl">قمر</span></button>
          <button type="button" class="rm-theme-opt" data-theme="lace" aria-pressed="false"><span class="rm-theme-sw sw-lace"></span><span lang="ar" dir="rtl">دانتيل</span></button>
          <button type="button" class="rm-theme-opt" data-theme="love" aria-pressed="false"><span class="rm-theme-sw sw-love"></span><span lang="ar" dir="rtl">حب</span></button>
        </div>
      </fieldset>
      <section class="rm-answer" aria-label="مكان كتابة الجواب">
        <label class="rm-f rm-answer-field"><span lang="ar" dir="rtl">الجواب</span>
          <textarea class="rm-i" id="rmEBody" name="body" rows="9" maxlength="20000" lang="ar" dir="rtl" placeholder="اكتبي جوابك هنا…" autocomplete="off" aria-describedby="rmECount"></textarea></label>
        <div class="rm-answer-foot">
          <small class="rm-ed-hint" lang="ar" dir="rtl">خدي وقتك… الكلام الجميل بيبان.</small>
          <small class="rm-ed-hint rm-count" id="rmECount" dir="rtl">0 كلمة · ~0 دقيقة · 0 / 20000</small>
        </div>
        <div class="rm-answer-petals" aria-hidden="true"><canvas id="rmBodyPetals"></canvas></div>
      </section>
      <p class="rm-ed-msg" id="rmEMsg" lang="ar" dir="rtl" role="alert"></p>
      <div class="rm-ed-actions">
        <button type="button" class="rm-btn ghost" id="rmECancel" lang="ar" dir="rtl">إلغاء</button>
        <button type="button" class="rm-btn ghost" id="rmEPreview" lang="ar" dir="rtl">معاينة الجواب</button>
        <button type="submit" class="rm-btn" id="rmESave" lang="ar" dir="rtl">حفظ الجواب</button>
        <small class="rm-ed-hint rm-shortcut" lang="ar" dir="rtl">Ctrl + Enter للحفظ السريع</small>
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

    const li = h('div', 'rm-light', { id: 'rmLight', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'معرض الصور' });
    li.innerHTML = `<button type="button" class="rm-light-x" id="rmLightX" aria-label="إغلاق المعرض">×</button>
      <button type="button" class="rm-light-nav prev" id="rmLightPrev" aria-label="السابق">‹</button>
      <button type="button" class="rm-light-nav next" id="rmLightNext" aria-label="التالي">›</button>
      <div class="rm-light-stage" id="rmLightStage">
        <img id="rmLightImg" alt="" draggable="false">
        <video id="rmLightVid" controls playsinline hidden></video>
      </div>
      <p class="rm-light-cap" id="rmLightCap" lang="ar" dir="rtl"></p>
      <div class="rm-light-tools"><button type="button" id="rmLightOut" aria-label="تصغير">−</button><button type="button" id="rmLightIn" aria-label="تكبير">＋</button></div>`;
    document.body.appendChild(li);
    li.hidden = true;
    bindLightbox(li);

    const pv = h('div', 'rm-prev', { id: 'rmPrev', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rmPrevT' });
    document.body.appendChild(pv);
    pv.hidden = true;
    pv.addEventListener('click', e => { if (e.target === pv) closePreview(); });

    const exp = h('div', 'rm-prev', { id: 'rmExp', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'تصدير الجواب' });
    document.body.appendChild(exp);
    exp.hidden = true;
    exp.addEventListener('click', e => { if (e.target === exp) exp.hidden = true; });

    const bk = h('div', 'rm-del rm-bk', { id: 'rmBk', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rmBkT' });
    bk.innerHTML = `<form class="rm-del-card" id="rmBkForm" novalidate>
      <div class="rm-del-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg></div>
      <h3 class="rm-del-t" id="rmBkT" lang="ar" dir="rtl">نسخة احتياطية</h3>
      <p class="rm-del-p" lang="ar" dir="rtl">اكتبي كود المسح لتحميل ملف فيه كل الرسائل والصور والأغاني.</p>
      <input class="rm-lock-in" id="rmBkIn" type="password" inputmode="numeric" maxlength="20" autocomplete="off" dir="ltr" placeholder="• • • • • • • •" aria-label="كود المسح">
      <p class="rm-lock-e" id="rmBkErr" role="alert" lang="ar" dir="rtl"></p>
      <div class="rm-ed-actions">
        <button type="button" class="rm-btn ghost" id="rmBkCancel" lang="ar" dir="rtl">إلغاء</button>
        <button type="submit" class="rm-btn" id="rmBkGo" lang="ar" dir="rtl">تحميل النسخة</button>
      </div>
    </form>`;
    document.body.appendChild(bk);
    bk.hidden = true;
    $('#rmBkForm').addEventListener('submit', submitBackup);
    $('#rmBkCancel').addEventListener('click', () => { bk.hidden = true; });
    $('#rmBkIn').addEventListener('input', () => $('#rmBkErr').classList.remove('show'));

    const toast = h('div', 'rm-toast', { id: 'rmToast', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(toast);

    $('#rmForm').addEventListener('submit', saveEditor);
    $('#rmForm').addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const prev = $('#rmPrev');
        if (prev && !prev.hidden) closePreview();
        if (!edBusy) $('#rmForm').requestSubmit();
      }
    });
    $('#rmECancel').addEventListener('click', () => { if (!edBusy) closeEditor(); });
    $('#rmEPreview').addEventListener('click', openPreview);
    $('#rmEFiles').addEventListener('change', onFilesPicked);
    $('#rmESongFile').addEventListener('change', onSongPicked);
    $('#rmESongRec').addEventListener('click', toggleRecord);
    $('#rmESongDel').addEventListener('click', removeSong);
    document.querySelectorAll('.rm-theme-opt').forEach(btn => btn.addEventListener('click', () => setEditorTheme(btn.dataset.theme || 'rose')));
    ['rmETitle', 'rmEFrom', 'rmEBody', 'rmEPw', 'rmECode', 'rmEUnlock'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        edDirty = true;
        if (id === 'rmEBody') updateCount();
        saveDraftSoon();
      });
    });
    updateCount();
    $('#rmDelForm').addEventListener('submit', submitDelete);
    $('#rmDelCancel').addEventListener('click', () => { if (!delBusy) closeDeleteModal(); });
    $('#rmDelIn').addEventListener('input', () => $('#rmDelErr').classList.remove('show'));
  }

  function activeDialog() {
    const order = ['rmLight', 'rmExp', 'rmDel', 'rmBk', 'rmPrev', 'rmEditor', 'rmOverlay'];
    for (const id of order) {
      const el = document.getElementById(id);
      if (el && !el.hidden) return el;
    }
    return null;
  }
  function trapFocus(container, e) {
    const sel = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),video[controls],audio[controls],[tabindex]:not([tabindex="-1"])';
    const items = Array.from(container.querySelectorAll(sel)).filter(el => el.getClientRects().length && !el.closest('[hidden]'));
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    const cur = document.activeElement;
    if (e.shiftKey) {
      if (cur === first || !container.contains(cur)) { e.preventDefault(); last.focus(); }
    } else if (cur === last || !container.contains(cur)) {
      e.preventDefault(); first.focus();
    }
  }
  window.addEventListener('keydown', e => {
    const lightEl = $('#rmLight'), del = $('#rmDel'), pv = $('#rmPrev'), exp = $('#rmExp'), bk = $('#rmBk'), ed = $('#rmEditor'), ov = $('#rmOverlay');
    if (e.key === 'Tab') {
      const d = activeDialog();
      if (d) trapFocus(d, e);
      return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && lightEl && !lightEl.hidden && light.items && light.items.length > 1) {
      e.preventDefault();
      lightNav(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (e.key !== 'Escape') return;
    if (lightEl && !lightEl.hidden) { closeLightbox(); e.stopPropagation(); return; }
    if (exp && !exp.hidden) { exp.hidden = true; e.stopPropagation(); return; }
    if (del && !del.hidden) { if (!delBusy) closeDeleteModal(); e.stopPropagation(); return; }
    if (bk && !bk.hidden) { bk.hidden = true; e.stopPropagation(); return; }
    if (pv && !pv.hidden) { closePreview(); e.stopPropagation(); return; }
    if (ed && !ed.hidden) { if (!edBusy) closeEditor(); e.stopPropagation(); return; }
    if (ov && !ov.hidden) { closeViewer(); e.stopPropagation(); }
  }, true);

  /* ---------- reader ---------- */
  const stage = () => $('#rmStage');
  const showOverlay = () => { const ov = $('#rmOverlay'); ov.hidden = false; startPetals(ov); };
  let lockTimer = 0;
  const clearLockTimer = () => { if (lockTimer) { clearInterval(lockTimer); lockTimer = 0; } };
  function closeViewer() {
    const ov = $('#rmOverlay');
    if (!ov) return;
    clearStageTimers();
    clearLockTimer();
    closeLightbox();
    stopSheetAudio();
    stopPetals();
    ov.hidden = true;
    stage().textContent = '';
    state.current = null;
    const dl = $('#rmDel');
    if (dl && !dl.hidden) dl.hidden = true;
    const exp = $('#rmExp'); if (exp) exp.hidden = true;
  }

  function renderLock(id, meta) {
    clearLockTimer();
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
    const startRate = until => {
      clearLockTimer();
      const tick = () => {
        const left = Number(until) - Date.now();
        if (left <= 0) {
          clearLockTimer(); btn.disabled = false; btn.textContent = 'افتحي الجواب';
          err.textContent = ''; err.classList.remove('show'); return;
        }
        btn.disabled = true; btn.textContent = 'مقفول مؤقتًا…';
        err.textContent = 'محاولات كتير… جربي تاني بعد ' + fmtCountdown(left);
        err.classList.add('show');
      };
      tick(); lockTimer = setInterval(tick, 1000);
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      const pw = inp.value.trim();
      if (!pw) { err.textContent = 'اكتبي الباسورد الأول'; err.classList.add('show'); return; }
      btn.disabled = true; btn.textContent = 'بفتح…';
      const r = await api(`/letters/${id}/open`, { method: 'POST', body: { password: pw } });
      btn.disabled = false; btn.textContent = 'افتحي الجواب';
      if (!r.ok) {
        if (r.status === 423 && r.data && r.data.error === 'locked') { renderLocked(id, meta, r.data.unlockAt); return; }
        if (r.status === 429 && r.data && r.data.retryAt) {
          startRate(r.data.retryAt);
          form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
          inp.value = '';
          return;
        }
        if (r.status === 403) {
          const left = r.data && typeof r.data.attemptsLeft === 'number' ? r.data.attemptsLeft : null;
          err.textContent = left !== null && left > 0 ? 'الباسورد مش صح… فاضلك ' + left + ' محاولة' : 'الباسورد مش صح… جربي تاني';
        } else err.textContent = 'حصلت مشكلة، جربي تاني';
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

  function renderLocked(id, meta, unlockAt) {
    clearLockTimer();
    const wrap = h('div', 'rm-lock rm-locked');
    wrap.innerHTML = `<div class="rm-lock-ic">${IC.lock}</div>
      <p class="rm-lock-k" lang="ar" dir="rtl"></p>
      <h2 class="rm-lock-t"></h2>
      <p class="rm-lock-l" lang="ar" dir="rtl">الجواب مقفول لحد ما يحين الوقت</p>
      <div class="rm-lock-cd" id="rmLockCd" dir="ltr" role="timer"></div>
      <p class="rm-lock-when" id="rmLockWhen" lang="ar" dir="rtl"></p>`;
    wrap.querySelector('.rm-lock-k').textContent = 'رسالة من ' + ((meta && meta.sender) || 'Rahma');
    wrap.querySelector('.rm-lock-t').textContent = (meta && meta.title) || '';
    const when = wrap.querySelector('#rmLockWhen');
    if (when) when.textContent = 'هيتفتح ' + fmtDateTime(unlockAt);
    const st = stage();
    st.textContent = '';
    st.appendChild(wrap);
    const cd = wrap.querySelector('#rmLockCd');
    const tick = () => {
      const left = Number(unlockAt) - Date.now();
      if (left <= 0) { clearLockTimer(); openLetterById(id); return; }
      cd.textContent = fmtCountdown(left);
    };
    tick(); lockTimer = setInterval(tick, 1000);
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

  const light = { items: [], idx: 0, scale: 1, tx: 0, ty: 0, drag: null };
  function resetLightZoom() { light.scale = 1; light.tx = 0; light.ty = 0; }
  function applyLightTransform() {
    const img = $('#rmLightImg');
    if (img) img.style.transform = `translate(${light.tx}px, ${light.ty}px) scale(${light.scale})`;
    const st = $('#rmLightStage');
    if (st) st.classList.toggle('zoomed', light.scale > 1);
  }
  function renderLight() {
    const item = light.items[light.idx];
    if (!item) return;
    const img = $('#rmLightImg'), vid = $('#rmLightVid'), cap = $('#rmLightCap');
    const isVid = item.kind === 'video';
    if (isVid) {
      img.hidden = true; img.removeAttribute('src');
      vid.hidden = false; vid.src = item.url; try { vid.load(); } catch (_) { }
    } else {
      try { vid.pause(); } catch (_) { }
      vid.hidden = true; vid.removeAttribute('src');
      img.hidden = false; img.src = item.url; img.alt = item.caption || 'Memory photo';
    }
    if (cap) cap.textContent = item.caption || '';
    const prev = $('#rmLightPrev'), next = $('#rmLightNext');
    const multi = light.items.length > 1;
    if (prev) prev.hidden = !multi;
    if (next) next.hidden = !multi;
    const tools = document.querySelector('.rm-light-tools');
    if (tools) tools.hidden = isVid;
    resetLightZoom(); applyLightTransform();
  }
  function openLight(items, idx) {
    const li = $('#rmLight');
    if (!li) return;
    light.items = (items || []).map(m => ({ url: m.url, kind: m.kind || 'image', caption: m.caption || '' }));
    light.idx = Math.max(0, Math.min(Number(idx) || 0, Math.max(0, light.items.length - 1)));
    li.hidden = false;
    renderLight();
    setTimeout(() => { try { $('#rmLightX').focus({ preventScroll: true }); } catch (_) { } }, 40);
  }
  function closeLightbox() {
    const li = $('#rmLight');
    if (!li || li.hidden) return;
    const vid = $('#rmLightVid');
    if (vid) { try { vid.pause(); } catch (_) { } vid.removeAttribute('src'); vid.hidden = true; }
    const img = $('#rmLightImg');
    if (img) { img.removeAttribute('src'); img.hidden = false; }
    li.hidden = true;
    light.items = []; light.drag = null;
    resetLightZoom();
  }
  function lightNav(dir) {
    if (light.items.length < 2) return;
    light.idx = (light.idx + dir + light.items.length) % light.items.length;
    renderLight();
  }
  function lightZoom(delta) {
    const item = light.items[light.idx];
    if (!item || item.kind === 'video') return;
    light.scale = Math.max(1, Math.min(3, Math.round((light.scale + delta) * 100) / 100));
    if (light.scale === 1) { light.tx = 0; light.ty = 0; }
    applyLightTransform();
  }
  function bindLightbox(li) {
    $('#rmLightX', li).addEventListener('click', closeLightbox);
    $('#rmLightPrev', li).addEventListener('click', () => lightNav(-1));
    $('#rmLightNext', li).addEventListener('click', () => lightNav(1));
    $('#rmLightIn', li).addEventListener('click', () => lightZoom(.5));
    $('#rmLightOut', li).addEventListener('click', () => lightZoom(-.5));
    const stageEl = $('#rmLightStage', li);
    li.addEventListener('click', e => { if (e.target === li || e.target === stageEl) closeLightbox(); });
    stageEl.addEventListener('pointerdown', e => {
      const item = light.items[light.idx];
      if (!item || item.kind === 'video') return;
      light.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: light.tx, ty: light.ty };
      try { stageEl.setPointerCapture(e.pointerId); } catch (_) { }
    });
    stageEl.addEventListener('pointermove', e => {
      const d = light.drag;
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (light.scale > 1) { light.tx = d.tx + dx; light.ty = d.ty + dy; applyLightTransform(); }
    });
    const endDrag = e => {
      const d = light.drag;
      light.drag = null;
      if (!d) return;
      if (light.scale <= 1) {
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 55) lightNav(dx < 0 ? 1 : -1);
      }
    };
    stageEl.addEventListener('pointerup', endDrag);
    stageEl.addEventListener('pointercancel', () => { light.drag = null; });
    stageEl.addEventListener('wheel', e => {
      if (light.items[light.idx] && light.items[light.idx].kind === 'video') return;
      e.preventDefault(); lightZoom(e.deltaY < 0 ? .25 : -.25);
    }, { passive: false });
    stageEl.addEventListener('dblclick', () => {
      if (light.items[light.idx] && light.items[light.idx].kind === 'video') return;
      if (light.scale > 1) resetLightZoom(); else light.scale = 2;
      applyLightTransform();
    });
  }

  function renderSheet() {
    const cur = state.current;
    if (!cur) return;
    clearStageTimers();
    stopSheetAudio();
    const L = cur.letter, M = cur.media || [];
    const theme = L.theme || 'rose';
    const sheet = h('article', 'rm-sheet theme-' + theme);
    sheet.innerHTML = sheetDeco(theme);

    const head = h('header', 'rm-s-head');
    const title = h('h2', 'rm-s-title');
    const to = h('span', 'rm-to', { text: L.title });
    const nm = h('span', 'rm-nm', { text: L.sender || 'Rahma' });
    title.append(to, ' ', nm);
    const div = h('div', 'rm-div', { 'aria-hidden': 'true', html: `<i></i>${IC.heart}<i></i>` });
    head.append(title, div);
    sheet.appendChild(head);

    let songAudioEl = null;
    if (cur.song) {
      const sc = h('div', 'rm-song-card');
      sc.innerHTML = `<div class="rm-song-head"><span class="rm-song-note" aria-hidden="true">♪</span>
        <div class="rm-song-info"><span class="rm-song-k" lang="ar" dir="rtl">أغنية الجواب</span><b class="rm-song-t"></b></div>
        <button type="button" class="rm-loop-btn" aria-pressed="false" aria-label="تكرار الأغنية" title="تكرار">↻</button></div>
        <audio class="rm-song-audio rm-sheet-audio" controls preload="metadata" playsinline aria-label="أغنية الجواب"></audio>`;
      sc.querySelector('.rm-song-t').textContent = cur.song.name || 'أغنية الجواب';
      const audio = sc.querySelector('audio');
      audio.src = cur.song.url;
      let loopPref = false;
      try { loopPref = localStorage.getItem('rm_loop') === '1'; } catch (_) { }
      audio.loop = loopPref;
      const loopBtn = sc.querySelector('.rm-loop-btn');
      loopBtn.setAttribute('aria-pressed', String(loopPref));
      loopBtn.classList.toggle('on', loopPref);
      loopBtn.addEventListener('click', () => {
        audio.loop = !audio.loop;
        loopBtn.setAttribute('aria-pressed', String(audio.loop));
        loopBtn.classList.toggle('on', audio.loop);
        try { localStorage.setItem('rm_loop', audio.loop ? '1' : '0'); } catch (_) { }
      });
      audio.addEventListener('play', () => { if (sheetAudio && sheetAudio !== audio) { try { sheetAudio.pause(); } catch (_) { } } sheetAudio = audio; sc.classList.add('playing'); });
      audio.addEventListener('pause', () => sc.classList.remove('playing'));
      audio.addEventListener('ended', () => sc.classList.remove('playing'));
      sheet.appendChild(sc);
      songAudioEl = audio;
    }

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
        if (m.kind === 'video') {
          const vid = h('video', 'rm-mem-video', { controls: '', playsinline: '', preload: 'metadata' });
          vid.src = m.url;
          fig.appendChild(vid);
        } else {
          const pb = h('button', 'rm-photo-btn', { type: 'button', 'aria-label': 'تكبير الصورة' });
          const img = h('img', '', { alt: m.caption || 'Memory photo', loading: 'lazy', decoding: 'async' });
          img.src = m.url;
          pb.appendChild(img);
          pb.addEventListener('click', () => openLight(M, idx));
          fig.appendChild(pb);
        }
        const cap = h('figcaption', '', { text: m.caption || '' });
        fig.appendChild(cap);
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
      if (L.openCount) date.textContent += ' · فُتحت ' + L.openCount + ' مرة';
    } catch (_) { }
    const edit = h('button', 'rm-btn line small', { type: 'button', text: 'تعديل الجواب', lang: 'ar', dir: 'rtl' });
    const copy = h('button', 'rm-btn line small', { type: 'button', text: 'نسخ الجواب', lang: 'ar', dir: 'rtl' });
    const expBtn = h('button', 'rm-btn line small', { type: 'button', text: 'تصدير', lang: 'ar', dir: 'rtl' });
    const del = h('button', 'rm-btn line small', { type: 'button', text: 'مسح الجواب', lang: 'ar', dir: 'rtl' });
    edit.addEventListener('click', () => openEditor({
      id: L.id, title: L.title, sender: L.sender, body: L.body,
      media: M.map(m => ({ mid: m.id, url: m.url, caption: m.caption || '', kind: m.kind || 'image', mime: m.mime || '' })),
      song: cur.song || null, theme: theme, unlockAt: L.unlockAt || 0
    }));
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(L.title + '\n\n' + L.body); copy.textContent = 'تم النسخ ✓'; setTimeout(() => { copy.textContent = 'نسخ الجواب'; }, 1400); } catch (_) { }
    });
    expBtn.addEventListener('click', openExportModal);
    del.addEventListener('click', deleteCurrent);
    foot.append(date, edit, copy, expBtn, del);
    sheet.appendChild(foot);

    const st = stage();
    st.textContent = '';
    st.appendChild(sheet);
    const pages = Math.max(1, Math.ceil((sheet.scrollHeight || 0) / 1040));
    if (pages > 1) {
      const pg = h('span', 'rm-s-page', { text: 'صفحة ١ من ' + pages });
      pg.setAttribute('dir', 'rtl'); pg.setAttribute('lang', 'ar');
      foot.insertBefore(pg, edit);
    }
    try { $('#rmOverlay').scrollTop = 0; } catch (_) { }
    if (songAudioEl) {
      const playIt = () => {
        if (state.current !== cur || $('#rmOverlay').hidden) return;
        try { const p = songAudioEl.play(); if (p && p.catch) p.catch(() => { }); } catch (_) { }
      };
      if (still) playIt(); else setTimeout(playIt, 180);
    }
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

  /* ---------- export image / PDF, backup ---------- */
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) { } }, 2000);
  }
  function openExportModal() {
    if (!state.current) return;
    const exp = $('#rmExp');
    if (!exp) return;
    exp.innerHTML = `<div class="rm-prev-card rm-exp-card">
      <div class="rm-prev-top"><span class="rm-prev-k" lang="ar" dir="rtl">تصدير الجواب</span>
        <button type="button" class="rm-prev-x" id="rmExpX" aria-label="إغلاق التصدير">×</button></div>
      <h3 class="rm-prev-title" lang="ar" dir="rtl">حمّلي الجواب</h3>
      <p class="rm-prev-sub" lang="ar" dir="rtl">اختاري تحميله صورة أنيقة أو طبعة PDF.</p>
      <div class="rm-exp-btns">
        <button type="button" class="rm-btn" id="rmExpImg" lang="ar" dir="rtl">تحميل كصورة PNG</button>
        <button type="button" class="rm-btn line" id="rmExpPdf" lang="ar" dir="rtl">طباعة / PDF</button>
      </div>
    </div>`;
    exp.hidden = false;
    $('#rmExpX').addEventListener('click', () => { exp.hidden = true; });
    $('#rmExpImg').addEventListener('click', () => { exp.hidden = true; exportImage(); });
    $('#rmExpPdf').addEventListener('click', () => openPdfPreview());
    setTimeout(() => { try { $('#rmExpImg').focus({ preventScroll: true }); } catch (_) { } }, 50);
  }
  async function exportImage() {
    if (!state.current) return;
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (_) { }
    const cur = state.current, L = cur.letter, T = THEME_STYLES[L.theme || 'rose'] || THEME_STYLES.rose;
    const W = 1080, pad = 86;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const bodyFont = '30px Amiri, "Noto Naskh Arabic", serif';
    ctx.font = bodyFont;
    const maxW = W - pad * 2;
    const wrap = text => {
      const out = [];
      for (const para of String(text || '').split(/\r?\n/)) {
        if (!para.trim()) { out.push(''); continue; }
        const words = para.split(/\s+/);
        let line = '';
        for (const w of words) {
          const test = line ? line + ' ' + w : w;
          if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
        }
        out.push(line);
      }
      return out;
    };
    const lines = wrap(L.body || '');
    const lineH = 52, bodyStart = 390;
    let bodyEnd = bodyStart + Math.max(1, lines.length) * lineH;
    const photos = [];
    const medias = (cur.media || []).filter(m => (m.kind || 'image') === 'image').slice(0, 3);
    for (const m of medias) {
      try {
        const img = await new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = m.url; });
        photos.push({ img, caption: m.caption || '' });
      } catch (_) { }
    }
    const photoH = photos.length ? 290 : 0;
    const H = Math.max(1400, bodyEnd + 170 + photoH);
    c.width = W; c.height = H;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, T.bg[0]); g.addColorStop(.58, T.bg[1]); g.addColorStop(1, T.bg[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * .2, H * .08, 20, W * .2, H * .08, W * .9);
    rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = T.border; ctx.lineWidth = 2; ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.lineWidth = 1; ctx.strokeRect(50, 50, W - 100, H - 100);
    ctx.beginPath(); ctx.arc(W / 2, 132, 36, 0, Math.PI * 2);
    ctx.fillStyle = T.deco; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = T.accent; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '32px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', W / 2, 134);
    let titleSize = 56;
    do { ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`; titleSize -= 2; } while (ctx.measureText(L.title || '').width > maxW && titleSize > 28);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T.accent; ctx.fillText(L.title || '', W / 2, 252);
    ctx.font = '40px "Pinyon Script", cursive'; ctx.fillStyle = T.accent; ctx.fillText(L.sender || 'Rahma', W / 2, 314);
    ctx.strokeStyle = T.border; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(W / 2 - 100, 348); ctx.lineTo(W / 2 + 100, 348); ctx.stroke();
    ctx.font = bodyFont; ctx.fillStyle = T.ink; ctx.direction = 'rtl'; ctx.textAlign = 'right';
    let y = bodyStart;
    for (const ln of lines) {
      if (ln) ctx.fillText(ln, W - pad, y);
      y += lineH;
    }
    if (photos.length) {
      const gap = 24, rawW = (maxW - gap * (photos.length - 1)) / photos.length;
      const pw = Math.min(280, rawW), ph = 190;
      let total = pw * photos.length + gap * (photos.length - 1);
      let x = (W - total) / 2, py = bodyEnd + 50;
      for (const p of photos) {
        ctx.save();
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, py, pw, ph, 10) : ctx.rect(x, py, pw, ph);
        ctx.clip();
        const s = Math.max(pw / p.img.width, ph / p.img.height);
        const dw = p.img.width * s, dh = p.img.height * s;
        ctx.drawImage(p.img, x + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.strokeRect(x, py, pw, ph);
        if (p.caption) { ctx.font = '22px Amiri, serif'; ctx.fillStyle = T.ink; ctx.textAlign = 'center'; ctx.fillText(p.caption.slice(0, 40), x + pw / 2, py + ph + 32); }
        x += pw + gap;
      }
    }
    ctx.font = '24px Amiri, serif'; ctx.fillStyle = T.accent; ctx.textAlign = 'center';
    let foot = 'كُتب في ' + fmtDate(L.createdAt);
    if (cur.song) foot += ' · ♪ ' + (cur.song.name || 'أغنية الجواب');
    ctx.fillText(foot, W / 2, H - 78);
    c.toBlob(blob => {
      if (!blob) { toast('مقدرتش أجهز الصورة'); return; }
      downloadBlob(blob, 'letter-' + String(L.title || 'letter').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 40) + '.png');
      toast('تم تحميل صورة الجواب ✓');
    }, 'image/png');
  }
  function pdfDeckle() {
    let s = 11;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const pts = [], N = 30, j = () => (rnd() * 0.55).toFixed(2) + '%';
    for (let i = 0; i <= N; i++) pts.push((i / N * 100).toFixed(2) + '% ' + j());
    for (let i = 1; i <= N; i++) pts.push((100 - parseFloat(j())).toFixed(2) + '% ' + (i / N * 100).toFixed(2) + '%');
    for (let i = 1; i <= N; i++) pts.push((100 - i / N * 100).toFixed(2) + '% ' + (100 - parseFloat(j())).toFixed(2) + '%');
    for (let i = 1; i < N; i++) pts.push(j() + ' ' + (100 - i / N * 100).toFixed(2) + '%');
    return 'polygon(' + pts.join(',') + ')';
  }
  function pdfSourceHtml(mode) {
    if (!state.current) return '';
    const cur = state.current, L = cur.letter;
    const stageEl = document.getElementById('rmStage');
    const srcSheet = (stageEl && stageEl.querySelector('.rm-sheet')) || document.querySelector('.rm-sheet');
    if (!srcSheet) { toast('افتحي الجواب الأول'); return ''; }
    const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const clone = srcSheet.cloneNode(true);
    const sc = clone.querySelector('.rm-song-card');
    if (sc) {
      const nm = (sc.querySelector('.rm-song-t')?.textContent || cur.song?.name || '').trim();
      if (nm) { const d = document.createElement('div'); d.className = 'rm-print-song'; d.textContent = '♪ ' + nm; sc.replaceWith(d); } else sc.remove();
    }
    clone.querySelectorAll('.rm-photo-btn').forEach(pb => { const im = pb.querySelector('img'); if (im) pb.replaceWith(im); else pb.remove(); });
    clone.querySelectorAll('video').forEach(v => {
      const d = document.createElement('div'); d.className = 'rm-print-video';
      d.textContent = '🎬 ' + ((v.closest('figure')?.querySelector('figcaption')?.textContent || '').trim() || 'فيديو من الذكريات');
      v.replaceWith(d);
    });
    clone.querySelectorAll('audio, .rm-loop-btn').forEach(el => el.remove());
    clone.querySelectorAll('img').forEach(im => {
      const s = im.getAttribute('src'); if (s) im.setAttribute('src', new URL(s, location.href).href);
      im.removeAttribute('loading'); im.removeAttribute('decoding');
    });
    const pages = Math.max(1, Math.ceil((srcSheet.scrollHeight || 0) / 1040));
    const footEl = clone.querySelector('.rm-s-foot');
    const oldPg = footEl && footEl.querySelector('.rm-s-page');
    if (oldPg) oldPg.remove();
    if (footEl && pages > 1) {
      const pg = document.createElement('span'); pg.className = 'rm-s-page'; pg.textContent = 'صفحة ١ من ' + pages;
      footEl.insertBefore(pg, footEl.querySelector('.rm-s-date') || footEl.firstChild);
    }
    clone.querySelectorAll('.rm-s-foot button').forEach(b => b.remove());
    clone.querySelectorAll('button').forEach(b => b.remove());
    const links = [...document.querySelectorAll('link[rel="stylesheet"], link[rel="preconnect"]')].map(l => {
      const c = l.cloneNode(); const hr = l.getAttribute('href');
      if (hr) c.setAttribute('href', new URL(hr, location.href).href);
      return c.outerHTML;
    }).join('');
    const css = `
      @page{size:A4;margin:0}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
      html,body{margin:0;padding:0}
      body{padding:14mm 10mm 8mm;min-height:100vh;background:radial-gradient(ellipse at 50% 0%,#6a2437 0%,#4a1626 44%,#2b0c18 100%);font-family:Amiri,"Noto Naskh Arabic",serif}
      .rm-sheet{width:190mm!important;max-width:none!important;margin:0 auto!important;padding:122px 16mm 58px!important;min-height:268mm;animation:none!important;transform:none!important;opacity:1!important;break-inside:avoid}
      .rm-paper{filter:none!important;z-index:0!important;--deckle:${pdfDeckle()}}
      .rm-paper i,.rm-paper::after,.rm-paper::before{clip-path:var(--deckle);filter:none!important}
      .rm-paper i{transform:rotate(1.8deg)!important}
      .rm-paper::before{box-shadow:inset -13px -17px 38px var(--th-shadow1),inset 7px 9px 22px var(--th-inset),inset 0 0 0 1px var(--th-border2)!important}
      .rm-frame,.rm-wm,.rm-swag,.rm-side,.rm-orn,.rm-bot,.rm-wax,.rm-deco,.rm-deco *,.rm-s-head,.rm-s-body,.rm-mem,.rm-s-foot,.rm-s-title,.rm-div,.rm-ln,.rm-photo{opacity:1!important;animation:none!important;transition:none!important}
      .rm-sheet,.rm-s-head,.rm-s-body,.rm-mem,.rm-s-foot,.rm-s-title,.rm-div,.rm-ln,.rm-photo{transform:none!important;filter:none!important}
      .rm-swag{transform:translateX(-50%)!important}
      .rm-wax{transform:translateX(-50%)!important}
      .rm-orn.tr{transform:scaleX(-1)!important}
      .rm-orn.bl{transform:scaleY(-1)!important}
      .rm-orn.br{transform:scale(-1,-1)!important}
      .rm-side svg{animation:none!important;opacity:.9!important}
      .rm-wax .rm-shine{animation:none!important;opacity:.35!important}
      .rm-deco{overflow:hidden}
      .rm-s-head,.rm-s-body,.rm-mem,.rm-s-foot,.rm-print-song{position:relative;z-index:1}
      .rm-photo img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;border-radius:2px}
      .rm-print-song{margin:14px auto 2px;text-align:center;font-family:var(--rm-ar);font-size:1rem;color:var(--th-accent);border:1px solid var(--th-border);border-radius:999px;padding:7px 18px;width:fit-content;background:var(--th-hover)}
      .rm-print-video{display:grid;place-items:center;aspect-ratio:4/3;border:1px dashed var(--th-border);border-radius:4px;font-family:var(--rm-ar);font-size:.8rem;color:var(--th-ink2);background:rgba(0,0,0,.04);padding:8px;text-align:center}
      .rm-s-foot{margin-top:22px;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 12px}
      .rm-s-date{font-family:var(--rm-ar)}
      .rm-s-page{font-family:var(--rm-ar);font-size:.68rem;padding:2px 10px;border:1px solid var(--th-border);border-radius:999px;color:var(--th-ink2)}
      .rm-sheet .rm-btn{display:none!important}
      ${mode === 'preview' ? 'body{padding:8mm 7mm!important;min-height:0!important} .rm-sheet{min-height:0!important;padding:104px 10mm 44px!important}' : ''}
    `;
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(L.title)}</title>${links}<style>${css}</style></head><body>${clone.outerHTML}</body></html>`;
  }
  function printPdfHtml(html) {
    if (!html) return;
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;left:-9999px;top:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(iframe);
    iframe.onload = async () => {
      const w = iframe.contentWindow, d = iframe.contentDocument;
      try { if (d.fonts && d.fonts.ready) await d.fonts.ready; } catch (_) { }
      try {
        await Promise.all([...d.images].map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = r; })));
      } catch (_) { }
      await new Promise(r => setTimeout(r, 300));
      try { w.focus(); w.print(); } catch (_) { }
      setTimeout(() => { try { iframe.remove(); } catch (_) { } }, 90000);
    };
    iframe.srcdoc = html;
    toast('اختاري «حفظ كـ PDF» من نافذة الطباعة');
  }
  function openPdfPreview() {
    if (!state.current) return;
    const exp = $('#rmExp');
    if (!exp) return;
    const html = pdfSourceHtml('preview');
    if (!html) return;
    exp.innerHTML = `<div class="rm-prev-card rm-exp-card rm-pdfprev">
      <div class="rm-prev-top"><span class="rm-prev-k" lang="ar" dir="rtl">معاينة PDF</span>
        <button type="button" class="rm-prev-x" id="rmPdfX" aria-label="إغلاق المعاينة">×</button></div>
      <h3 class="rm-prev-title" lang="ar" dir="rtl">شكل الورقة قبل التحميل</h3>
      <div class="rm-pdf-frame"><iframe id="rmPdfFrame" title="معاينة الورقة" tabindex="-1"></iframe></div>
      <p class="rm-prev-sub" lang="ar" dir="rtl">لو الشكل عجبك، اضغطي «حفظ PDF» واختاري «حفظ كـ PDF» من نافذة الطباعة.</p>
      <div class="rm-prev-actions">
        <button type="button" class="rm-btn ghost" id="rmPdfBack" lang="ar" dir="rtl">رجوع للتعديل</button>
        <button type="button" class="rm-btn" id="rmPdfGo" lang="ar" dir="rtl">حفظ PDF</button>
      </div>
    </div>`;
    exp.hidden = false;
    const fr = $('#rmPdfFrame');
    if (fr) fr.srcdoc = html;
    const closePv = () => { exp.hidden = true; const f = $('#rmPdfFrame'); if (f) f.srcdoc = ''; };
    $('#rmPdfX').addEventListener('click', () => { exp.hidden = true; openExportModal(); });
    $('#rmPdfBack').addEventListener('click', () => { exp.hidden = true; openExportModal(); });
    $('#rmPdfGo').addEventListener('click', () => { printPdfHtml(pdfSourceHtml('print')); });
    exp._closePv = closePv;
    setTimeout(() => { try { $('#rmPdfGo').focus({ preventScroll: true }); } catch (_) { } }, 60);
  }
  function exportPdf() {
    printPdfHtml(pdfSourceHtml('print'));
  }
  function openBackupModal() {
    const bk = $('#rmBk');
    if (!bk) return;
    $('#rmBkIn').value = '';
    const e = $('#rmBkErr'); e.textContent = ''; e.classList.remove('show');
    bk.hidden = false;
    setTimeout(() => { try { $('#rmBkIn').focus({ preventScroll: true }); } catch (_) { } }, 80);
  }
  async function submitBackup(e) {
    e.preventDefault();
    const code = $('#rmBkIn').value.trim(), err = $('#rmBkErr');
    if (!code) { err.textContent = 'اكتبي كود المسح'; err.classList.add('show'); return; }
    const btn = $('#rmBkGo');
    btn.disabled = true; btn.textContent = 'جاري التجهيز…';
    const r = await api('/backup', { method: 'POST', headers: { 'x-delete-code': code }, body: {} });
    btn.disabled = false; btn.textContent = 'تحميل النسخة';
    if (!r.ok) {
      err.textContent = r.status === 403 ? 'كود المسح مش صح' : 'حصلت مشكلة، جربي تاني';
      err.classList.add('show');
      return;
    }
    const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'rahma-letters-backup-' + new Date().toISOString().slice(0, 10) + '.json');
    $('#rmBk').hidden = true;
    toast('تم تحميل النسخة الاحتياطية ✓');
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
      if (r.status === 423 && r.data && r.data.error === 'locked') {
        renderLocked(id, state.letters.find(l => l.id === id), r.data.unlockAt); return;
      }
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
  let edSong = null;
  let edSongRemoved = false;
  let edTheme = 'rose';
  let edDraftTimer = 0;
  let dragPhotoIdx = -1;
  let recorder = null, recStream = null, recStarting = false;
  const DRAFT_PREFIX = 'rm_draft_';

  function draftKey() { return DRAFT_PREFIX + (editing ? editing.id : 'new'); }
  function readDraft() {
    try { const raw = localStorage.getItem(draftKey()); return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  }
  function clearDraft() { try { localStorage.removeItem(draftKey()); } catch (_) { } }
  function draftStatus(text) {
    const el = document.getElementById('rmEDraft');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('show', !!text);
  }
  function saveDraftSoon() { clearTimeout(edDraftTimer); edDraftTimer = setTimeout(saveDraftNow, 550); }
  function saveDraftNow() {
    if (!edDirty || edBusy) return;
    try {
      localStorage.setItem(draftKey(), JSON.stringify({
        title: $('#rmETitle').value, sender: $('#rmEFrom').value,
        body: $('#rmEBody').value, theme: edTheme,
        unlock: $('#rmEUnlock') ? $('#rmEUnlock').value : '', at: Date.now()
      }));
      draftStatus('اتحفظت المسودة تلقائيًا ✓');
    } catch (_) { }
  }
  function setEditorTheme(theme, silent) {
    edTheme = THEME_STYLES[theme] ? theme : 'rose';
    document.querySelectorAll('.rm-theme-opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === edTheme)));
    if (!silent) { edDirty = true; saveDraftSoon(); }
  }
  function isVideoItem(p) {
    if (p.kind === 'old') return p.mediaKind === 'video';
    return !!(p.file && p.file.type && p.file.type.startsWith('video/'));
  }

  function openEditor(init) {
    stopSheetAudio();
    stopRecording();
    closePreview();
    editing = init ? { id: init.id } : null;
    edPhotos = init ? (init.media || []).map(m => ({ kind: 'old', mid: m.mid, url: m.url, caption: m.caption || '', mediaKind: m.kind || 'image', mime: m.mime || '' })) : [];
    edRemoved = [];
    edDirty = false;
    clearTimeout(edDraftTimer);
    edSong = init && init.song ? { kind: 'old', id: init.song.id, url: init.song.url, name: init.song.name || 'أغنية الجواب', mime: init.song.mime || '' } : null;
    edSongRemoved = false;
    const codeWrap = document.getElementById('rmECodeWrap');
    if (codeWrap) codeWrap.style.display = editing ? '' : 'none';
    const codeIn = document.getElementById('rmECode');
    if (codeIn) codeIn.value = '';
    $('#rmEdTitle').textContent = editing ? 'تعديل الجواب' : 'اكتبي جواب جديد';
    const draft = readDraft();
    const hasDraft = !!(draft && (draft.title || draft.body || draft.sender));
    $('#rmETitle').value = hasDraft ? (draft.title || '') : (init ? (init.title || '') : '');
    $('#rmEFrom').value = hasDraft ? (draft.sender || '') : (init ? (init.sender || '') : '');
    $('#rmEBody').value = hasDraft ? (draft.body || '') : (init ? (init.body || '') : '');
    setEditorTheme(hasDraft ? (draft.theme || 'rose') : ((init && init.theme) || 'rose'), true);
    $('#rmEUnlock').value = hasDraft ? (draft.unlock || '') : toLocalInput(init && init.unlockAt);
    draftStatus(hasDraft ? 'اترجع مسودة محفوظة ✓' : '');
    $('#rmEPw').value = '';
    $('#rmEPwLabel').textContent = editing ? 'باسورد جديد (اختياري)' : 'الباسورد (من اختيارك)';
    $('#rmEPwHint').textContent = editing ? 'سيبه فاضي لو عايزة تسيبي الباسورد زي ما هو.' : '3 حروف على الأقل. اللي معاه الباسورد بس هو اللي يقدر يفتح الجواب.';
    $('#rmEMsg').textContent = '';
    $('#rmEFiles').value = '';
    $('#rmESongFile').value = '';
    renderEditorSong();
    renderEditorPhotos();
    updateCount();
    const ed = $('#rmEditor');
    stopPetals();
    ed.hidden = false;
    ed.scrollTop = 0;
    startPetals(ed);
    requestAnimationFrame(drawBodyPetals);
    setTimeout(() => { try { $('#rmETitle').focus({ preventScroll: true }); } catch (_) { } }, still ? 30 : 160);
  }

  function closeEditor() {
    if (edDirty) {
      if (!confirm('يوجد تغييرات غير محفوظة. إلغاء؟')) return;
    }
    stopRecording();
    closePreview();
    clearTimeout(edDraftTimer);
    const sa = $('#rmESongAudio');
    if (sa) { try { sa.pause(); } catch (_) { } }
    $('#rmEditor').hidden = true;
    edPhotos.forEach(p => { if (p.kind === 'new' && p.url) { try { URL.revokeObjectURL(p.url); } catch (_) { } } });
    if (edSong && edSong.kind === 'new' && edSong.url) { try { URL.revokeObjectURL(edSong.url); } catch (_) { } }
    edPhotos = []; edRemoved = []; editing = null; edBusy = false; edDirty = false;
    edSong = null; edSongRemoved = false; edTheme = 'rose';
    stopPetals();
    const ov = document.getElementById('rmOverlay');
    if (ov && !ov.hidden) startPetals(ov);
  }

  function renderEditorPhotos() {
    const box = $('#rmEPhotos');
    if (!box) return;
    box.textContent = '';
    const cnt = $('#rmEPhotoCount');
    if (cnt) {
      cnt.hidden = !edPhotos.length;
      cnt.textContent = edPhotos.length ? '· ' + edPhotos.length + ' ' + arPlural(edPhotos.length, 'صورة', 'صورتين', 'صور') : '';
    }
    edPhotos.forEach((p, idx) => {
      const card = h('div', 'rm-ep');
      card.draggable = true;
      card.dataset.idx = String(idx);
      const isVid = isVideoItem(p);
      let mediaEl;
      if (isVid) {
        mediaEl = h('video', 'rm-ep-video', { controls: '', playsinline: '', preload: 'metadata' });
        mediaEl.muted = true;
        mediaEl.src = p.url;
      } else {
        mediaEl = h('img', '', { alt: p.caption || 'Memory photo' });
        mediaEl.src = p.url;
      }
      const x = h('button', 'rm-ep-x', { type: 'button', 'aria-label': isVid ? 'شيل الفيديو' : 'شيل الصورة', text: '×' });
      x.addEventListener('click', (e) => {
        e.preventDefault();
        if (p.kind === 'old') edRemoved.push(p.mid);
        else if (p.url) { try { URL.revokeObjectURL(p.url); } catch (_) { } }
        edPhotos.splice(idx, 1);
        edDirty = true;
        renderEditorPhotos();
      });
      const move = h('div', 'rm-ep-moves');
      const prev = h('button', 'rm-ep-mv', { type: 'button', 'aria-label': 'قدّمي الصورة', title: 'قدّمي', text: '→' });
      prev.disabled = idx === 0;
      prev.addEventListener('click', (e) => { e.preventDefault(); movePhoto(idx, idx - 1, 1); });
      const next = h('button', 'rm-ep-mv', { type: 'button', 'aria-label': 'أخّري الصورة', title: 'أخّري', text: '←' });
      next.disabled = idx === edPhotos.length - 1;
      next.addEventListener('click', (e) => { e.preventDefault(); movePhoto(idx, idx + 1, -1); });
      move.append(prev, next);
      const cap = h('input', '', { type: 'text', name: 'caption', maxlength: '160', placeholder: 'اكتبي تعليق…', dir: 'rtl', 'aria-label': 'تعليق الصورة', autocomplete: 'off' });
      cap.value = p.caption || '';
      cap.addEventListener('input', () => { p.caption = cap.value; edDirty = true; });
      card.addEventListener('dragstart', e => {
        dragPhotoIdx = idx;
        card.classList.add('dragging');
        try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(idx)); } catch (_) { }
      });
      card.addEventListener('dragend', () => { dragPhotoIdx = -1; card.classList.remove('dragging'); });
      card.addEventListener('dragover', e => { e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (_) { } });
      card.addEventListener('drop', e => {
        e.preventDefault();
        let from = dragPhotoIdx;
        if (from < 0) { try { from = Number(e.dataTransfer.getData('text/plain')); } catch (_) { from = -1; } }
        if (Number.isInteger(from) && from >= 0 && from < edPhotos.length && from !== idx) movePhoto(from, idx, 0);
      });
      card.append(mediaEl, x, move, cap);
      box.appendChild(card);
    });
  }

  function movePhoto(from, to, focusDir) {
    if (to < 0 || to >= edPhotos.length || from === to) return;
    const [moved] = edPhotos.splice(from, 1);
    edPhotos.splice(to, 0, moved);
    edDirty = true;
    renderEditorPhotos();
    const box = $('#rmEPhotos');
    if (box && focusDir) {
      const card = box.querySelector(`.rm-ep[data-idx="${to}"]`);
      const btn = card && card.querySelector(focusDir > 0 ? '.rm-ep-mv:first-child' : '.rm-ep-mv:last-child');
      if (btn && !btn.disabled) { try { btn.focus({ preventScroll: true }); } catch (_) { } }
    }
  }

  function onFilesPicked(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    for (const f of files) {
      const isImg = f.type && f.type.startsWith('image/');
      const isVid = f.type && f.type.startsWith('video/');
      if (!isImg && !isVid) continue;
      if (edPhotos.length >= 24) { edMsg('أقصى عدد صور/فيديوهات هو 24'); break; }
      if (isVid && f.size > 40 * 1024 * 1024) { edMsg('الفيديو أكبر من 40 ميجا'); break; }
      edPhotos.push({ kind: 'new', file: f, url: URL.createObjectURL(f), caption: '', blob: null });
      edDirty = true;
    }
    renderEditorPhotos();
  }

  /* ---------- song / audio attachment ---------- */
  function renderEditorSong() {
    const wrap = $('#rmESongPrev');
    if (!wrap) return;
    const audio = $('#rmESongAudio'), name = $('#rmESongName'), state = $('#rmESongState');
    if (!edSong) {
      wrap.hidden = true;
      if (audio) { try { audio.pause(); } catch (_) { } audio.removeAttribute('src'); try { audio.load(); } catch (_) { } audio.hidden = true; }
      return;
    }
    wrap.hidden = false;
    if (name) name.textContent = edSong.name || 'أغنية الجواب';
    if (state) state.textContent = edSong.kind === 'old' ? 'أغنية محفوظة' : 'جاهزة للحفظ';
    if (audio) { audio.hidden = false; audio.src = edSong.url; try { audio.load(); } catch (_) { } }
  }
  function onSongPicked(e) {
    const f = (e.target.files || [])[0];
    e.target.value = '';
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    const typeMap = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', aac: 'audio/aac', flac: 'audio/flac', webm: 'audio/webm' };
    if (!f.type.startsWith('audio/') && !typeMap[ext]) { edMsg('اختاري ملف أغنية أو تسجيل صوتي'); return; }
    if (f.size > 15 * 1024 * 1024) { edMsg('الأغنية أكبر من 15 ميجا'); return; }
    edMsg('');
    setEditorSong({
      kind: 'new', blob: f, url: URL.createObjectURL(f),
      name: f.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'أغنية الجواب',
      mime: f.type || typeMap[ext] || 'audio/mpeg', size: f.size
    });
  }
  function setEditorSong(s) {
    const a = $('#rmESongAudio');
    if (a) { try { a.pause(); } catch (_) { } }
    if (edSong && edSong.kind === 'new' && edSong.url) { try { URL.revokeObjectURL(edSong.url); } catch (_) { } }
    edSong = s;
    edDirty = true;
    renderEditorSong();
    saveDraftSoon();
  }
  function removeSong() {
    if (!edSong) return;
    const a = $('#rmESongAudio');
    if (a) { try { a.pause(); } catch (_) { } }
    if (edSong.kind === 'old') edSongRemoved = true;
    else if (edSong.url) { try { URL.revokeObjectURL(edSong.url); } catch (_) { } }
    edSong = null;
    edDirty = true;
    renderEditorSong();
    edMsg('');
  }
  function recStopTracks() {
    if (recStream) { try { recStream.getTracks().forEach(t => t.stop()); } catch (_) { } recStream = null; }
  }
  function stopRecording() {
    const rec = recorder;
    recorder = null;
    if (rec) {
      try { rec.onstop = null; } catch (_) { }
      if (rec.state !== 'inactive') { try { rec.stop(); } catch (_) { } }
    }
    recStopTracks();
    recStarting = false;
    const b = $('#rmESongRec');
    if (b) { b.disabled = false; b.textContent = '● سجلي صوتك'; b.classList.remove('recording'); }
  }
  async function toggleRecord() {
    const btn = $('#rmESongRec');
    if (recorder && recorder.state !== 'inactive') {
      if (btn) { btn.disabled = true; btn.textContent = 'جاري التجهيز…'; }
      try { recorder.stop(); } catch (_) {
        recorder = null; recStopTracks();
        if (btn) { btn.disabled = false; btn.textContent = '● سجلي صوتك'; btn.classList.remove('recording'); }
      }
      return;
    }
    if (recStarting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      edMsg('التسجيل الصوتي مش مدعوم في المتصفح دا'); return;
    }
    recStarting = true;
    try {
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      let mime = '';
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus';
      else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm';
      const rec = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream);
      recorder = rec;
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = () => {
        recStopTracks();
        if (recorder === rec) recorder = null;
        recStarting = false;
        const type = rec.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunks, { type });
        if (btn) { btn.disabled = false; btn.textContent = '● سجلي صوتك'; btn.classList.remove('recording'); }
        if (blob.size < 100) { edMsg('التسجيل قصير جدًا، جربي تاني'); return; }
        if (blob.size > 15 * 1024 * 1024) { edMsg('التسجيل أكبر من 15 ميجا'); return; }
        const stamp = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        setEditorSong({ kind: 'new', blob, url: URL.createObjectURL(blob), name: 'تسجيل صوتي · ' + stamp, mime: type.split(';')[0], size: blob.size });
        edMsg('');
      };
      rec.start();
      if (btn) { btn.disabled = false; btn.textContent = '■ إيقاف التسجيل'; btn.classList.add('recording'); }
      edMsg('');
    } catch (err) {
      recStopTracks(); recorder = null; recStarting = false;
      if (btn) { btn.disabled = false; btn.textContent = '● سجلي صوتك'; btn.classList.remove('recording'); }
      edMsg('مش قادر أفتح الميكروفون. اتأكدي من الإذن وجربي تاني');
    } finally { recStarting = false; }
  }

  /* ---------- preview ---------- */
  function closePreview() {
    const pv = $('#rmPrev');
    if (pv) pv.hidden = true;
  }
  function openPreview() {
    if (edBusy) return;
    const pv = $('#rmPrev');
    if (!pv) return;
    const title = $('#rmETitle').value.trim() || 'بدون عنوان';
    const sender = $('#rmEFrom').value.trim() || 'Rahma';
    const body = $('#rmEBody').value.trim();
    const unlockVal = ($('#rmEUnlock') && $('#rmEUnlock').value || '').trim();
    const unlockTs = unlockVal ? new Date(unlockVal).getTime() : 0;
    pv.innerHTML = `<div class="rm-prev-card theme-${edTheme}">
      <div class="rm-prev-top"><span class="rm-prev-k" lang="ar" dir="rtl">معاينة قبل الحفظ</span>
        <button type="button" class="rm-prev-x" id="rmPrevX" aria-label="إغلاق المعاينة">×</button></div>
      <h3 class="rm-prev-title" id="rmPrevT"></h3>
      <p class="rm-prev-sub" lang="ar" dir="rtl"></p>
      <p class="rm-prev-unlock" lang="ar" dir="rtl" hidden></p>
      <div class="rm-prev-song" lang="ar" dir="rtl" hidden></div>
      <div class="rm-prev-body" lang="ar" dir="rtl"></div>
      <div class="rm-prev-photos"></div>
      <div class="rm-prev-actions">
        <button type="button" class="rm-btn ghost" id="rmPrevBack" lang="ar" dir="rtl">رجوع للتعديل</button>
        <button type="button" class="rm-btn" id="rmPrevSave" lang="ar" dir="rtl">حفظ الجواب</button>
      </div>
    </div>`;
    $('#rmPrevT').textContent = title;
    $('.rm-prev-sub', pv).textContent = 'من ' + sender;
    if (unlockTs && unlockTs > Date.now()) {
      const u = $('.rm-prev-unlock', pv);
      u.hidden = false;
      u.textContent = 'هيتفتح ' + fmtDateTime(unlockTs);
    }
    const bodyEl = $('.rm-prev-body', pv);
    bodyEl.textContent = body || 'لسه مفيش كلام مكتوب…';
    if (!body) bodyEl.classList.add('empty');
    if (edSong) {
      const s = $('.rm-prev-song', pv);
      s.hidden = false;
      s.textContent = '♪ ' + (edSong.name || 'أغنية الجواب');
    }
    const ph = $('.rm-prev-photos', pv);
    edPhotos.forEach(p => {
      const fig = h('figure', 'rm-prev-ph');
      let mediaEl;
      if (isVideoItem(p)) {
        mediaEl = h('video', '', { muted: '', playsinline: '', preload: 'metadata' });
        mediaEl.src = p.url;
      } else {
        mediaEl = h('img', '', { alt: p.caption || 'Memory photo' });
        mediaEl.src = p.url;
      }
      fig.appendChild(mediaEl);
      if (p.caption) fig.appendChild(h('figcaption', '', { text: p.caption }));
      ph.appendChild(fig);
    });
    if (!edPhotos.length) ph.hidden = true;
    pv.hidden = false;
    $('#rmPrevX').addEventListener('click', closePreview);
    $('#rmPrevBack').addEventListener('click', closePreview);
    $('#rmPrevSave').addEventListener('click', () => { closePreview(); const f = $('#rmForm'); if (f) f.requestSubmit(); });
    setTimeout(() => { try { $('#rmPrevBack').focus({ preventScroll: true }); } catch (_) { } }, 60);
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
    const theme = edTheme;
    const rawUnlock = ($('#rmEUnlock') && $('#rmEUnlock').value || '').trim();
    const unlockAt = rawUnlock ? new Date(rawUnlock).getTime() : 0;
    let deleteCode = '';
    if (editing) {
      deleteCode = (document.getElementById('rmECode')?.value || '').trim();
      if (!deleteCode) { edMsg('اكتبي كود المسح (15240212) للتعديل'); return; }
    }
    edMsg('');
    if (!title) { edMsg('اكتبي اسم للجواب'); return; }
    if (!body) { edMsg('اكتبي الجواب الأول'); return; }
    if (rawUnlock && (!Number.isFinite(unlockAt) || unlockAt <= Date.now())) { edMsg('تاريخ الفتح لازم يكون في المستقبل'); return; }
    if (!editing && pw.length < 3) { edMsg('الباسورد لازم 3 حروف على الأقل'); return; }
    if (editing && pw && pw.length < 3) { edMsg('الباسورد الجديد لازم 3 حروف على الأقل'); return; }

    setEdBusy(true);
    let id = editing ? editing.id : '';
    try {
      let token = id ? getTok(id) : '';
      if (!editing) {
        const r = await api('/letters', { method: 'POST', body: { title, sender, body, password: pw, theme, unlockAt } });
        if (!r.ok) throw new Error(r.data && r.data.error === 'full' ? 'الحد الأقصى للرسائل اتعدى' : 'مش قادر أحفظ الجواب');
        id = r.data.id; token = r.data.token;
        setTok(id, token);
      } else {
        const patch = { title, sender, body, theme, unlockAt };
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
      const wasEditing = !!editing;
      for (const p of edPhotos) {
        if (p.kind !== 'old') continue;
        const cr = await api(`/letters/${id}/media/${p.mid}`, { method: 'PATCH', token, body: { caption: (p.caption || '').trim() } });
        if (cr.status === 403) throw new Error('الجلسة انتهت، اقفلي الجواب وافتحيه تاني');
      }
      for (const p of edPhotos) {
        if (p.kind !== 'new') continue;
        const isVid = !!(p.file && p.file.type && p.file.type.startsWith('video/'));
        if (!isVid && !p.blob) p.blob = await resizeImage(p.file);
        const rawBlob = isVid ? p.file : p.blob;
        const type = (rawBlob && rawBlob.type) || p.file.type || 'image/jpeg';
        const up = await api(`/letters/${id}/media`, {
          method: 'POST', token, raw: rawBlob,
          headers: { 'content-type': type, 'x-caption': encodeURIComponent((p.caption || '').trim()) }
        });
        if (!up.ok) throw new Error(up.status === 413 ? (isVid ? 'فيه فيديو كبير أوي (أقصى حجم 40 ميجا)' : 'فيه صورة كبيرة أوي (أقصى حجم 8 ميجا)') : (isVid ? 'مش قادر أرفع الفيديو' : 'مش قادر أرفع صورة'));
        if (up.data && up.data.id) p.mid = up.data.id;
      }
      const ordered = edPhotos.map(p => p.mid).filter(Boolean);
      if (ordered.length) {
        const or = await api(`/letters/${id}/order`, { method: 'PUT', token, body: { ids: ordered } });
        if (or.status === 403) throw new Error('الجلسة انتهت، اقفلي الجواب وافتحيه تاني');
      }
      if (edSong && edSong.kind === 'new') {
        const type = (edSong.blob && edSong.blob.type) || edSong.mime || 'audio/mpeg';
        const up = await api(`/letters/${id}/song`, {
          method: 'POST', token, raw: edSong.blob,
          headers: { 'content-type': type, 'x-name': encodeURIComponent(edSong.name || 'أغنية الجواب') }
        });
        if (!up.ok) throw new Error(up.status === 413 ? 'الأغنية أكبر من 15 ميجا' : 'مش قادر أرفع الأغنية');
      } else if (wasEditing && edSongRemoved) {
        const ds = await api(`/letters/${id}/song`, { method: 'DELETE', token });
        if (!ds.ok && ds.status !== 404) throw new Error('مش قادر أمسح الأغنية');
      }
      clearDraft();
      edDirty = false;
      closeEditor();
      await loadLetters();
      await openLetterById(id);
      toast(wasEditing ? 'تم حفظ التعديلات ✓' : 'تم حفظ الجواب ✓');
    } catch (err) {
      edMsg((err && err.message) || 'حصلت مشكلة، جربي تاني');
    } finally {
      setEdBusy(false);
    }
  }

  function updateCount() {
    const t = document.getElementById('rmEBody');
    const c = document.getElementById('rmECount');
    if (!t || !c) return;
    const text = t.value.trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const mins = words ? Math.max(1, Math.round(words / 180)) : 0;
    c.innerHTML = words + ' كلمة · ~' + mins + ' دقيقة · <span dir="ltr">' + t.value.length + ' / 20000</span>';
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
  const PETAL_DEFS = [
    ['#f7bfd2', '#dd7f9d'], ['#fde3ec', '#efb0c5'], ['#f2a2bd', '#c96083'],
    ['#fbd0de', '#e391ac'], ['#ee8fad', '#b94e73']
  ];
  let petalSprites = null;
  function buildPetals() {
    if (petalSprites) return petalSprites;
    petalSprites = PETAL_DEFS.map(([light, deep]) => {
      const size = 64, c = document.createElement('canvas');
      c.width = size * 2; c.height = size * 2;
      const x = c.getContext('2d');
      x.scale(2, 2); x.translate(32, 32);
      const r = 22;
      const g = x.createRadialGradient(-r * .32, -r * .42, r * .06, 0, 0, r * 1.18);
      g.addColorStop(0, '#fff5f9');
      g.addColorStop(.32, light);
      g.addColorStop(1, deep);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(0, r);
      x.bezierCurveTo(r * .92, r * .38, r * .95, -r * .5, r * .38, -r * .8);
      x.bezierCurveTo(r * .16, -r * .95, r * .06, -r * .72, 0, -r * .5);
      x.bezierCurveTo(-r * .06, -r * .72, -r * .16, -r * .95, -r * .38, -r * .8);
      x.bezierCurveTo(-r * .95, -r * .5, -r * .92, r * .38, 0, r);
      x.closePath(); x.fill();
      x.lineWidth = .9; x.strokeStyle = 'rgba(255,246,250,.6)'; x.stroke();
      x.lineWidth = .75; x.strokeStyle = 'rgba(255,240,246,.38)';
      x.beginPath(); x.moveTo(0, -r * .32); x.quadraticCurveTo(r * .06, r * .2, 0, r * .82); x.stroke();
      x.beginPath(); x.moveTo(0, -r * .06); x.quadraticCurveTo(r * .26, r * .14, r * .34, r * .52); x.stroke();
      x.beginPath(); x.moveTo(0, -r * .06); x.quadraticCurveTo(-r * .26, r * .14, -r * .34, r * .52); x.stroke();
      const hg = x.createRadialGradient(-r * .34, -r * .44, 0, -r * .34, -r * .44, r * .48);
      hg.addColorStop(0, 'rgba(255,255,255,.55)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = hg; x.beginPath(); x.ellipse(-r * .28, -r * .36, r * .3, r * .4, -.55, 0, Math.PI * 2); x.fill();
      return c;
    });
    return petalSprites;
  }
  function initPetals(w, hh) {
    buildPetals();
    petals = [];
    const n = still ? 30 : 92;
    for (let i = 0; i < n; i++) petals.push({
      x: Math.random() * w, y: Math.random() * hh,
      r: 5.5 + Math.random() * 7.5,
      vy: 0.75 + Math.random() * 1.35,
      vx: -0.22 + Math.random() * 0.44,
      rot: Math.random() * Math.PI * 2,
      vr: -0.02 + Math.random() * 0.04,
      sway: 0.45 + Math.random() * 0.8,
      ph: Math.random() * Math.PI * 2,
      a: 0.42 + Math.random() * 0.34,
      sprite: petalSprites[Math.floor(Math.random() * petalSprites.length)]
    });
  }
  function drawPetal(ctx, p) {
    const s = p.r * 2.9;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.a;
    ctx.drawImage(p.sprite, -s / 2, -s / 2, s, s);
    ctx.restore();
  }
  function drawBodyPetals() {
    const c = document.getElementById('rmBodyPetals');
    if (!c) return;
    const w = c.clientWidth, hh = c.clientHeight;
    if (!w || !hh) return;
    const sprites = buildPetals();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.floor(w * dpr));
    c.height = Math.max(1, Math.floor(hh * dpr));
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n;
      const edge = 1 - Math.abs(t - .5) * 1.2;
      const x = t * w + (Math.random() - .5) * 34;
      const y = hh * .58 + (Math.random() - .5) * hh * .46;
      const r = 6 + Math.random() * 7 * (.7 + edge * .35);
      const rot = Math.random() * Math.PI * 2;
      const alpha = .32 + Math.random() * .34;
      const sp = sprites[Math.floor(Math.random() * sprites.length)];
      const s = r * 2.9;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha * (.6 + edge * .4);
      ctx.drawImage(sp, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
  }
  let hubRaf = 0, hubPetals = [], hubSize = null;
  function startHubPetals() {
    const c = document.getElementById('rmHubCanvas');
    if (!c) return;
    buildPetals();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const measure = () => {
      const w = c.clientWidth, hh = c.clientHeight;
      if (!w || !hh) return null;
      c.width = Math.floor(w * dpr); c.height = Math.floor(hh * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, hh, ctx };
    };
    hubSize = measure();
    if (!hubSize) return;
    hubPetals = [];
    const n = still ? 10 : 20;
    for (let i = 0; i < n; i++) hubPetals.push({
      x: Math.random() * hubSize.w, y: Math.random() * hubSize.hh,
      r: 3.5 + Math.random() * 5.5,
      vy: 0.16 + Math.random() * 0.34,
      vx: -0.12 + Math.random() * 0.24,
      rot: Math.random() * Math.PI * 2,
      vr: -0.008 + Math.random() * 0.018,
      sway: 0.35 + Math.random() * 0.55,
      ph: Math.random() * Math.PI * 2,
      a: 0.22 + Math.random() * 0.34,
      sprite: petalSprites[Math.floor(Math.random() * petalSprites.length)]
    });
    cancelAnimationFrame(hubRaf);
    const draw = t => {
      const w = c.clientWidth, hh = c.clientHeight;
      if (w !== hubSize.w || hh !== hubSize.hh) { hubSize = measure(); if (!hubSize) return; }
      const { ctx } = hubSize;
      ctx.clearRect(0, 0, hubSize.w, hubSize.hh);
      for (const p of hubPetals) {
        if (!still) {
          p.y += p.vy;
          p.x += p.vx + Math.sin((t || 0) / 2600 + p.ph) * p.sway * 0.22;
          p.rot += p.vr;
          if (p.y > hubSize.hh + 14) { p.y = -14; p.x = Math.random() * hubSize.w; }
          if (p.x < -14) p.x = hubSize.w + 14; else if (p.x > hubSize.w + 14) p.x = -14;
        }
        drawPetal(ctx, p);
      }
      if (!still) hubRaf = requestAnimationFrame(draw);
    };
    draw(0);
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
    activePetal._resize = () => { sizePetal(pc); drawBodyPetals(); };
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
