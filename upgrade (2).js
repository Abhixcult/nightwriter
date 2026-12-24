(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const KEY = 'nightwriter-labels';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

  /* Click a heading to rename it */
  ['.brand-name', '.ph-dept', '.ph-sub', '.tw-brand', '.clock-brand'].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    const original = el.textContent;
    if (saved[sel]) el.textContent = saved[sel];
    el.dataset.edit = '';
    el.contentEditable = 'true';
    el.spellcheck = false;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); el.blur(); }
    });
    el.addEventListener('blur', () => {
      const value = el.textContent.trim().slice(0, 40);
      el.textContent = value || original;
      if (value) saved[sel] = value; else delete saved[sel];
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* storage blocked */ }
    });
  });

  /* Unlimited pages: top up the hidden stock before a new page is made */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#newDocBtn, #completeDocBtn, #archiveNewBtn')) return;
    if (!$('#world').classList.contains('lamps-off')) $('#paperStock').click();
  }, true);
  const toast = $('#toast');
  new MutationObserver(() => {
    const text = toast.textContent;
    const clean = text.replace(/ \u00b7 \d+ blank sheets? left/, '');
    if (clean !== text) toast.textContent = clean;
  }).observe(toast, { childList: true });

  /* Export PDF uses the print layout, so it matches the page on screen */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#pdfBtn')) return;
    e.stopImmediatePropagation();
    $('#printBtn').click();
  }, true);
  window.addEventListener('beforeprint', () => {
    const head = document.querySelectorAll('.print-head span');
    if (head.length < 2) return;
    head[0].textContent = $('.ph-dept').textContent + ' \u2014 ' + $('.ph-sub').textContent;
    head[1].textContent = $('#paperDate').textContent;
  });

  /* Size the light to the word being typed */
  const text = $('#paperText');
  const fit = () => {
    const word = text.value.slice(0, text.selectionStart).match(/\S*\s?$/)[0];
    const width = Math.min(260, Math.max(56, word.length * 21 + 24));
    $('#paper').style.setProperty('--bw', width + 'px');
  };
  ['input', 'keyup', 'click'].forEach((type) => text.addEventListener(type, fit));
  document.addEventListener('selectionchange', fit);
  $('#keyboard').addEventListener('click', fit);
  fit();
})();

/* v2 */
(() => {
  const $ = (s) => document.querySelector(s);
  if ($('#world').classList.contains('mode-sketch')) $('#modeType').click();
  for (let i = 0; i < 3 && $('#radioStation').textContent !== 'OFF'; i++) $('#radio').click();
  window.addEventListener('beforeprint', () => {
    const h = document.querySelector('.print-head span');
    if (h) h.textContent = 'File No. ' + $('#paperFileNo').textContent;
  });

  /* Palace lantern on a rosewood stand */
  $('#lamp').innerHTML = `<svg viewBox="0 0 280 286" fill="none">
  <path d="M60 278V30Q60 12 80 12H150Q165 12 165 34" stroke="#3d2012" stroke-width="10" stroke-linecap="round"/>
  <path d="M30 280H100M40 270H90" stroke="#3d2012" stroke-width="10" stroke-linecap="round"/>
  <path d="M165 34V52" stroke="#c9a15a" stroke-width="3"/>
  <path class="silk" d="M128 66H202Q246 110 202 176H128Q84 110 128 66Z" stroke="#c9a15a" stroke-width="3"/>
  <path d="M148 66Q122 120 148 176M165 66V176M182 66Q208 120 182 176" stroke="#c9a15a" stroke-width="2"/>
  <path d="M122 52H208L200 68H130ZM130 174H200L192 190H138Z" fill="#3d2012" stroke="#c9a15a" stroke-width="3"/>
  <circle cx="165" cy="196" r="6" fill="#c9a15a"/><path d="M165 200V246M157 210L153 244M173 210L177 244" stroke="#c0312a" stroke-width="4" stroke-linecap="round"/></svg>`;

  /* Globe: real coastlines drawn as a sphere */
  const N = 340, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = N; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const img = new Image();
  img.onload = () => {
    const t = document.createElement('canvas'); t.width = 1024; t.height = 512;
    const tx = t.getContext('2d'); tx.drawImage(img, 0, 0, 1024, 512);
    const src = new Uint32Array(tx.getImageData(0, 0, 1024, 512).data.buffer);
    const out = x.createImageData(N, N), px = new Uint32Array(out.data.buffer), map = [];
    const tilt = 0.41;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i - N / 2) / (N / 2), v = (N / 2 - j) / (N / 2), r = u * u + v * v;
      if (r > 1) continue;
      const z = Math.sqrt(1 - r), y = v * Math.cos(tilt) + z * Math.sin(tilt), zz = z * Math.cos(tilt) - v * Math.sin(tilt);
      map.push([j * N + i, Math.min(511, (Math.acos(y) / Math.PI * 512) | 0), (Math.atan2(u, zz) / (2 * Math.PI) + 0.5) * 1024]);
    }
    $('.globe-sphere').insertBefore(c, $('.globe-gloss'));
    $('#globeMap').style.visibility = 'hidden';
    let last;
    const draw = () => {
      const m = /3d\((-?[\d.]+)px/.exec($('#globeMap').style.transform);
      const off = m ? -m[1] / 170 * 1024 : 0;
      if (off !== last) {
        last = off;
        for (const [k, row, col] of map) px[k] = src[row * 1024 + (((col + off) | 0) & 1023)];
        x.putImageData(out, 0, 0);
      }
      requestAnimationFrame(draw);
    };
    draw();
  };
  img.src = 'earth.svg';

  /* Radio with synthesised stations */
  let ac, master, timers = [], nodes = [], station = 0, vol = 6;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gain = (v, to = master) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const noise = (brown) => {
    const b = ac.createBuffer(1, ac.sampleRate * 8, ac.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) { const w = rnd(-1, 1); l = (l + 0.02 * w) / 1.02; d[i] = brown ? l * 3.5 : w; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start(); nodes.push(s); return s;
  };
  const bed = (type, f, v, brown, q = 0.7) => {
    const n = noise(brown), fl = ac.createBiquadFilter(), g = gain(v);
    fl.type = type; fl.frequency.value = f; fl.Q.value = q; n.connect(fl); fl.connect(g); return { fl, g };
  };
  const lfo = (param, rate, depth) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); nodes.push(o); };
  const tone = (f, to, dur, v, delay = 0) => {
    const o = ac.createOscillator(), g = gain(0), t = ac.currentTime + delay;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o.start(t); o.stop(t + dur);
  };
  const burst = (f, dur, v, q = 1) => {
    const s = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd(-1, 1) * Math.sin(Math.PI * i / d.length) ** 2;
    const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    s.buffer = b; s.connect(fl); fl.connect(gain(v)); s.start();
  };
  const every = (min, max, fn) => { const slot = timers.length; const run = () => { fn(); timers[slot] = setTimeout(run, rnd(min, max)); }; timers.push(setTimeout(run, rnd(min, max))); };
  const bird = () => { const f = rnd(2200, 4200), n = 2 + (Math.random() * 5 | 0); for (let i = 0; i < n; i++) tone(f * rnd(0.9, 1.1), f * rnd(1.15, 1.6), 0.09, 0.09, i * 0.13); };
  const tick = () => every(1000, 1000, () => burst(2600, 0.02, 0.35, 6));
  const STATIONS = [
    ['OFF', () => {}],
    ['RAIN', () => { bed('highpass', 900, 0.12); bed('lowpass', 500, 0.18, true); every(15, 70, () => burst(rnd(1500, 6000), 0.015, rnd(0.1, 0.4), 4)); }],
    ['OCEAN', () => { const a = bed('lowpass', 600, 0.3, true), b = bed('highpass', 1500, 0.04); lfo(a.g.gain, 0.11, 0.27); lfo(b.g.gain, 0.11, 0.038); }],
    ['FIRE', () => { bed('lowpass', 250, 0.3, true); every(40, 260, () => burst(rnd(700, 4000), rnd(0.004, 0.03), rnd(0.2, 0.9))); }],
    ['FOREST', () => { const w = bed('bandpass', 500, 0.12); lfo(w.fl.frequency, 0.08, 250); every(1500, 5000, bird); every(600, 900, () => { for (let i = 0; i < 4; i++) tone(4600, 4550, 0.03, 0.025, i * 0.045); }); }],
    ['BIRDS', () => { bed('lowpass', 800, 0.03); every(350, 1400, bird); }],
    ['STREAM', () => { bed('bandpass', 1100, 0.14); every(30, 140, () => { const f = rnd(350, 1100); tone(f, f * 2.2, 0.07, rnd(0.03, 0.1)); }); }],
    ['CAFÉ', () => { [250, 420, 650].forEach((f, i) => { const m = bed('bandpass', f, 0.14, false, 3); lfo(m.g.gain, 2.3 + i * 1.4, 0.09); }); every(1200, 4000, () => { const f = rnd(2200, 3500); tone(f, f * 0.99, 0.25, 0.07); }); }],
    ['LIBRARY', () => { bed('lowpass', 180, 0.12, true); tick(); every(5000, 12000, () => burst(3000, 0.45, 0.16, 0.6)); }],
    ['STUDY', () => { bed('lowpass', 300, 0.1, true); tick(); every(2500, 6000, () => { for (let i = 0; i < 6; i++) setTimeout(() => burst(rnd(3000, 5000), 0.08, 0.12), i * 110); }); }]
  ];
  const radio = document.createElement('div');
  radio.className = 'deck-radio';
  radio.innerHTML = '<div class="grille"></div><output>OFF</output><div class="knobs">' +
    ['VOLUME', 'STATION'].map((n) => `<div><div class="knob2"></div>${n}<br><button data-k="${n}" data-d="-1" aria-label="${n} down">−</button><button data-k="${n}" data-d="1" aria-label="${n} up">+</button></div>`).join('') + '</div>';
  $('#scene').appendChild(radio);
  const knobs = radio.querySelectorAll('.knob2');
  const level = () => { if (master) master.gain.value = $('#soundBtn').getAttribute('aria-pressed') === 'false' ? 0 : vol / 6; };
  const paint = () => { knobs[0].style.setProperty('--a', (vol * 27 - 135) + 'deg'); knobs[1].style.setProperty('--a', (station * 30 - 135) + 'deg'); radio.querySelector('output').textContent = STATIONS[station][0]; level(); };
  radio.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); }
    ac.resume();
    if (b.dataset.k === 'VOLUME') vol = Math.max(0, Math.min(10, vol + +b.dataset.d));
    else {
      station = (station + +b.dataset.d + STATIONS.length) % STATIONS.length;
      timers.forEach(clearTimeout); timers = [];
      nodes.forEach((n) => n.stop()); nodes = [];
      master.disconnect(); master = ac.createGain(); master.connect(ac.destination);
      level(); STATIONS[station][1]();
    }
    paint();
  });
  $('#soundBtn').addEventListener('click', () => setTimeout(level, 0));
  paint();
})();

/* v3 */
(() => {
  const $ = (s) => document.querySelector(s);
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } };

  /* Topic title and page number within that topic */
  const titles = read('nightwriter-topics');
  const input = document.createElement('input');
  input.id = 'topic'; input.placeholder = 'Topic title'; input.maxLength = 60; input.setAttribute('aria-label', 'Topic title');
  const page = document.createElement('b');
  page.id = 'pageNo';
  $('.ph-meta').append(input, page);
  $('.paper-head').removeAttribute('aria-hidden');
  const norm = (s) => (s || '').trim().toLowerCase();
  let lastTitle = '';
  const count = () => {
    const no = $('#paperFileNo').textContent;
    const live = new Set((read('nightwriter-desk-v2').docs || []).map((d) => d.fileNo));
    const n = Object.keys(titles).filter((k) => live.has(k) && +k < +no && norm(titles[k]) === norm(input.value)).length;
    page.textContent = 'Page ' + (n + 1);
  };
  const open = () => {
    const no = $('#paperFileNo').textContent;
    if (!(no in titles)) {
      const isNew = Object.keys(titles).every((k) => +k < +no);
      titles[no] = isNew ? lastTitle : '';
      write('nightwriter-topics', titles);
    }
    input.value = lastTitle = titles[no];
    count();
  };
  input.addEventListener('input', () => { titles[$('#paperFileNo').textContent] = lastTitle = input.value; write('nightwriter-topics', titles); count(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#paperText').focus(); } });
  new MutationObserver(open).observe($('#paperFileNo'), { childList: true });
  open();
  setTimeout(count, 600);

  /* Drafts always carry today's date; filed pages keep theirs */
  const today = () => {
    if ($('#paperState').dataset.state === 'filed') return;
    const d = new Date();
    const s = String(d.getDate()).padStart(2, '0') + ' ' + d.toLocaleString('en', { month: 'short' }) + ' ' + d.getFullYear();
    if ($('#paperDate').textContent !== s) $('#paperDate').textContent = s;
  };
  setInterval(today, 1000);
  today();
  window.addEventListener('beforeprint', () => {
    const h = document.querySelectorAll('.print-head span');
    if (h.length < 2) return;
    h[0].textContent = input.value || 'Untitled';
    h[1].textContent = page.textContent + ' · ' + $('#paperDate').textContent;
  });

  /* "Edit text" button: click any label or quote to rewrite it */
  const custom = read('nightwriter-text');
  const sels = ['.brand-name', '.tw-brand', '.clock-brand', '.tw-wing-text.left', '.tw-wing-text.right', '.counter.left .counter-label', '.counter.right .counter-label', '.journal-name', '.journal-stamp', '#completeDocLabel', '#archiveBtn span', '#pdfLabel', '#quoteText', '#quoteAuthor'];
  const originals = new Map();
  sels.forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.dataset.label = sel;
    const apply = () => {
      const now = el.textContent;
      if (Object.values(custom).includes(now)) return;
      originals.set(el, now);
      const v = custom[sel + '|' + now];
      if (v) el.textContent = v;
    };
    new MutationObserver(apply).observe(el, { childList: true });
    apply();
  });
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'tb-export'; btn.textContent = 'Edit text';
  $('.top-right').prepend(btn);
  btn.addEventListener('click', () => { btn.textContent = document.body.classList.toggle('editing') ? 'Done editing' : 'Edit text'; });
  window.addEventListener('click', (e) => {
    if (!document.body.classList.contains('editing') || e.target === btn) return;
    const el = e.target.closest('[data-label]') || e.target.querySelector?.('[data-label]');
    if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const value = window.prompt('New text', el.textContent);
    if (value && value.trim()) {
      custom[el.dataset.label + '|' + originals.get(el)] = value.trim();
      write('nightwriter-text', custom);
      el.textContent = value.trim();
    }
  }, true);
})();
