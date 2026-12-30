/* REMO Letters Studio — "From Remo/Rahma": write, password-protect, Memories photos, read. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const API = '/api';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { letters: [], current: null };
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
    garden: { bg: ['#f8fcf5', '#e9f2e4', '#d7e6d2'], ink: '#213220', accent: '#4e6b4a', border: 'rgba(96,130,90,.38)', deco: '#e6a9bb' },
    moon: { bg: ['#f6f8ff', '#eaefff', '#dce4f9'], ink: '#20253a', accent: '#4a5a8c', border: 'rgba(100,120,170,.38)', deco: '#b9c6ee' },
    lace: { bg: ['#ffffff', '#fbf7f7', '#f2e9ea'], ink: '#2e2428', accent: '#8b5a68', border: 'rgba(150,110,120,.34)', deco: '#e5c7cf' }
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
  const HUB_IC = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-9 9"/></svg>',
    song: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    lock: IC.lock,
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };
  const arPlural = (n, one, two, few) => (n === 1 ? one : (n === 2 ? two : few));

  function mountHub() {
    const inner = document.querySelector('#hub .hub-inner');
    if (!inner || document.getElementById('rmSection')) return;
    const sec = h('section', 'rm-section', { id: 'rmSection', 'aria-label': "Rahma's letters" });
    sec.innerHTML = `<canvas class="rm-hub-canvas" id="rmHubCanvas" aria-hidden="true"></canvas>
    <div class="rm-shell">
      <div class="rm-head">
        <div class="rm-emblem"><div class="rm-hub-rose">${ROSE_SVG}</div></div>
        <span class="rm-kicker">From Rahma · Letters &amp; Memories</span>
        <h3 class="rm-h" lang="ar" dir="rtl">رسائل رحمة</h3>
        <div class="rm-head-line" aria-hidden="true"><i></i>${IC.heart}<i></i></div>
        <p class="rm-sub" lang="ar" dir="rtl">مساحة خاصة… اكتبي جوابك بباسورد، وزيّنيه بصور وذكريات وأغنية.</p>
        <p class="rm-occasion" id="rmOccasion" lang="ar" dir="rtl"></p>
      </div>
      <div class="rm-stats" id="rmStats" aria-label="إحصائيات الرسائل"></div>
      <div class="rm-toolbar">
        <label class="rm-search">${HUB_IC.search}<input id="rmSearch" type="search" placeholder="ابحثي بين رسائل رحمة…" aria-label="بحث في الرسائل" dir="rtl" autocomplete="off"></label>
        <button type="button" class="rm-bk-btn" id="rmBackupBtn" lang="ar" dir="rtl">${HUB_IC.download}نسخة احتياطية</button>
      </div>
      <div class="rm-grid" id="rmGrid"></div>
      <p class="rm-hint" id="rmHint" lang="ar" dir="rtl" hidden>لسه مفيش رسائل… ابدأي بأول جواب من الكارت اللي فوق.</p>
    </div>`;
    const note = inner.querySelector('.hub-note');
    inner.insertBefore(sec, note || null);
    const occ = sec.querySelector('#rmOccasion');
    const greet = occasionGreeting();
    if (occ && greet) occ.textContent = greet;
    sec.querySelector('#rmBackupBtn').addEventListener('click', openBackupModal);
    renderHub();
    loadLetters();
    requestAnimationFrame(startHubPetals);
  }

  function renderHub() {
    const grid = document.getElementById('rmGrid');
    if (!grid) return;
    grid.textContent = '';

    const letters = state.letters || [];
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
    const hint = document.getElementById('rmHint');
    if (hint) hint.hidden = letters.length > 0;

    const newBtn = h('button', 'hub-card rm-card rm-newcard', { type: 'button', id: 'rmNewBtn', 'aria-label': 'Write a new letter' });
    newBtn.style.setProperty('--i', 0);
    newBtn.innerHTML = `<div class="rm-new-box"><span class="rm-new-plus" aria-hidden="true">＋</span><span class="rm-new-t" lang="ar" dir="rtl">اكتبي جواب جديد</span><small class="rm-new-s" lang="ar" dir="rtl">بباسورد وصور وذكريات</small></div>
      <div class="hub-meta"><span class="hub-idx">New letter</span><span class="hub-name" lang="ar" dir="rtl">جواب جديد</span><span class="hub-desc" lang="ar" dir="rtl">ابدأي من هنا</span></div>`;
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

    letters.forEach((l, i) => {
      const b = h('button', 'hub-card rm-card', { type: 'button', 'aria-label': 'Open letter: ' + l.title });
      b.style.setProperty('--i', i + 1);
      b.dataset.id = l.id;
      b.innerHTML = `${envCardHTML()}
        <div class="hub-meta"><span class="hub-idx">From Rahma</span><span class="hub-name"></span><span class="hub-desc" lang="ar" dir="rtl"></span></div>
        <div class="rm-badges"></div>`;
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
      if (n) addBadge(HUB_IC.photo, n + ' ' + arPlural(n, 'ذكرى', 'ذكرتين', 'ذكريات'));
      if (l.hasSong) addBadge(HUB_IC.song, 'أغنية');
      if (l.openCount) addBadge(HUB_IC.eye, 'فُتحت ' + l.openCount, 'rose');
      if (locked) addBadge(HUB_IC.lock, 'مقفولة مؤقتًا', 'warn', 'تفتح ' + fmtDateTime(l.unlockAt));
      if (!badges.children.length) addBadge(HUB_IC.spark, 'جاهزة للفتح');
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
        <legend lang="ar" dir="rtl">Memories · صور</legend>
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
        <div class="rm-themes" id="rmEThemes" role="group" aria-label="شكل الورقة">
          <button type="button" class="rm-theme-opt" data-theme="rose" aria-pressed="true"><span class="rm-theme-sw sw-rose"></span><span lang="ar" dir="rtl">وردي</span></button>
          <button type="button" class="rm-theme-opt" data-theme="ivory" aria-pressed="false"><span class="rm-theme-sw sw-ivory"></span><span lang="ar" dir="rtl">عاجي</span></button>
          <button type="button" class="rm-theme-opt" data-theme="night" aria-pressed="false"><span class="rm-theme-sw sw-night"></span><span lang="ar" dir="rtl">ليلي</span></button>
          <button type="button" class="rm-theme-opt" data-theme="garden" aria-pressed="false"><span class="rm-theme-sw sw-garden"></span><span lang="ar" dir="rtl">حديقة</span></button>
          <button type="button" class="rm-theme-opt" data-theme="moon" aria-pressed="false"><span class="rm-theme-sw sw-moon"></span><span lang="ar" dir="rtl">قمر</span></button>
          <button type="button" class="rm-theme-opt" data-theme="lace" aria-pressed="false"><span class="rm-theme-sw sw-lace"></span><span lang="ar" dir="rtl">دانتيل</span></button>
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
    sheet.innerHTML = SHEET_DECO;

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
    $('#rmExpPdf').addEventListener('click', () => { exp.hidden = true; exportPdf(); });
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
  function exportPdf() {
    if (!state.current) return;
    const cur = state.current, L = cur.letter, T = THEME_STYLES[L.theme || 'rose'] || THEME_STYLES.rose;
    const abs = u => { try { return new URL(u, location.href).href; } catch (_) { return u; } };
    const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const photos = (cur.media || []).map(m => {
      const media = m.kind === 'video'
        ? `<video src="${abs(m.url)}" controls></video>`
        : `<img src="${abs(m.url)}" alt="">`;
      return `<figure>${media}${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;
    }).join('');
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(L.title)}</title><style>
      @page{size:A4;margin:14mm}
      *{box-sizing:border-box}
      body{margin:0;font-family:Amiri,"Noto Naskh Arabic",serif;color:${T.ink};background:linear-gradient(160deg,${T.bg[0]},${T.bg[1]} 58%,${T.bg[2]});-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .sheet{min-height:267mm;padding:20mm 16mm;border:1px solid ${T.border};position:relative}
      .seal{width:54px;height:54px;border-radius:50%;margin:0 auto 10px;background:${T.deco};border:3px solid ${T.accent};display:grid;place-items:center;color:#fff;font-size:24px}
      h1{text-align:center;color:${T.accent};font-family:"Cormorant Garamond",Georgia,serif;font-size:34px;margin:6px 0 2px}
      .from{text-align:center;color:${T.accent};font-family:"Pinyon Script",cursive;font-size:28px;margin:0 0 10px}
      .song{text-align:center;color:${T.accent};font-size:15px;margin:0 0 12px}
      .rule{width:120px;height:1px;background:${T.border};margin:0 auto 20px}
      .body{font-size:20px;line-height:2;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}
      .mem{margin-top:24px;border-top:1px solid ${T.border};padding-top:10px}
      .mem h2{font-family:"Pinyon Script",cursive;color:${T.accent};font-weight:400;text-align:center;margin:0 0 10px;font-size:28px}
      .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}
      figure{margin:0;background:#fff;padding:6px;box-shadow:0 4px 10px rgba(0,0,0,.12)}
      figure img,figure video{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
      figcaption{font-size:12px;text-align:center;padding-top:5px}
      .date{text-align:center;color:${T.accent};font-size:13px;margin:22px 0 0}
    </style></head><body><main class="sheet"><div class="seal">♥</div><h1>${esc(L.title)}</h1><p class="from">من ${esc(L.sender || 'Rahma')}</p>${cur.song ? `<p class="song">♪ ${esc(cur.song.name || 'أغنية الجواب')}</p>` : ''}<div class="rule"></div><div class="body">${esc(L.body).replace(/\n/g, '<br>')}</div>${photos ? `<section class="mem"><h2>Memories</h2><div class="grid">${photos}</div></section>` : ''}<p class="date">كُتب في ${fmtDate(L.createdAt)}</p></main></body></html>`;
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (_) { }
      setTimeout(() => { try { iframe.remove(); } catch (_) { } }, 60000);
    };
    iframe.srcdoc = html;
    toast('اختاري «حفظ كـ PDF» من نافذة الطباعة');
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
