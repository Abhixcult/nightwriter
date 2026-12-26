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
  let ac, master, timers = [], nodes = [], station = 0, vol = 8;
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
    ['RAIN', () => { bed('bandpass', 1400, 0.06, false, 0.4); bed('lowpass', 500, 0.18, true); every(15, 70, () => burst(rnd(1500, 6000), 0.015, rnd(0.1, 0.4), 4)); }],
    ['OCEAN', () => { const a = bed('lowpass', 600, 0.3, true), b = bed('lowpass', 1800, 0.025); lfo(a.g.gain, 0.11, 0.27); lfo(b.g.gain, 0.11, 0.022); }],
    ['FIRE', () => { bed('lowpass', 250, 0.3, true); every(40, 260, () => burst(rnd(700, 4000), rnd(0.004, 0.03), rnd(0.2, 0.9))); }],
    ['FOREST', () => { const w = bed('bandpass', 500, 0.12); lfo(w.fl.frequency, 0.08, 250); every(1500, 5000, bird); every(600, 900, () => { for (let i = 0; i < 4; i++) tone(4600, 4550, 0.03, 0.025, i * 0.045); }); }],
    ['BIRDS', () => { bed('lowpass', 800, 0.03); every(350, 1400, bird); }],
    ['STREAM', () => { bed('bandpass', 1100, 0.14); every(30, 140, () => { const f = rnd(350, 1100); tone(f, f * 2.2, 0.07, rnd(0.03, 0.1)); }); }],
    ['CAFÉ', () => { [250, 420, 650].forEach((f, i) => { const m = bed('bandpass', f, 0.14, false, 3); lfo(m.g.gain, 2.3 + i * 1.4, 0.09); }); every(1200, 4000, () => { const f = rnd(2200, 3500); tone(f, f * 0.99, 0.25, 0.07); }); }],
    ['LIBRARY', () => { bed('lowpass', 180, 0.12, true); tick(); every(5000, 12000, () => burst(3000, 0.45, 0.16, 0.6)); }],
    ['STUDY', () => { bed('lowpass', 300, 0.1, true); tick(); every(2500, 6000, () => { for (let i = 0; i < 6; i++) setTimeout(() => burst(rnd(3000, 5000), 0.08, 0.12), i * 110); }); }]
  ];
  /* Music stations */
  const note = (n, t, d, v, type = 'sine') => {
    const o = ac.createOscillator(), g = gain(0), at = ac.currentTime + t;
    o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(g); o.start(at); o.stop(at + d);
  };
  const song = (beat, chords, play) => { let i = 0; const step = () => play(chords[i++ % chords.length], beat / 1000); step(); timers.push(setInterval(step, beat * 4)); };
  STATIONS.push(
    ['PIANO', () => song(700, [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], (c, b) => [...c, c[2], c[1], c[3], c[2]].forEach((n, k) => note(n, k * b / 2, 1.6, 0.16)))],
    ['JAZZ', () => song(500, [[50, 53, 57, 60], [43, 53, 59, 64], [48, 52, 55, 59], [45, 55, 61, 64]], (c, b) => { c.slice(1).forEach((n) => { note(n, 0, 0.9, 0.08); note(n, b * 2.66, 0.5, 0.07); }); [0, 4, 7, 9].forEach((s, k) => { note(c[0] - 12 + s, k * b, 0.45, 0.22, 'sine'); setTimeout(() => ac && burst(7000, 0.08, 0.1), k * b * 1000); }); })],
    ['LOFI', () => song(750, [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], (c, b) => { c.forEach((n) => note(n, 0, b * 3.6, 0.09)); [0, 2].forEach((k) => note(36, k * b, 0.25, 0.4, 'sine')); [1, 3].forEach((k) => setTimeout(() => burst(1800, 0.12, 0.25), k * b * 1000)); note(c[3] + 12, b * 1.5, 0.8, 0.07, 'sine'); })]
  );
  /* Real recordings (Moodist project: Pixabay Content License / CC0) */
  const player = new Audio(); player.loop = true;
  const REAL = { RAIN: 'rain', OCEAN: 'waves', FIRE: 'campfire', FOREST: 'jungle', BIRDS: 'birds', STREAM: 'river', 'CAFÉ': 'cafe', LIBRARY: 'library', STUDY: 'clock' };
  const MORE = { 'JAPANESE FOCUS': 'japan', TRAIN: 'train', RAILWAY: 'railway', 'ROOF RAIN': 'roof', WIND: 'wind', STORM: 'storm', 'LOFI NIGHT': 'lofi2', 'LOFI DEEP': 'lofi3' };
  Object.entries(MORE).forEach(([name, f]) => { STATIONS.push([name, () => {}]); REAL[name] = f; });
  REAL.LOFI = 'lofi1';
  STATIONS.forEach((st) => { const f = REAL[st[0]]; if (f) st[1] = () => { player.src = (['rain','waves','campfire','jungle','birds','river','library','roof','wind','storm','train'].includes(f) ? 'snd5-' : 'snd4-') + f + '.mp3'; level(); player.play()?.catch(() => {}); }; });
  const FM = [87.5, 89.1, 90.4, 91.9, 93.5, 94.3, 95.8, 98.3, 100.1, 101.6, 102.9, 104.8, 106.4];
  let on = false;
  station = 1;
  const radio = document.createElement('div');
  radio.className = 'fm-radio';
  const pair = (k, label) => `<div><span class="kn" role="slider" tabindex="0" data-k="${k}" aria-label="${label}" title="Turn: drag, scroll or arrow keys"></span><b>${label}</b></div>`;
  radio.innerHTML = '<div class="handle"></div><div class="mesh"></div><div class="dial"><i></i><small>88 · 92 · 96 · 100 · 104 · 108 MHz</small><output></output></div><button class="power" data-k="power" aria-pressed="false">OFF</button><div class="ctrl">' + pair('vol', 'VOL') + pair('st', 'TUNE') + '</div>';
  $('#scene').appendChild(radio);
  const stop = () => {
    player.pause();
    timers.forEach((t) => { clearTimeout(t); }); timers = [];
    nodes.forEach((n) => n.stop()); nodes = [];
    if (master) master.disconnect();
    master = null;
  };
  const level = () => { player.volume = $('#soundBtn').getAttribute('aria-pressed') === 'false' ? 0 : vol / 10; if (master) master.gain.value = $('#soundBtn').getAttribute('aria-pressed') === 'false' ? 0 : vol / 6; };
  const tune = () => {
    stop();
    if (!on) return;
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    master = ac.createGain();
    const comp = ac.createDynamicsCompressor();
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400; soft.Q.value = 0.5; master.connect(soft); soft.connect(comp); comp.connect(ac.destination);
    level(); STATIONS[station][1]();
  };
  const paint = () => {
    radio.classList.toggle('on', on);
    const p = radio.querySelector('.power');
    p.textContent = on ? 'ON' : 'OFF'; p.setAttribute('aria-pressed', on);
    radio.querySelectorAll('.kn').forEach((el) => { el.style.setProperty('--a', (el.dataset.k === 'vol' ? vol * 27 - 135 : (station - 1) / (STATIONS.length - 2) * 270 - 135) + 'deg'); el.setAttribute('aria-valuetext', el.dataset.k === 'vol' ? vol : STATIONS[station][0]); });
    radio.querySelector('output').textContent = (87.5 + (station - 1) * 0.9).toFixed(1) + ' FM · ' + STATIONS[station][0] + ' · VOL ' + vol;
    radio.querySelector('.dial i').style.left = (6 + (station - 1) / (STATIONS.length - 2) * 86) + '%';
  };
  /* Silent loop so the laptop's media keys and gestures reach the radio */
  const silence = (() => {
    const n = 8000 * 12, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    const txt = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    txt(0, 'RIFF'); v.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); txt(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44);
    const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; return a;
  })();
  const media = navigator.mediaSession;
  const info = () => {
    if (!media) return;
    media.playbackState = on ? 'playing' : 'paused';
    if (window.MediaMetadata) media.metadata = new MediaMetadata({ title: STATIONS[station][0], artist: 'Nightwriter FM' });
  };
  const power = (next) => {
    on = next; tune();
    if (on) silence.play()?.catch(() => {}); else silence.pause();
    paint(); info();
  };
  const turn = (k, d) => {
    if (k === 'vol') { vol = Math.max(0, Math.min(10, vol + d)); level(); }
    else { station = 1 + (station - 1 + d + STATIONS.length - 1) % (STATIONS.length - 1); tune(); info(); }
    paint();
  };
  radio.querySelector('.power').addEventListener('click', () => power(!on));
  radio.querySelectorAll('.kn').forEach((el) => {
    const k = el.dataset.k;
    let from = null, moved = false;
    el.addEventListener('pointerdown', (e) => { from = e.clientX - e.clientY; moved = false; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (from === null) return;
      const diff = e.clientX - e.clientY - from;
      if (Math.abs(diff) > 14) { turn(k, Math.sign(diff)); from = e.clientX - e.clientY; moved = true; }
    });
    el.addEventListener('pointerup', (e) => {
      const r = el.getBoundingClientRect();
      if (!moved) turn(k, e.clientX > r.left + r.width / 2 ? 1 : -1);
      from = null;
    });
    el.addEventListener('wheel', (e) => { e.preventDefault(); turn(k, e.deltaY < 0 ? 1 : -1); }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); turn(k, d); }
    });
  });
  if (media) [['play', () => power(true)], ['pause', () => power(false)], ['nexttrack', () => turn('st', 1)], ['previoustrack', () => turn('st', -1)]].forEach(([a, f]) => media.setActionHandler(a, f));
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

/* v4 */
(() => {
  const $ = (s) => document.querySelector(s);
  /* Victorian table lamp: brass stem, scalloped fabric shade, bead fringe */
  let beads = '';
  for (let x = 62; x <= 218; x += 13) beads += `<path d="M${x} 154v${x % 2 ? 22 : 30}" stroke="#c9a15a" stroke-width="1.5"/><circle cx="${x}" cy="${x % 2 ? 180 : 188}" r="4" fill="#f4d9a0"/>`;
  $('#lamp').innerHTML = `<svg viewBox="0 0 280 286" fill="none"><ellipse cx="140" cy="277" rx="62" ry="9" fill="#7a5520"/><path d="M100 275Q108 254 130 252H150Q172 254 180 275Z" fill="#b98f45"/><circle cx="140" cy="232" r="22" fill="#eee3cc" stroke="#c9a15a" stroke-width="3"/><path d="M140 210C118 190 162 172 140 150V66" stroke="#b98f45" stroke-width="9" stroke-linecap="round"/>
  <path class="silk" d="M98 45Q119 32 140 40Q161 32 182 45Q188 108 236 146Q212 166 188 150Q164 170 140 154Q116 170 92 150Q68 166 44 146Q92 108 98 45Z" stroke="#f1dfb8" stroke-width="5"/>
  <path d="M119 40Q116 110 92 150M161 40Q164 110 188 150M140 40V154" stroke="#c9a15a" stroke-width="2"/>
  <g fill="#8e3b52"><circle cx="140" cy="94" r="13"/><circle cx="125" cy="109" r="9"/><circle cx="156" cy="107" r="10"/></g><path d="M118 122q14-6 22 6q8-12 24-7" stroke="#5d6b35" stroke-width="5"/>${beads}<circle cx="140" cy="34" r="6" fill="#c9a15a"/></svg>`;

  /* Globe spins while the lamp is on, even if the system reduces motion */
  const globe = $('#globe'), world = $('#world');
  const sync = () => {
    const lit = !world.classList.contains('lamps-off');
    if (lit === globe.classList.contains('paused')) globe.dispatchEvent(new MouseEvent('dblclick'));
  };
  let wasLit;
  new MutationObserver(() => { const lit = !world.classList.contains('lamps-off'); if (lit !== wasLit) { wasLit = lit; sync(); } }).observe(world, { attributes: true, attributeFilter: ['class'] });
  wasLit = !world.classList.contains('lamps-off');
  sync();
})();

/* v5 */
(() => {
  const j = document.querySelector('.journal-name');
  if (j && !localStorage.getItem('nightwriter-text')) j.innerHTML = 'FIELD<br>NOTES';
})();

/* v6 */
(() => {
  const $ = (s) => document.querySelector(s), scene = $('#scene');
  const top = document.querySelectorAll('.top-right button');
  top[0].id = 'edit6';
  [...top].forEach((b) => { if (!b.id) b.id = 'time6'; });
  scene.append($('#paper'), $('#keyboard'));
  const P = [[555, 662], [596, 662], [637, 662], [678, 662], [720, 662], [761, 662], [802, 662], [843, 662], [885, 662], [926, 662], [552, 700], [589, 700], [626, 700], [663, 700], [700, 700], [737, 700], [774, 700], [811, 700], [847, 700], [884, 700], [552, 737], [589, 737], [626, 737], [663, 737], [700, 737], [737, 737], [774, 737], [811, 737], [847, 737], [884, 737], [532, 773], [576, 773], [612, 773], [648, 773], [683, 773], [719, 773], [755, 773], [791, 773], [827, 773], [863, 773], [905, 773], [679, 805], [841, 805]];
  const keys = [...document.querySelectorAll('#keyboard button')];
  keys.forEach((k, i) => {
    const t = k.textContent.trim().toLowerCase();
    const wide = /space/i.test(k.className + k.getAttribute('aria-label')), ret = /return/i.test(k.className + k.getAttribute('aria-label'));
    const p = wide ? P[P.length - 2] : ret ? P[P.length - 1] : P[i];
    if (!p) return;
    const w = wide ? 230 : ret ? 70 : 34;
    Object.assign(k.style, { left: (p[0] - w / 2) + 'px', top: (p[1] - 17) + 'px', width: w + 'px', height: '34px' });
  });
  const add = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; scene.append(e); return e; };
  const fr = add('fringe'), cv = document.createElement('canvas'), cx = cv.getContext('2d');
  cv.width = 460; cv.height = 140; fr.append(cv); cx.scale(2, 2); cx.lineCap = 'round';
  const E = [[96, 390], [120, 399], [146, 394], [170, 403], [192, 406], [216, 403], [240, 394], [260, 399], [286, 386]];
  const edge = (x) => { for (let i = 1; i < E.length; i++) { const [a, b] = E[i - 1], [c, d] = E[i]; if (x <= c) return b + (d - b) * (x - a) / (c - a); } return 386; };
  const sway = (now) => {
    const t = now / 1000, lit = !document.querySelector('#world').classList.contains('lamps-off');
    cx.clearRect(0, 0, 230, 70);
    const gust = lit ? 0.7 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.53 + 2) : 0;
    for (let x = 97, n = 0; x <= 285; x += 1.9, n++) {
      const bend = gust * (6 * Math.sin(t * 4.2 - x * 0.045) + 2.8 * Math.sin(t * 7.7 - x * 0.11 + Math.sin(n * 12.9) * 2));
      const X = x - 80, Y = edge(x) - 380, len = 23 + 2.5 * Math.sin(n * 7.3);
      cx.strokeStyle = ['#f4dfae', '#e2c283', '#fbeccb', '#c9a466'][n % 4];
      cx.lineWidth = 1.3;
      cx.beginPath(); cx.moveTo(X, Y); cx.quadraticCurveTo(X + bend * 0.25, Y + len * 0.6, X + bend, Y + len - Math.abs(bend) * 0.25); cx.stroke();
    }
    requestAnimationFrame(sway);
  };
  requestAnimationFrame(sway);
  const hands = add('hands', '<svg viewBox="-42 -42 84 84" width="100%" height="100%"><circle r="23" fill="#e8d9b8"/><path id="hh" d="M0 3V-18" stroke="#24170c" stroke-width="4"/><path id="mh" d="M0 4V-28" stroke="#24170c" stroke-width="2.5"/><circle r="3.5" fill="#8a6a2c"/></svg>');
  const words = add('cnt'), letters = add('cnt');
  words.style.cssText = 'left:409px;top:710px'; letters.style.cssText = 'left:989px;top:710px';
  const tick = () => {
    const d = new Date(), v = $('#paperText').value;
    hands.querySelector('#hh').setAttribute('transform', `rotate(${d.getHours() * 30 + d.getMinutes() / 2})`);
    hands.querySelector('#mh').setAttribute('transform', `rotate(${d.getMinutes() * 6})`);
    words.textContent = String((v.match(/\S+/g) || []).length).padStart(4, '0');
    letters.textContent = String(v.replace(/\s/g, '').length).padStart(4, '0');
  };
  setInterval(tick, 300); tick();
})();

/* v7: fill the whole window */
(() => {
  const fit = () => { const w = document.querySelector('#world'); w.style.setProperty('--sx', innerWidth / 1440); w.style.setProperty('--sy', innerHeight / 900); };
  window.addEventListener('resize', fit);
  fit();
})();

/* v8: plain header with an editable name */
(() => {
  const n = document.createElement('input');
  n.id = 'title8'; n.maxLength = 40; n.setAttribute('aria-label', 'Page name');
  try { n.value = localStorage.getItem('nightwriter-title') || 'Nightwriter'; } catch (e) { n.value = 'Nightwriter'; }
  n.addEventListener('input', () => { document.title = n.value; try { localStorage.setItem('nightwriter-title', n.value); } catch (e) { /* blocked */ } });
  n.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') n.blur(); });
  document.querySelector('.topbar').append(n);
})();

/* v9: edit text where it is */
(() => {
  const $ = (s) => document.querySelector(s);
  const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } };
  const title = $('#title8'), plate = document.createElement('input');
  plate.id = 'plate9'; plate.maxLength = 24; plate.setAttribute('aria-label', 'Typewriter nameplate'); plate.value = read('nightwriter-plate', 'NIGHTWRITER');
  plate.addEventListener('input', () => save('nightwriter-plate', plate.value));
  plate.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') plate.blur(); });
  const card = document.createElement('div');
  card.id = 'card9';
  [['nightwriter-quote', $('#quoteText').textContent], ['nightwriter-author', $('#quoteAuthor').textContent]].forEach(([key, start]) => {
    const p = document.createElement('p');
    p.textContent = read(key, start); p.contentEditable = 'true'; p.spellcheck = false;
    p.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); p.blur(); } });
    p.addEventListener('input', () => save(key, p.textContent));
    card.append(p);
  });
  $('#scene').append(plate, card);
  if (title) title.setAttribute('aria-label', 'Name');
})();

/* v10: typebars, ink tray and desk objects */
(() => {
  const $ = (s) => document.querySelector(s), scene = $('#scene'), text = $('#paperText');
  const add = (id, html, label, fn) => {
    const e = document.createElement(fn ? 'button' : 'div');
    e.id = id; e.innerHTML = html + (label ? `<em>${label}</em>` : '');
    if (fn) { e.type = 'button'; e.addEventListener('click', fn); e.setAttribute('aria-label', label); }
    scene.append(e); return e;
  };

  /* Typebars swing up from the basket to the ribbon */
  /* The typewriter's own needles move: thin slices of the picture swing and lift */
  const CX = 719, CY = 533;
  let last = 0;
  const needle = (deg, delay) => {
    const p = (d, r) => `${CX + Math.cos(d * Math.PI / 180) * r}px ${CY + Math.sin(d * Math.PI / 180) * r}px`;
    const e = document.createElement('div');
    e.className = 'bar12';
    e.style.clipPath = `polygon(${p(deg - 3.5, 30)}, ${p(deg - 3.5, 92)}, ${p(deg + 3.5, 92)}, ${p(deg + 3.5, 30)})`;
    e.style.transformOrigin = p(deg, 92);
    $('#type12').append(e);
    const swing = deg < 90 ? 9 : -9;
    e.animate([{ transform: 'none', filter: 'brightness(1.15)' }, { transform: `translateY(-11px) rotate(${swing}deg)`, filter: 'brightness(1.9)' }, { transform: 'none', filter: 'brightness(1.15)' }], { duration: 170, delay, easing: 'ease-out' }).onfinish = () => e.remove();
  };
  const strike = (code) => {
    const deg = 25 + (code * 37) % 130;
    needle(deg, 0); needle(deg + 9, 25); needle(deg - 9, 40);
    $('#paper').animate([{ translate: '0 0' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 90 });
  };

  /* watch the page itself, so the on-screen keys count too */
  let before = text.value;
  const watch = () => {
    const now = performance.now(), v = text.value;
    if (v !== before && now - last > 25) { last = now; strike(v.charCodeAt(Math.max(0, text.selectionStart - 1)) || v.length); before = v; }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);

  /* Ink tray */
  const INKS = { Black: '#24201c', Blue: '#1d3f7a', Sepia: '#6b421c', Red: '#8c1f1b', Green: '#22563a' };
  const tray = add('inks10', Object.entries(INKS).map(([n, c]) => `<button type="button" data-ink="${n}" title="${n} ink" aria-label="${n} ink" style="--c:${c}"><i></i>${n}</button>`).join(''));
  const ink = (name) => {
    if (!INKS[name]) name = 'Black';
    document.documentElement.style.setProperty('--ink', INKS[name]);
    tray.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ink === name));
    try { localStorage.setItem('nightwriter-ink', name); } catch (e) { /* blocked */ }
  };
  tray.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ink(b.dataset.ink); });
  let saved; try { saved = localStorage.getItem('nightwriter-ink'); } catch (e) { saved = null; }
  ink(saved);

  /* Real objects in place of the flat buttons */
  const sheets = [8, 4, 0].map((o) => `<path d="M${14 + o} ${10 + o}l92 -4 5 74 -93 5z" fill="#efe6d2" stroke="#a8946c"/>`).join('');
  const paper = add('new10', `<svg viewBox="0 0 130 100">${sheets}<path d="M34 30h52M34 42h60M34 54h40" stroke="#c4b391" stroke-width="2"/></svg>`, 'New page', () => $('#newDocBtn').click());
  add('done10', '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="86" rx="34" ry="9" fill="#7a1712"/><ellipse cx="50" cy="83" rx="27" ry="6" fill="#a92a22"/><path d="M32 72h36l-4 10H36z" fill="#c9a15a"/><path d="M43 72c6-18-10-24-8-42a15 15 0 0 1 30 0c2 18-14 24-8 42z" fill="#6e3718" stroke="#3b1b09" stroke-width="2"/><ellipse cx="44" cy="24" rx="4" ry="9" fill="#fff" opacity=".25"/></svg>', 'Complete page', () => $('#completeDocBtn').click());
  const book = (y, x, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="24" rx="4" fill="${c}"/><rect x="${x + w - 12}" y="${y + 3}" width="9" height="18" fill="#e8dcc0"/><path d="M${x + 14} ${y}v24M${x + 22} ${y}v24" stroke="#d6ad5c" stroke-width="2"/>`;
  add('books10', `<svg viewBox="0 0 180 80">${book(52, 8, 164, '#4a1f16')}${book(28, 20, 146, '#1f3a2c')}${book(4, 14, 138, '#20304d')}<text x="88" y="69" text-anchor="middle" font="bold 11px Georgia" fill="#e8c77f" style="font:700 11px Georgia;letter-spacing:2px">FINISHED WORKS</text></svg>`, '', () => $('#archiveBtn').click()).setAttribute('aria-label', 'Finished works');
  add('idea10', '<svg viewBox="0 0 150 120"><rect x="14" y="6" width="112" height="108" rx="8" fill="#8a4a22" stroke="#4a2410" stroke-width="3"/><rect x="100" y="6" width="9" height="108" fill="#3b1c0c"/><text x="60" y="48" text-anchor="middle" fill="#e8c77f" style="font:700 16px Georgia;letter-spacing:2px">IDEAS</text><text x="60" y="68" text-anchor="middle" fill="#e8c77f" style="font:10px Georgia">&amp; NOTES</text><path d="M132 14l10 4-24 92-8 5-1-10z" fill="#d9a23a"/></svg>', '', () => $('.journal').click()).setAttribute('aria-label', 'Ideas and notes');
  const label = $('#newDocLabel');
  if (label) new MutationObserver(() => { paper.querySelector('em').textContent = /fresh|\?/.test(label.textContent) ? label.textContent : 'New page'; }).observe(label, { childList: true, characterData: true, subtree: true });
})();

/* v11: ink pot, leather notebook, project folders and storybook */
(() => {
  const $ = (s) => document.querySelector(s), scene = $('#scene');
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  /* One ink pot with a quill; the colours open on click */
  const pot = el('button'); pot.id = 'pot11'; pot.type = 'button'; pot.setAttribute('aria-label', 'Ink colour'); pot.setAttribute('aria-expanded', 'false');
  pot.innerHTML = '<svg viewBox="0 0 120 130"><defs><linearGradient id="g11" x1="0" x2="1"><stop stop-color="#1c100a"/><stop offset=".3" stop-color="#8a5a2c"/><stop offset=".6" stop-color="#4a2a12"/><stop offset="1" stop-color="#140a05"/></linearGradient></defs><path d="M60 70C52 40 70 14 108 2C104 30 92 56 64 68Z" fill="#7a4a26"/><path d="M60 76C68 45 82 24 106 4" stroke="#e8cf9c" stroke-width="2" fill="none"/><path d="M76 42l-12 2M86 30l-13 0M92 46l-13 8M100 24l-8-1" stroke="#c89a62" fill="none"/><rect x="46" y="66" width="30" height="16" rx="3" fill="url(#g11)"/><rect x="42" y="64" width="38" height="7" rx="3" fill="#b58a43"/><path d="M46 82C16 90 18 124 34 126H88C104 124 106 90 76 82Z" fill="url(#g11)"/><path class="drop" d="M28 106q33 8 66 0q0 14-8 17H36q-8-3-8-17z"/><path d="M36 94q-7 9-4 20" stroke="#fff" opacity=".4" stroke-width="4" fill="none"/></svg><em>Ink</em>';
  scene.append(pot);
  const tray = $('#inks10');
  const toggle = (open) => { tray.classList.toggle('open', open); pot.setAttribute('aria-expanded', open); };
  pot.addEventListener('click', () => toggle(!tray.classList.contains('open')));
  tray.addEventListener('click', (e) => { if (e.target.closest('button')) toggle(false); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#inks10, #pot11')) toggle(false); });

  /* Antique leather notebook */
  const corner = (x, y, sx, sy) => `<path transform="translate(${x} ${y}) scale(${sx} ${sy})" d="M0 18Q0 0 18 0M4 14q2-10 10-10q-2 8-10 10" fill="none" stroke="#e0b866" stroke-width="1.6"/>`;
  $('#idea10').innerHTML = `<svg viewBox="0 0 170 130"><defs><radialGradient id="l11"><stop stop-color="#a86d3c"/><stop offset="1" stop-color="#4e2a12"/></radialGradient></defs><path d="M30 118L150 122L156 112V14L144 8Z" fill="#d9c59a"/><path d="M36 119l118 3M40 115l115 3" stroke="#a89063"/><path d="M14 10Q18 2 28 4L144 8V116L28 118Q16 118 14 110Z" fill="url(#l11)" stroke="#2c1507" stroke-width="2"/><path d="M14 10Q18 2 32 6V116Q18 120 14 110Z" fill="#3c1f0d"/><path d="M14 26h18M14 46h18M14 76h18M14 96h18" stroke="#d6ad5c" stroke-width="3"/><rect x="41" y="14" width="94" height="94" fill="none" stroke="#e0b866" stroke-width="1.5"/><rect x="46" y="19" width="84" height="84" fill="none" stroke="#e0b866" stroke-width=".7"/>${corner(46, 19, 1, 1)}${corner(130, 19, -1, 1)}${corner(46, 103, 1, -1)}${corner(130, 103, -1, -1)}<g fill="#f0cf85" text-anchor="middle" style="font-family:Georgia;letter-spacing:2px"><text x="88" y="56" font-size="17" font-weight="bold">IDEAS</text><text x="88" y="73" font-size="11">&amp; NOTES</text></g><path d="M68 84q20 8 40 0" stroke="#e0b866" fill="none"/></svg>`;

  /* Project folders and the storybook */
  const folderArt = '<svg viewBox="0 0 150 100"><path d="M8 18q0-8 8-8h38l12 12h68q8 0 8 8v60q0 6-6 6H14q-6 0-6-6z" fill="#8a5a2a"/><path d="M16 28h118v20H16z" fill="#efe2c4"/><path d="M4 40q0-6 6-6h130q7 0 6 7l-6 50q-1 5-7 5H17q-6 0-7-5z" fill="#c08f4e" stroke="#6b451c" stroke-width="2"/></svg>';
  const old = $('#books10'), folder = old.cloneNode(false);
  folder.innerHTML = folderArt + '<span class="tag11">Finished Projects</span>';
  folder.setAttribute('aria-label', 'Finished Projects');
  old.replaceWith(folder);

  const modal = el('div'); modal.id = 'lib11'; modal.hidden = true; document.body.append(modal);
  let pages = [], at = 0, busy = false;

  const projects = () => {
    const titles = read('nightwriter-topics'), map = new Map();
    (read('nightwriter-desk-v2').docs || []).forEach((d) => {
      if (!(d.text || '').trim()) return;
      const name = (titles[d.fileNo] || '').trim() || 'Untitled', key = name.toLowerCase();
      if (!map.has(key)) map.set(key, { name, docs: [], done: false });
      const p = map.get(key); p.docs.push(d); if (d.status === 'filed') p.done = true;
    });
    return [...map.values()].filter((p) => p.done);
  };
  const bar = (title, ...buttons) => { const h = el('header'); h.append(el('h2', '', title), ...buttons); return h; };
  const button = (label, fn) => { const b = el('button', '', label); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const close = () => { modal.hidden = true; };

  const shelf = () => {
    pages = [];
    const grid = el('div', 'grid11');
    projects().forEach((p) => {
      p.docs.sort((a, b) => a.fileNo - b.fileNo);
      const b = button('', () => openBook(p));
      b.innerHTML = folderArt;
      b.append(el('strong', '', p.name), el('small', '', p.docs.length + (p.docs.length > 1 ? ' pages' : ' page')));
      grid.append(b);
    });
    if (!grid.children.length) grid.append(el('p', '', 'No finished projects yet. Give a page a topic title, then stamp it with “Complete page”.'));
    modal.replaceChildren(bar('Finished Projects', button('Manage pages', () => { close(); $('#archiveBtn').click(); }), button('Close', close)), grid);
  };

  const page = (i, side) => {
    const e = el('article', 'pg11 ' + side), p = pages[i];
    if (!p) return e;
    if (p.cover) e.append(el('h3', '', p.cover), el('p', 'sub11', p.count));
    else e.append(el('div', 'txt11', p.text), el('footer', '', p.foot));
    return e;
  };
  let spread, info;
  const show = () => {
    spread.replaceChildren(page(at, 'left'), page(at + 1, 'right'));
    info.textContent = Math.floor(at / 2) + 1 + ' / ' + Math.ceil(pages.length / 2);
  };
  const turn = (dir) => {
    const next = at + 2 * dir;
    if (busy || next < 0 || next >= pages.length) return;
    busy = true;
    const fwd = dir > 0, leaf = el('div', 'leaf11 ' + (fwd ? 'right' : 'left'));
    leaf.append(page(fwd ? at + 1 : at, fwd ? 'right' : 'left'), page(fwd ? next : next + 1, fwd ? 'left' : 'right'));
    spread.replaceChildren(page(fwd ? at : next, 'left'), page(fwd ? next + 1 : at + 1, 'right'), leaf);
    leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }], { duration: 750, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { at = next; busy = false; show(); };
  };
  const openBook = (p) => {
    pages = [{ cover: p.name, count: p.docs.length + (p.docs.length > 1 ? ' pages' : ' page') }, ...p.docs.map((d, i) => ({ text: d.text, foot: 'Page ' + (i + 1) + (d.status === 'filed' ? '' : ' · draft') }))];
    at = 0; busy = false;
    spread = el('div', 'spread11'); info = el('span');
    const nav = el('nav'); nav.append(button('‹ Previous', () => turn(-1)), info, button('Next ›', () => turn(1)));
    let x = null;
    spread.addEventListener('pointerdown', (e) => { x = e.clientX; });
    spread.addEventListener('pointerup', (e) => {
      if (x === null) return;
      const d = e.clientX - x; x = null;
      if (Math.abs(d) > 40) turn(d < 0 ? 1 : -1);
      else { const r = spread.getBoundingClientRect(); turn(e.clientX > r.left + r.width / 2 ? 1 : -1); }
    });
    let wheelAt = 0;
    spread.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > 30 && Date.now() - wheelAt > 900) { wheelAt = Date.now(); turn(e.deltaX > 0 ? 1 : -1); } e.preventDefault(); if (!e.deltaX) e.target.closest('.txt11')?.scrollBy(0, e.deltaY); }, { passive: false });
    modal.replaceChildren(bar(p.name, button('All folders', shelf), button('Close', close)), spread, nav);
    show();
  };
  folder.addEventListener('click', () => { modal.hidden = false; shelf(); });
  window.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
    else if (pages.length && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) turn(e.key === 'ArrowRight' ? 1 : -1);
  }, true);
})();

/* v12: everything can be dragged, and a proper clock face */
(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], scene = $('#scene');
  const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
  const ticks = Array.from({ length: 60 }, (_, i) => { const [a, b] = at(i * 6, 55), [c, d] = at(i * 6, i % 5 ? 52.5 : 50); return `<path d="M${a} ${b}L${c} ${d}" stroke="#3a2a16" stroke-width="${i % 5 ? .5 : 1.4}"/>`; }).join('');
  const nums = R.map((n, i) => { const [x, y] = at(i * 30, 41); return `<text x="${x}" y="${y + 3.6}">${n}</text>`; }).join('');
  $('.hands').innerHTML = `<svg viewBox="-58 -58 116 116" width="100%" height="100%"><circle r="57" fill="#f1e6cb" stroke="#8a6a2c" stroke-width="2"/>${ticks}<g text-anchor="middle" fill="#24170c" style="font:700 10px 'Times New Roman', serif">${nums}</g><path id="hh" d="M-2.8 6L-2.2 -17Q-7 -21 0 -30Q7 -21 2.2 -17L2.8 6Z" fill="#1d130a"/><path id="mh" d="M-1.6 9L-.7 -51H.7L1.6 9Z" fill="#1d130a"/><circle r="3.6" fill="#b58a43" stroke="#3a2a16"/></svg>`;

  const poly = (p) => 'polygon(' + p.map(([x, y]) => `${x * 1.0367}px ${y * 1.0367}px`).join(',') + ')';
  const GROUPS = {
    frame: [poly([[46, 81], [310, 81], [310, 225], [46, 225]]), ['#card9']],
    lamp: [poly([[140, 265], [231, 265], [252, 322], [280, 376], [280, 405], [235, 420], [200, 432], [196, 470], [230, 488], [230, 502], [186, 507], [142, 502], [142, 488], [174, 470], [174, 430], [135, 420], [90, 405], [90, 376], [120, 320]]), ['#lamp', '.fringe']],
    clock: ['circle(76px at 1241px 142px)', ['.hands']],
    globe: [poly([[1185, 222], [1205, 222], [1262, 248], [1292, 300], [1292, 355], [1260, 405], [1215, 425], [1208, 462], [1248, 478], [1248, 494], [1140, 494], [1140, 476], [1180, 460], [1182, 425], [1135, 405], [1106, 355], [1106, 295], [1135, 248], [1185, 232]]), ['#globe']],
    type: [poly([[386, 61], [1001, 61], [1001, 450], [1042, 448], [1066, 490], [1062, 535], [1062, 795], [1045, 816], [340, 816], [325, 795], [336, 535], [285, 530], [280, 495], [330, 458], [386, 452]]), ['#paper', '#keyboard', '.cnt', '#plate9']],
    radio: [poly([[1078, 505], [1312, 505], [1330, 525], [1330, 715], [1318, 726], [1070, 726], [1061, 712], [1061, 525]]), ['.fm-radio']],
    ink: [null, ['#pot11', '#inks10']], notes: [null, ['#idea10']], blank: [null, ['#new10']], stamp: [null, ['#done10']], folder: [null, ['#books10']]
  };
  let pos = {};
  try { pos = JSON.parse(localStorage.getItem('nightwriter-layout')) || {}; } catch (e) { pos = {}; }
  const save = () => { try { localStorage.setItem('nightwriter-layout', JSON.stringify(pos)); } catch (e) { /* blocked */ } };
  const place = (g) => { const [x, y] = pos[g.dataset.name] || [0, 0]; g.style.translate = `${x}px ${y}px`; };
  Object.entries(GROUPS).forEach(([name, [clip, parts]]) => {
    const g = document.createElement('div');
    g.className = 'grp12'; g.dataset.name = name; g.id = name + '12';
    if (clip) { const s = document.createElement('div'); s.className = 'spr12'; s.style.clipPath = clip; g.append(s); }
    parts.forEach((sel) => all(sel).forEach((e) => g.append(e)));
    scene.append(g); place(g);
  });

  let drag = null, moved = false;
  window.addEventListener('pointerdown', (e) => {
    moved = false;
    const g = e.target.closest?.('.grp12');
    if (!g || e.button || e.target.closest('input, textarea, [contenteditable="true"], .kn, #keyboard button, #inks10 button')) return;
    const [x, y] = pos[g.dataset.name] || [0, 0];
    drag = { g, x, y, px: e.clientX, py: e.clientY };
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (!moved && Math.hypot(dx, dy) < 7) return;
    moved = true;
    pos[drag.g.dataset.name] = [drag.x + dx / (innerWidth / 1440), drag.y + dy / (innerHeight / 900)];
    place(drag.g);
  });
  const end = () => { if (drag && moved) save(); drag = null; };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  window.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
  window.addEventListener('dragstart', (e) => e.preventDefault());
  scene.addEventListener('dblclick', (e) => {
    if (e.target !== scene) return;
    pos = {}; save(); all('.grp12').forEach(place);
  });
})();

/* v16: artwork drawn from code, one shared name, full screen */
(() => {
  const $ = (s) => document.querySelector(s);
  const paint = (svg, w, h) => new Promise((done) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); c.toBlob((b) => done(URL.createObjectURL(b))); };
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  });
  const art = () => Promise.all([paint(ART.desk, 1440, 900), paint(ART.bg, 1440, 900), paint(ART.ink, 582, 622)]).then(([desk, bg, ink]) => {
    const st = document.createElement('style');
    const clip = (k) => 'polygon(' + ART.clip[k].map(([x, y]) => `${x}px ${y}px`).join(',') + ')';
    st.textContent = `.scene{background:url(${bg}) 0 0/1440px 900px!important}.spr12,.bar12{background:url(${desk}) 0 0/1440px 900px!important}` + Object.keys(ART.clip).map((k) => `#${k}12 .spr12{clip-path:${clip(k)}!important}`).join('') + ``;
    document.head.append(st);
    const pot = $('#pot11'); pot.querySelector('svg')?.remove();
    const img = document.createElement('img'); img.src = ink; img.alt = ''; img.draggable = false; pot.prepend(img);
  });
  if (window.ART) art();
  else { const s = document.createElement('script'); s.src = 'art17.js'; s.onload = art; document.head.append(s); }

  const a = $('#title8'), b = $('#plate9');
  const set = (v, from) => { [a, b].forEach((i) => { if (i !== from) i.value = v; }); document.title = v || 'Nightwriter'; try { localStorage.setItem('nightwriter-title', v); } catch (e) { /* blocked */ } };
  a.maxLength = b.maxLength = 30;
  [a, b].forEach((i) => i.addEventListener('input', () => set(i.value, i)));
  set(a.value);

  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'full16'; btn.textContent = '⛶'; btn.title = 'Full screen: F (Ctrl+Shift+F while writing). Leave with Esc or this button.'; btn.setAttribute('aria-label', 'Full screen');
  btn.addEventListener('click', () => { full(); btn.blur(); });
  $('.topbar').append(btn);
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.altKey || e.repeat || document.fullscreenElement) return; // F only enters; Esc or the button leaves
    const writing = e.target.closest?.('input, textarea, [contenteditable="true"]');
    if ((e.ctrlKey && e.shiftKey) || (!writing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); e.stopImmediatePropagation(); full(); }
  }, true);
})();

/* crisp lettering over the traced keys and plates */
(() => {
  const caps = [...'1234567890QWERTYUIOPASDFGHJKL;', 'SHIFT', ...'ZXCVBNM,.', 'SHIFT'];
  [...document.querySelectorAll('#keyboard button')].forEach((k, i) => { if (caps[i] && parseFloat(k.style.width) === 34) k.dataset.cap = caps[i]; else if (parseFloat(k.style.width) === 70) k.dataset.word = 'RETURN'; });
  const all = [...document.querySelectorAll('#keyboard button')];
  all.filter((k) => k.dataset.cap).slice(0, 10).forEach((k, i) => { k.style.left = ((539 + 29.7 * i - 91) * 1.2382 - 17) + 'px'; });
  all.filter((k) => k.dataset.word).forEach((k) => { k.style.left = (parseFloat(k.style.left) - 9) + 'px'; });
  [['WORDS', 408], ['LETTERS', 988], ['SHIFT', 875]].forEach(([t, x]) => { const e = document.createElement('b'); e.className = 'lab16'; e.textContent = t; e.style.left = x + 'px'; if (t === 'SHIFT') { e.style.top = '766px'; e.style.width = '34px'; e.style.left = '890px'; } document.querySelector('#type12').append(e); });
})();

/* v17: the power cord belongs to the lamp, so it moves with it */
(() => {
  const c = document.createElement('div');
  c.id = 'cord14';
  c.innerHTML = '<svg width="230" height="70" viewBox="0 0 230 70" fill="none"><path d="M205 14C175 34 160 20 120 30S40 52 0 40" stroke="#120a05" stroke-width="5" stroke-linecap="round"/><path d="M205 13C175 33 160 19 120 29S40 51 0 39" stroke="#6b4a2a" stroke-width="1.2"/></svg>';
  c.style.cssText = 'position:absolute;left:0;top:500px;pointer-events:none';
  document.querySelector('#lamp12').prepend(c);
})();

/* v18: lamp and globe as true 3D objects that turn a little as they move */
(() => {
  const $ = (s) => document.querySelector(s);
  const build = () => {
    const T = window.THREE, gl = new T.WebGLRenderer({ alpha: true, antialias: true });
    const tex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return new T.CanvasTexture(c); };
    const room = tex(512, 256, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#6a4528'); g.addColorStop(0.55, '#2e180a'); g.addColorStop(1, '#5a3014'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
      [[150, 70, 46, '#fff3d0'], [390, 90, 30, '#ffc87a'], [40, 120, 20, '#ffe0a8']].forEach(([a, b, r, c]) => { const s = x.createRadialGradient(a, b, 0, a, b, r); s.addColorStop(0, c); s.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = s; x.fillRect(a - r, b - r, 2 * r, 2 * r); });
    });
    room.mapping = T.EquirectangularReflectionMapping;
    const env = new T.PMREMGenerator(gl).fromEquirectangular(room).texture;
    const mat = (color, metalness, roughness, extra = {}) => new T.MeshStandardMaterial({ color, metalness, roughness, envMap: env, side: T.DoubleSide, ...extra });
    const brass = mat(0xd4a650, 1, 0.24), wood = mat(0x5a2a10, 0.15, 0.28);
    const add = (p, geo, m, y = 0) => { const o = new T.Mesh(geo, m); o.position.y = y; p.add(o); return o; };
    const turned = (p, pts, m) => add(p, new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 80), m);
    const view = (group, left, top, w, h) => {
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      c.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${w}px;height:${h}px;pointer-events:none!important`;
      $(group).append(c);
      const scene = new T.Scene(), model = new T.Group(), cam = new T.PerspectiveCamera(2 * Math.atan(h / 2 / 1200) * 180 / Math.PI, w / h, 100, 3000);
      cam.position.set(0, 150, 1190); cam.lookAt(0, 0, 0);
      scene.add(model, new T.HemisphereLight(0xffead0, 0x1a0c04, 0.55));
      const key = new T.DirectionalLight(0xffdca8, 0.9); key.position.set(-1, 1.3, 1.2); scene.add(key);
      const ctx = c.getContext('2d');
      return { model, turn: () => { const x = parseFloat($(group).style.translate) || 0; return (720 - (left + w / 2 + x)) / 1440 * 1.1; }, draw: () => { gl.setSize(w * 2, h * 2, false); gl.render(scene, cam); ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(gl.domElement, 0, 0); } };
    };

    /* lamp: the original painted shade wrapped round a real scalloped form */
    const lamp = view('#lamp12', 60, 245, 266, 290), art = document.createElement('canvas');
    art.width = 1440; art.height = 900;
    const painted = new T.CanvasTexture(art);
    const shade = mat(0x8f8270, 0, 0.85, { map: painted, emissive: 0xffffff, emissiveMap: painted, emissiveIntensity: 0.55, envMapIntensity: 0.2 });
    const scallop = (a) => Math.pow(Math.abs(Math.sin(a * 3)), 0.55);
    const geo = new T.LatheGeometry([[95, 0], [86, 12], [72, 34], [62, 60], [52, 90], [36, 107]].map(([r, y]) => new T.Vector2(r, y)), 144);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i); const a = Math.atan2(p.getX(i), p.getZ(i));
      if (y < 30) y -= scallop(a) * 17 * (30 - y) / 30;
      p.setY(i, y);
      uv.setXY(i, (193 + p.getX(i) * 0.94) / 1440, 1 - (390 - (y * 0.95 + 2)) / 900);
    }
    geo.computeVertexNormals(); add(lamp.model, geo, shade);
    const rim = (a, dy = 0) => new T.Vector3(Math.sin(a) * 96, dy - scallop(a) * 17, Math.cos(a) * 96);
    add(lamp.model, new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 145 }, (_, i) => rim(i / 144 * Math.PI * 2))), 288, 4, 10), mat(0x641622, 0.1, 0.55));
    const thread = new T.CylinderGeometry(0.8, 0.55, 23, 5); thread.translate(0, -11.5, 0);
    const silk = mat(0xe9cf98, 0.2, 0.45, { emissive: 0x5a3a12 });
    const fringe = Array.from({ length: 230 }, (_, i) => { const o = add(lamp.model, thread, silk); o.position.copy(rim(i / 230 * Math.PI * 2, -3)); return o; });
    const ring = add(lamp.model, new T.TorusGeometry(36, 3, 12, 60), brass, 107); ring.rotation.x = Math.PI / 2;
    add(lamp.model, new T.SphereGeometry(7, 24, 18), brass, 119);
    turned(lamp.model, [[0, -132], [45, -132], [46, -123], [39, -118], [41, -114], [24, -106], [13, -99], [9, -90], [12, -82], [20, -72], [17, -62], [8, -55], [6, -40], [11, -34], [5, -28], [5, 60], [0, 62]], brass);

    /* globe */
    const globe = view('#globe12', 1112, 215, 250, 300), axis = new T.Group();
    axis.position.y = 24; axis.rotation.z = -0.36; globe.model.add(axis);
    const earthMat = mat(0x3a6172, 0.1, 0.38, { envMapIntensity: 0.55 });
    const earth = add(axis, new T.SphereGeometry(82, 96, 72), earthMat);
    const mer = add(axis, new T.TorusGeometry(91, 4, 16, 100, Math.PI * 1.1), brass); mer.rotation.z = -Math.PI * 0.55;
    [-91, 91].forEach((y) => add(axis, new T.SphereGeometry(6, 20, 14), brass, y));
    turned(globe.model, [[0, -140], [56, -140], [58, -131], [46, -127], [48, -122], [26, -114], [12, -103], [9, -92], [17, -82], [8, -73], [6, -66], [0, -64]], wood);
    const base = add(globe.model, new T.TorusGeometry(52, 2.5, 10, 70), brass, -131); base.rotation.x = Math.PI / 2;
    const map = new Image();
    let ready = false;
    map.onload = () => {
      earthMat.map = tex(1024, 512, (x) => {
        x.filter = 'sepia(.45) saturate(.95) contrast(1.08)'; x.drawImage(map, 0, 0, 1024, 512); x.filter = 'none';
        for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(60,35,10,.07)' : 'rgba(255,240,200,.06)'; x.fillRect(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 5, 1 + Math.random() * 3); }
        x.strokeStyle = 'rgba(250,232,190,.22)';
        for (let i = 0; i <= 1024; i += 1024 / 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); }
        for (let j = 0; j <= 512; j += 512 / 12) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); }
      });
      earthMat.color.set(0xffffff); earthMat.needsUpdate = true; ready = true;
    };
    map.src = 'earth.svg';

    const sheet = new Image();
    sheet.onload = () => { art.getContext('2d').drawImage(sheet, 0, 0, 1440, 900); painted.needsUpdate = true; };
    sheet.src = URL.createObjectURL(new Blob([ART.desk], { type: 'image/svg+xml' }));

    const style = document.createElement('style');
    style.textContent = `#lamp12 .spr12,.fringe,#globe12 .spr12{display:none!important}#globe{opacity:0!important}
      #globe12::after,#lamp12::after{content:'';position:absolute;z-index:-1;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(0,0,0,.35) 55%,transparent)}
      #globe12::after{left:1160px;top:492px;width:190px;height:34px}#lamp12::after{left:120px;top:502px;width:165px;height:32px}
      #lamp12::before{content:'';position:absolute;z-index:-1;left:33px;top:190px;width:320px;height:340px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,190,90,.3),rgba(255,170,70,.1) 55%,transparent)}
      #world.lamps-off #lamp12::before{display:none}
      #radio12,#clock12,#frame12,#type12{filter:drop-shadow(7px 11px 9px rgba(0,0,0,.6))}`;
    document.head.append(style);

    let last = '', n = 0;
    const tick = (now) => {
      if (n++ % 2 === 0) {
        const t = now / 1000, lit = !$('#world').classList.contains('lamps-off');
        const gust = lit ? 0.7 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.53 + 2) : 0;
        fringe.forEach((s, i) => { s.rotation.z = gust * (0.34 * Math.sin(t * 4.2 - s.position.x * 0.03) + 0.13 * Math.sin(t * 7.7 + i * 1.7)); });
        shade.emissiveIntensity = lit ? 0.55 : 0.08;
        lamp.model.rotation.y = lamp.turn(); lamp.draw();
        const m = /3d\((-?[\d.]+)px/.exec($('#globeMap').style.transform), spin = m ? +m[1] / 170 * Math.PI * 2 : 0;
        const key = [spin, globe.turn(), ready].join();
        if (key !== last) { last = key; earth.rotation.y = spin; globe.model.rotation.y = globe.turn(); globe.draw(); }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const lib = document.createElement('script');
  lib.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  lib.onload = () => { const wait = () => (window.ART && $('#lamp12') ? build() : setTimeout(wait, 100)); wait(); };
  document.head.append(lib);
})();
