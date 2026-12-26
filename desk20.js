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

/* v19: ink per letter, paper styles, book covers */
(() => {
  const $ = (s) => document.querySelector(s);
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const btn = (label, fn, cls) => { const b = mk('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const INKS = { Black: '#24201c', Blue: '#1d3f7a', Sepia: '#6b421c', Red: '#8c1f1b', Green: '#22563a' }, HEX = Object.values(INKS);
  const inkNow = () => { let n; try { n = localStorage.getItem('nightwriter-ink'); } catch (e) { n = null; } return Math.max(0, Object.keys(INKS).indexOf(n)); };

  /* one digit of colour for every letter */
  const inks = read('nightwriter-inks');
  const coloured = (box, text, map = '') => {
    box.textContent = '';
    for (let i = 0, j = 1; i < text.length; i = j++) {
      while (j < text.length && map[j] === map[i]) j++;
      const s = mk('span', '', text.slice(i, j)); s.style.color = HEX[+map[i] || 0]; box.append(s);
    }
  };
  const ta = $('#paperText'), layer = mk('div'), no = () => $('#paperFileNo').textContent;
  layer.id = 'ink19'; ta.after(layer);
  let file = null, text = '', map = '';
  const sync = () => {
    const v = ta.value, f = no();
    if (f !== file) { file = f; text = v; map = (inks[f] || '').slice(0, v.length).padEnd(v.length, String(inkNow())); coloured(layer, v, map); }
    else if (v !== text) {
      let a = 0, z = 0;
      while (a < v.length && a < text.length && v[a] === text[a]) a++;
      while (z < v.length - a && z < text.length - a && v[v.length - 1 - z] === text[text.length - 1 - z]) z++;
      map = map.slice(0, a) + String(inkNow()).repeat(v.length - a - z) + map.slice(map.length - z);
      text = v; inks[f] = map; write('nightwriter-inks', inks); coloured(layer, v, map);
    }
    const c = getComputedStyle(ta);
    ['font', 'letterSpacing', 'lineHeight', 'padding', 'textAlign', 'textIndent', 'wordSpacing'].forEach((p) => { layer.style[p] = c[p]; });
    Object.assign(layer.style, { left: ta.offsetLeft + 'px', top: ta.offsetTop + 'px', width: ta.clientWidth + 'px', height: ta.clientHeight + 'px' });
    layer.scrollTop = ta.scrollTop;
    ta.style.caretColor = HEX[inkNow()];
    requestAnimationFrame(sync);
  };
  requestAnimationFrame(sync);

  /* paper styles */
  const art = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='640' height='420' viewBox='0 0 640 420' preserveAspectRatio='none'>${body}</svg>`)}")`;
  const G = (body, o = 1) => `<g opacity='${o}'>${body}</g>`;
  const P = (d, f = 'none', c = 'none', w = 1.5) => `<path d='${d}' fill='${f}' stroke='${c}' stroke-width='${w}' stroke-linecap='round'/>`;
  const C = (x, y, r, f, c = 'none', w = 1) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${f}' stroke='${c}' stroke-width='${w}'/>`;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const frame = (c, gap = 6) => P('M14 12h612v396H14z', 'none', c, 2.5) + P(`M${14 + gap} ${12 + gap}h${612 - 2 * gap}v${396 - 2 * gap}H${14 + gap}z`, 'none', c, 1);
  const corners = (body) => ['', 'translate(640) scale(-1 1)', 'translate(0 420) scale(1 -1)', 'translate(640 420) scale(-1 -1)'].map((t) => `<g transform='${t}'>${body}</g>`).join('');
  const curl = (c) => corners(P('M22 92C22 40 40 22 92 22M30 74q4-40 44-44M34 56q14 2 12-12q-10-6-12 12M58 30q0 14 12 12q4-12-12-12', 'none', c, 2));
  const flower = (x, y, k, c) => `<g transform='translate(${x} ${y}) scale(${k})'>${many(6, (i) => `<ellipse cx='0' cy='-11' rx='7' ry='12' fill='${c}' opacity='.75' transform='rotate(${i * 60})'/>`)}${C(0, 0, 5, '#e8b84a')}</g>`;
  const leaf = (x, y, a, c = '#5d7a3e') => `<path transform='translate(${x} ${y}) rotate(${a})' d='M0 0q14-14 32 0q-18 14-32 0z' fill='${c}' opacity='.7'/>`;
  const vine = (c) => P('M26 400C40 300 14 220 34 120S30 50 70 24', 'none', '#5d7a3e', 2) + many(8, (i) => leaf(30 + (i % 2) * 4, 70 + i * 42, i % 2 ? -30 : 210)) + flower(44, 40, 1.3, c) + flower(30, 380, 1, c);
  const stars = (c, n = 34) => many(n, (i) => C(i % 2 ? 12 + (i * 47) % 616 : (i % 4 ? 610 : 12) + (i * 7) % 20, i % 2 ? (i % 4 === 1 ? 10 + (i * 5) % 24 : 386 + (i * 11) % 26) : 20 + (i * 37) % 380, 1 + (i % 3) * 0.7, c));
  const lines = (c, gap) => `repeating-linear-gradient(transparent 0 ${gap - 1}px, ${c} ${gap - 1}px ${gap}px)`;
  const full = (body) => `${art(body)} 0 0/100% 100% no-repeat`;
  const grain = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='f'><feTurbulence baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .2 0'/></filter><rect width='100%' height='100%' filter='url(#f)'/></svg>")}")`;
  const age = 'radial-gradient(ellipse at center,transparent 58%,rgba(110,70,30,.32))';
  const sheet = (body, base, extra = '') => [grain, full(body), extra, age, base].filter(Boolean).join(',');
  const PAPERS = {
    Classic: sheet(P('M40 76h560', 'none', '#8a6a3a', 1), 'linear-gradient(150deg,#ede2c9,#d2bf9b)', lines('rgba(110,80,45,.22)', 27)),
    Parchment: sheet(P('M0 0h40q-6 20-20 18T0 44zM640 420h-52q10-26 28-20t24-30zM640 0v30q-22-2-30-30z', '#7a4a1e') + C(520, 330, 46, 'rgba(120,75,30,.16)') + C(120, 90, 30, 'rgba(120,75,30,.12)'), 'radial-gradient(circle,#f1dca8 35%,#bd9256)'),
    Gilded: sheet(frame('#a87c22', 8) + curl('#a87c22'), 'linear-gradient(150deg,#fbf3dc,#ecdcae)'),
    Horror: sheet(P('M0 0h190q-22 16-34 10v44q-6 12-12 0V20q-28 6-42 0v70q-8 14-14 0V24Q48 34 34 24v34q-6 10-10 0L0 30z', '#6e0d0d') + C(588, 372, 24, '#6e0d0d') + C(556, 394, 8, '#6e0d0d') + C(614, 336, 5, '#6e0d0d') + P('M640 40L560 70l20 8l-44 26M640 130l-42-18M0 330l60 14l-18 12l40 20', 'none', '#222', 1.2), 'radial-gradient(circle,#ddd8ca 38%,#857d70)'),
    Gothic: sheet(frame('#2b2230', 9) + corners(P('M22 120V60Q22 22 60 22h60M34 96Q34 34 96 34M46 46a14 14 0 1 0 .1 0', 'none', '#2b2230', 2.5)), 'linear-gradient(#e4dde2,#bfb4bc)'),
    Poetry: sheet(vine('#b4565f') + G(vine('#b4565f'), 0.9).replace("<g opacity='0.9'>", "<g transform='translate(640 420) rotate(180)'>"), 'linear-gradient(160deg,#fcf2ec,#ecd5ce)'),
    Romance: sheet(flower(596, 40, 2, '#c2415c') + flower(556, 26, 1.2, '#d8708a') + flower(614, 80, 1.1, '#d8708a') + leaf(540, 46, 150) + leaf(606, 104, 70) + P('M54 396c-34-24-28-50-9-45q9 2 9 14q0-12 9-14c19-5 25 21-9 45zM96 404c-20-14-16-30-5-27q5 1 5 8q0-7 5-8c11-3 15 13-5 27z', '#c2415c') + frame('#d59aa4'), 'linear-gradient(150deg,#fef3f0,#f2d0cc)'),
    Botanical: sheet(vine('#e0a33c') + many(9, (i) => leaf(590 + (i % 2) * 8, 190 + i * 24, i % 2 ? -40 : 220, '#4d6b38')) + P('M598 410q-10-120 14-230', 'none', '#4d6b38', 2), 'linear-gradient(#f4f1df,#dfe0c4)'),
    Celestial: sheet(stars('#8a6a22') + P('M596 28a28 28 0 1 0 20 46a23 23 0 0 1-20-46z', '#b8902e') + frame('#8a7a4a'), 'linear-gradient(160deg,#eef0f7,#cfd3e6)'),
    Fantasy: sheet(frame('#9a7424', 8) + curl('#9a7424') + P('M430 408l40-52l22 26l34-48l48 74z', 'rgba(100,80,40,.28)') + P('M80 408v-50h10v-14h8v14h12v-28l10-14l10 14v28h12v-14h8v14h10v50z', 'rgba(100,80,40,.28)'), 'radial-gradient(circle,#f5e5b4 32%,#c7a259)'),
    Mystery: sheet(C(566, 346, 34, 'none', '#444', 9) + P('M590 372l34 34', 'none', '#444', 11) + many(5, (i) => `<ellipse cx='${36 + (i % 2) * 18}' cy='${390 - i * 26}' rx='6' ry='10' fill='#555' opacity='.5'/>`) + P('M520 22h96v30h-96z', 'none', '#8c1f1b', 2.5) + `<text x='568' y='43' text-anchor='middle' font-family='Courier' font-size='17' font-weight='bold' fill='#8c1f1b'>CASE FILE</text>`, 'linear-gradient(150deg,#ded8c6,#b8b09a)', lines('rgba(40,50,60,.2)', 27)),
    'Sci-Fi': sheet(frame('#1f6f86') + stars('#1f6f86', 20) + C(580, 60, 26, '#6fb4c2') + `<ellipse cx='580' cy='60' rx='48' ry='11' fill='none' stroke='#1f6f86' stroke-width='2'/>` + P('M20 382h96l18-18h90M20 396h60l10-10h70M620 390h-80l-16 16h-60', 'none', '#1f6f86') + C(224, 364, 4, '#1f6f86'), 'linear-gradient(150deg,#e8f5f6,#bfdbe2)'),
    Research: sheet(P('M58 0V420', 'none', '#c0453c', 2) + C(586, 46, 6, '#33627a') + `<g fill='none' stroke='#33627a' stroke-width='1.5' opacity='.7'>${many(3, (i) => `<ellipse cx='586' cy='46' rx='30' ry='10' transform='rotate(${i * 60} 586 46)'/>`)}</g>`, '#eef3ef', 'linear-gradient(90deg,rgba(50,100,150,.16) 1px,transparent 1px) 0 0/22px 22px,linear-gradient(rgba(50,100,150,.16) 1px,transparent 1px) 0 0/22px 22px'),
    Journal: sheet(many(9, (i) => C(18, 30 + i * 45, 7, '#4a2a12')) + C(556, 66, 34, 'none', 'rgba(120,70,20,.3)', 5) + P('M560 372l52-20l-8 26z', 'rgba(120,70,20,.3)'), 'linear-gradient(#f1e2ba,#dfc68d)', lines('rgba(70,100,130,.3)', 27)),
    Diary: sheet(P('M52 0V420M58 0V420', 'none', '#d98a96') + P('M586 0v92l-14-14l-14 14V0z', '#a5283c') + flower(600, 380, 1.2, '#7a9ac4'), 'linear-gradient(#fffaf0,#f3e7d2)', lines('rgba(120,150,190,.35)', 27)),
    Letter: sheet(frame('#8a6a3a') + C(576, 360, 26, '#8c1f1b') + C(576, 360, 17, 'none', '#d8a09a', 2) + P('M566 380l-12 30l14-6l6 12l8-32', '#8c1f1b') + P('M520 26h90v62h-90z', 'none', '#8a6a3a') + P('M530 40q20-10 40 0t30 0M530 54q20-10 40 0t30 0', 'none', '#8a6a3a'), 'linear-gradient(150deg,#f8efd7,#e1cd9f)'),
    Newspaper: sheet(P('M24 18h592M24 24h592M24 396h592M24 402h592', 'none', '#222', 2) + `<g font-family='Georgia' font-size='11' fill='#222'><text x='26' y='13'>THE NIGHTWRITER GAZETTE</text><text x='612' y='13' text-anchor='end'>LATE EDITION</text></g>`, 'linear-gradient(#e6e4da,#cbc8bb)'),
    Screenplay: sheet(C(26, 60, 8, '#777') + C(26, 210, 8, '#777') + C(26, 360, 8, '#777') + P('M540 30h80v46h-80zM540 30l8-16h80l-8 16', 'none', '#333', 2) + P('M556 30l8-16M580 30l8-16M604 30l8-16', 'none', '#333', 5), 'linear-gradient(#fcfbf7,#e9e6dd)'),
    Music: sheet(many(2, (k) => many(5, (i) => P(`M24 ${20 + k * 368 + i * 7}H616`, 'none', '#555', 0.8))) + `<g font-size='30' fill='#333'><text x='40' y='48'>𝄞</text><text x='40' y='414'>𝄢</text><text x='560' y='44'>♫</text></g>`, 'linear-gradient(#fbf6e8,#ebe0c4)'),
    Sakura: sheet(P('M640 20C560 40 520 20 470 60M560 36q-6 30-36 44', 'none', '#5a3a2e', 4) + flower(470, 60, 1, '#f19ab0') + flower(524, 80, 0.8, '#f4b4c4') + flower(560, 34, 1.2, '#f19ab0') + flower(610, 30, 0.8, '#f4b4c4') + many(9, (i) => `<ellipse cx='${30 + (i * 67) % 250}' cy='${360 + (i * 17) % 50}' rx='6' ry='3.5' fill='#f19ab0' transform='rotate(${i * 40} ${30 + (i * 67) % 250} ${360 + (i * 17) % 50})'/>`), 'linear-gradient(160deg,#fbf7f0,#eee3da)'),
    Travel: sheet(C(560, 344, 46, 'none', '#7a5a2a', 1.5) + P('M560 288l9 47l47 9l-47 9l-9 47l-9-47l-47-9l47-9z', 'rgba(122,90,42,.45)') + `<path d='M10 396q120-60 240-10t250-40' fill='none' stroke='#7a5a2a' stroke-width='2' stroke-dasharray='7 8'/>` + C(58, 46, 26, 'none', '#8c1f1b', 3) + C(58, 46, 18, 'none', '#8c1f1b'), 'linear-gradient(150deg,#f0dfb6,#d2b577)')
  };
  const slug = (k) => 'pk-' + k.toLowerCase().replace(/[^a-z]/g, '');
  const papers = read('nightwriter-papers');
  let lastPaper = 'Classic', shown = '';
  const applyPaper = () => {
    const f = no();
    if (!papers[f]) { papers[f] = lastPaper; write('nightwriter-papers', papers); }
    lastPaper = papers[f];
    const p = $('#paper');
    p.classList.remove(shown || 'x'); shown = slug(PAPERS[lastPaper] ? lastPaper : 'Classic'); p.classList.add(shown);
  };
  new MutationObserver(applyPaper).observe($('#paperFileNo'), { childList: true });

  /* book covers */
  const esc = (s) => s.replace(/[&<>'"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const wrap = (t, n, max) => { const rows = []; t.split(/\s+/).filter(Boolean).forEach((w) => { w = w.slice(0, n); const i = rows.length - 1; if (i >= 0 && (rows[i] + ' ' + w).length <= n) rows[i] += ' ' + w; else rows.push(w); }); return rows.slice(0, max); };
  const R = (x, y, w, h, f) => `<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${f}'/>`;
  const S = (n, c) => many(n, (i) => C(10 + (i * 71) % 182, 8 + (i * 43) % 170, 0.5 + (i % 3) * 0.5, c));
  const E = (x, y, rx, ry, f) => `<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}' fill='${f}'/>`;
  /* [sky top, sky bottom, lettering, genre line, scene] */
  const COVERS = {
    Classic: ['#8a4a20', '#3c1a0a', '#f0cd7a', 'A NOVEL', P('M22 18h160v244H22zM28 24h148v232H28z', 'none', '#e0b866') + P('M62 190q40-34 80 0q-40 34-80 0zM82 190q20-16 40 0q-20 16-40 0zM102 150v80M60 232h84', 'none', '#e0b866', 2)],
    Horror: ['#3a0c10', '#070304', '#ff6a55', 'A TALE OF DREAD', C(142, 132, 34, '#c8362c') + P('M44 280V186l26-24v-22h9v14l23-22l52 48v100z', '#000') + R(70, 196, 12, 18, '#f7b733') + R(120, 206, 12, 18, '#f7b733') + P('M20 280q14-60 6-104m0 40l-16-18m16 2l18-24M36 112q8-8 14 0q6-8 14 0M150 92q6-6 11 0q5-6 11 0', 'none', '#000', 4)],
    Poetry: ['#f2c9b8', '#8e4a5e', '#3d1422', 'COLLECTED VERSES', C(100, 176, 40, '#fbe3c8') + P('M52 262C90 232 118 190 152 116C112 132 82 184 70 240z', '#fff6e8') + P('M50 264C90 224 120 178 150 118', 'none', '#7a3a48', 2) + flower(52, 244, 1.3, '#a8324a') + flower(150, 232, 1, '#c2566a') + leaf(130, 250, -30)],
    Romance: ['#ffb08a', '#6e1638', '#fff0e6', 'A LOVE STORY', C(100, 190, 44, '#ffd28a') + R(0, 214, 200, 66, '#4a0e28') + P('M22 232h60M118 244h64M60 260h80', 'none', '#ffb08a') + C(84, 172, 9, '#22040f') + P('M74 214q0-32 12-30q10 2 8 30z', '#22040f') + C(112, 168, 9, '#22040f') + P('M104 214q-2-30 10-34q14 4 14 34z', '#22040f') + P('M98 130c-20-14-16-30-5-26q5 2 5 8q0-6 5-8c11-4 15 12-5 26z', '#ffdede')],
    Fantasy: ['#3b2a78', '#0d3b33', '#ffd978', 'BOOK OF REALMS', S(30, '#fff') + C(148, 124, 24, '#ffe9b0') + P('M0 280l56-96l34 52l30-38l80 82z', '#0a2420') + P('M70 236v-58h9v-18l8-14l8 14v18h10v-34l10-18l10 18v34h9v-20h9v78z', '#111c2e') + P('M28 124q22-22 34 4q16-24 40-12q-20 2-26 20q-8-10-18-2q-8-12-30-10z', '#111c2e')],
    Mystery: ['#46505c', '#0e1116', '#f1e2b4', 'A CASE UNSOLVED', P('M100 122a34 34 0 0 1 19 62l12 62H69l12-62a34 34 0 0 1 19-62z', '#f4d27a') + C(100, 178, 11, '#10141a') + P('M84 246q4-50 16-54q12 4 16 54z', '#10141a') + P('M78 170h44M88 170q0-16 12-16t12 16', '#10141a', '#10141a', 4)],
    'Sci-Fi': ['#071a3a', '#1b0a32', '#8ff4ff', 'BEYOND THE STARS', S(46, '#cfefff') + C(70, 208, 52, '#d9693c') + P('M24 190q46 20 92 4M22 214q48 24 96 2', 'none', '#f0a06a', 5) + `<ellipse cx='70' cy='208' rx='80' ry='16' fill='none' stroke='#8ff4ff' stroke-width='3' transform='rotate(-14 70 208)'/>` + P('M140 170q4-40 28-56q10 28-8 58zM140 170l-12 4l8-18M160 172l4 14l-14-8', '#e8eef5') + C(156, 140, 6, '#2b6a8a') + P('M140 180l-14 24', 'none', '#ffb347', 6)],
    Travel: ['#8ec9d8', '#e9b96a', '#27354a', 'FIELD NOTES ABROAD', C(150, 110, 18, '#fff2c0') + E(76, 144, 34, 38, '#b8432f') + P('M76 106q-20 38 0 76q20-38 0-76', '#f2d27a') + P('M50 164l18 30M102 164l-18 30', 'none', '#5a3a20') + R(68, 194, 16, 12, '#5a3a20') + P('M0 280l60-66l32 30l40-48l68 70v14z', '#5c6b3c') + P('M0 280l90-34l110 34z', '#38482a')],
    Research: ['#eef2ec', '#c3d4d0', '#123a46', 'A STUDY', P('M20 250h160M20 250V140', 'none', '#123a46', 2) + R(34, 214, 18, 36, '#2f7f95') + R(64, 190, 18, 60, '#2f7f95') + R(94, 204, 18, 46, '#2f7f95') + R(124, 164, 18, 86, '#2f7f95') + P('M34 200l39-32l30 12l44-42', 'none', '#c0453c', 3) + C(147, 138, 5, '#c0453c')],
    Journal: ['#a87b48', '#5a3a1c', '#fbe8c0', 'PERSONAL JOURNAL', P('M14 8h172v264H14z', 'none', '#fbe8c0', 0.8) + R(144, 0, 18, 280, '#2c1a0a') + R(138, 154, 30, 26, '#c9a15a') + R(145, 160, 16, 14, '#2c1a0a') + C(72, 200, 34, 'none', '#fbe8c0', 2) + P('M72 160l8 32l32 8l-32 8l-8 32l-8-32l-32-8l32-8z', '#fbe8c0')],
    Midnight: ['#1a2f66', '#050a1c', '#e8d08a', 'NIGHT STORIES', S(40, '#fff') + P('M128 92a40 40 0 1 0 30 66a32 32 0 0 1-30-66z', '#f4e3a6') + R(0, 222, 200, 58, '#081230') + P('M20 236h50M90 250h90M36 264h70', 'none', '#6d84c0') + P('M60 222q30 14 66 0zM92 222v-48l30 40z', '#000')],
    Children: ['#7fd0f0', '#ffe08a', '#7a2a0c', 'A STORY FOR LITTLE ONES', C(160, 120, 20, '#ffcf3a') + E(44, 130, 30, 13, '#fff') + E(62, 124, 20, 14, '#fff') + P('M0 280v-60q50-40 100 0t100-6v66z', '#63b85a') + C(100, 214, 26, '#e8894a') + C(78, 192, 11, '#e8894a') + C(122, 192, 11, '#e8894a') + C(91, 210, 3.5, '#222') + C(109, 210, 3.5, '#222') + P('M90 224q10 9 20 0', 'none', '#222', 2)]
  };
  let serial = 0;
  const cover = (name, title, back, blurb = '') => {
    const id = 'cv' + serial++, custom = name && name.startsWith('data:');
    const [a, z, ink, genre, scene] = COVERS[name] || COVERS.Classic;
    const text = (y, size, t, extra = '') => `<text x='100' y='${y}' font-size='${size}' ${extra}>${esc(t)}</text>`;
    const art2 = custom ? `<image href='${name}' width='200' height='280' preserveAspectRatio='xMidYMid slice'/>` : R(0, 0, 200, 280, `url(#${id})`) + (back ? G(scene, 0.18) : scene);
    const words = back
      ? R(20, 34, 160, 190, 'rgba(0,0,0,.55)') + `<g fill='#f6ead0'>${text(58, 11, title.slice(0, 26), "font-weight='bold'")}${wrap(blurb, 27, 9).map((r, i) => text(82 + i * 15, 9, r, "font-style='italic'")).join('')}${text(216, 8, '— NIGHTWRITER PRESS —')}</g>`
      : (custom ? R(0, 18, 200, 92, 'rgba(0,0,0,.5)') : '') + `<g fill='${custom ? '#fff4d8' : ink}'>${wrap(title, 13, 3).map((r, i) => text(42 + i * 22, 19, r, "font-weight='bold'")).join('')}${text(104, 7.5, genre, "letter-spacing='2'")}</g>`;
    return `<svg viewBox='0 0 200 280'><defs><linearGradient id='${id}' x2='0' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${z}'/></linearGradient><clipPath id='${id}c'><rect width='200' height='280' rx='7'/></clipPath></defs><g clip-path='url(#${id}c)' font-family='Georgia' text-anchor='middle'>${art2}${words}${R(back ? 188 : 0, 0, 12, 280, 'rgba(0,0,0,.35)')}${R(back ? 186 : 12, 0, 2, 280, 'rgba(255,255,255,.18)')}</g></svg>`;
  };
  const shrink = (f, done) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'), k = Math.max(400 / img.width, 560 / img.height); c.width = 400; c.height = 560; c.getContext('2d').drawImage(img, (400 - img.width * k) / 2, (560 - img.height * k) / 2, img.width * k, img.height * k); done(c.toDataURL('image/jpeg', 0.8)); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  };
  const covers = read('nightwriter-covers'), modal = mk('div'); modal.id = 'lib19'; modal.hidden = true; document.body.append(modal);
  let keys = null;
  const close = () => { modal.hidden = true; keys = null; };
  const show = (title, buttons, ...body) => { const h = mk('header'); h.append(mk('h2', '', title), ...buttons); modal.replaceChildren(h, ...body); modal.hidden = false; keys = null; };
  const projects = () => {
    const titles = read('nightwriter-topics'), m = new Map();
    (read('nightwriter-desk-v2').docs || []).forEach((d) => {
      if (!(d.text || '').trim()) return;
      const name = (titles[d.fileNo] || '').trim() || 'Untitled', key = name.toLowerCase();
      if (!m.has(key)) m.set(key, { key, name, docs: [], done: false });
      const p = m.get(key); p.docs.push(d); if (d.status === 'filed') p.done = true;
    });
    m.forEach((p) => p.docs.sort((a, b) => a.fileNo - b.fileNo));
    return [...m.values()].filter((p) => p.done);
  };
  const look = (p) => {
    if (covers[p.key]) return covers[p.key];
    /* start from the book's own paper style, so the cover suits it */
    const n = papers[p.docs[0].fileNo], twin = { Diary: 'Journal', Gothic: 'Horror', Parchment: 'Classic', Gilded: 'Classic', Celestial: 'Midnight', Botanical: 'Poetry', Sakura: 'Poetry' }[n] || n;
    const f = COVERS[twin] ? twin : 'Classic';
    return { front: f, back: f };
  };
  const picture = (svg, fn, cls) => { const b = btn('', fn, cls); b.innerHTML = svg; return b; };
  const blurbOf = (p) => p.docs[0].text.replace(/\s+/g, ' ').slice(0, 220);

  const chooser = (p, then) => {
    const pick = { ...look(p) }, body = mk('div', 'scroll19'), note = mk('p', 'note20', 'Your choice is saved as soon as you click it.');
    const keep = () => {
      covers[p.key] = { ...pick };
      try { localStorage.setItem('nightwriter-covers', JSON.stringify(covers)); note.textContent = 'Saved ✓'; } catch (e) { note.textContent = 'Could not save: this browser’s storage is full or blocked.'; }
    };
    const draw = () => {
      const top = body.scrollTop;
      body.textContent = '';
      ['front', 'back'].forEach((side) => {
        const row = mk('div', 'row19'), back = side === 'back';
        const names = Object.keys(COVERS);
        if (pick[side].startsWith('data:')) names.unshift(pick[side]);
        names.forEach((n) => { const b = picture(cover(n, p.name, back, blurbOf(p)), () => { pick[side] = n; keep(); draw(); }, pick[side] === n ? 'sel' : ''); b.append(mk('small', '', n.startsWith('data:') ? 'Your picture' : n)); row.append(b); });
        const up = mk('label', 'up20', '+ Use my own picture'), file = mk('input');
        file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        file.addEventListener('change', () => { if (file.files[0]) shrink(file.files[0], (url) => { pick[side] = url; keep(); draw(); }); });
        up.append(file); row.append(up);
        body.append(mk('h3', '', back ? 'Back cover' : 'Front cover'), row);
      });
      body.scrollTop = top;
    };
    draw();
    show('Choose covers · ' + p.name, [btn('Done', () => { keep(); then(); })], note, body);
  };
  const shelf = () => {
    const grid = mk('div', 'scroll19 shelf19');
    projects().forEach((p) => {
      const item = mk('div');
      item.append(picture(cover(look(p).front, p.name), () => reader(p), 'book19'), mk('small', '', p.docs.length + (p.docs.length > 1 ? ' pages' : ' page')), btn('Change covers', () => chooser(p, shelf), 'link19'));
      grid.append(item);
    });
    if (!grid.children.length) grid.append(mk('p', '', 'No finished projects yet. Give a page a topic title, then stamp it with “Complete page”.'));
    show('Finished Projects', [btn('Manage pages', () => { close(); $('#archiveBtn').click(); }), btn('Close', close)], grid);
  };
  const reader = (p) => {
    const last = Math.ceil(p.docs.length / 2), stage = mk('div', 'stage19'), info = mk('span'), nav = mk('nav');
    let at = -1;
    const leaf = (i, side) => {
      const d = p.docs[i], e = mk('article', 'pg11 ' + side + (d ? ' ' + slug(papers[d.fileNo] || 'Classic') : ''));
      if (d) { const t = mk('div', 'txt11'); coloured(t, d.text, inks[d.fileNo] || ''); e.append(t, mk('footer', '', 'Page ' + (i + 1) + (d.status === 'filed' ? '' : ' · draft'))); }
      return e;
    };
    const draw = () => {
      if (at < 0 || at >= last) stage.replaceChildren(picture(cover(at < 0 ? look(p).front : look(p).back, p.name, at >= last, blurbOf(p)), () => go(at < 0 ? 1 : -1), 'closed19'));
      else { const s = mk('div', 'spread11'); s.append(leaf(at * 2, 'left'), leaf(at * 2 + 1, 'right')); stage.replaceChildren(s); }
      info.textContent = at < 0 ? 'Front cover — click to open' : at >= last ? 'Back cover' : (at + 1) + ' / ' + last;
    };
    const go = (d) => {
      const n = Math.max(-1, Math.min(last, at + d));
      if (n === at) return;
      at = n; draw();
      stage.firstChild.animate([{ transform: `perspective(1800px) rotateY(${d > 0 ? 75 : -75}deg)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'ease-out' });
    };
    let x = null;
    stage.addEventListener('pointerdown', (e) => { x = e.clientX; });
    stage.addEventListener('pointerup', (e) => { if (x === null) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); else if (e.target.closest('.spread11')) go(e.clientX > innerWidth / 2 ? 1 : -1); });
    nav.append(btn('‹ Previous', () => go(-1)), info, btn('Next ›', () => go(1)));
    show(p.name, [btn('All books', shelf), btn('Close', close)], stage, nav);
    keys = go; draw();
  };

  const old = $('#books10'), folder = old.cloneNode(true);
  old.replaceWith(folder);
  folder.addEventListener('click', shelf);
  $('#done10').addEventListener('click', () => setTimeout(() => {
    const titles = read('nightwriter-topics');
    const p = projects().find((q) => !covers[q.key] && q.docs.some((d) => d.status === 'filed' && titles[d.fileNo]));
    if (p) chooser(p, shelf);
  }, 900));
  window.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
    else if (keys && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) keys(e.key === 'ArrowRight' ? 1 : -1);
  }, true);

  const paperButton = btn('Paper style', () => {
    const grid = mk('div', 'scroll19 row19');
    Object.keys(PAPERS).forEach((n) => { const b = btn('', () => { papers[no()] = n; write('nightwriter-papers', papers); applyPaper(); close(); }, n === lastPaper ? 'sel' : ''); const page = mk('i', slug(n)); page.append(mk('b', '', 'Title'), mk('span', '', 'The quick brown fox jumps over the lazy dog, late at night.')); b.append(page, mk('small', '', n)); grid.append(b); });
    show('Choose your paper', [btn('Close', close)], grid);
  });
  paperButton.id = 'paper19';
  $('.topbar').append(paperButton);

  window.addEventListener('beforeprint', () => {
    const body = $('.print-body'), sheet = $('.print-sheet');
    if (body) coloured(body, ta.value, map);
    if (sheet) { sheet.className = 'print-sheet ' + slug(lastPaper); }
  });

  const style = mk('style');
  style.textContent = Object.entries(PAPERS).map(([n, bg]) => `.${slug(n)}{background:${bg}!important}`).join('') + `
    #paperText{color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:none!important}
    #ink19{position:absolute;z-index:4;pointer-events:none;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box}
    #paperText::selection{background:rgba(120,90,40,.25)}
    #paper19{position:absolute;left:1040px;top:10px;height:31px;padding:0 14px;border-radius:16px;border:1px solid #5c3f16;background:linear-gradient(#f0d597,#8c6529);color:#2a1806;font:700 13px Georgia,serif;cursor:pointer;pointer-events:auto}
    #lib19{position:fixed;inset:0;z-index:600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;background:rgba(20,10,4,.95);color:#f0ddb0;font-family:Georgia,serif}
    #lib19[hidden]{display:none}#lib19 header{display:flex;align-items:center;gap:10px;width:min(1000px,94vw)}#lib19 h2{margin:0 auto 0 0;font-size:24px}#lib19 h3{margin:10px 0}
    #lib19 header button,#lib19 nav button{padding:7px 16px;border-radius:18px;border:1px solid #5c3f16;background:linear-gradient(#f0d597,#a77a34);color:#2a1806;font:700 13px Georgia,serif;cursor:pointer}
    #lib19 nav{display:flex;gap:22px;align-items:center}
    .scroll19{width:min(1000px,94vw);max-height:74vh;overflow:auto}
    .row19{display:flex;flex-wrap:wrap;gap:14px}.row19 button{width:112px;padding:5px;border:2px solid transparent;border-radius:10px;background:none;color:inherit;cursor:pointer}.row19 button.sel{border-color:#f0d597}
    .row19 svg{width:100%;display:block}.row19 i{display:block;height:118px;border-radius:5px;margin-bottom:4px;overflow:hidden;font-style:normal;color:#24201c;box-shadow:0 4px 9px #000a}.row19 i b{display:block;margin:20px 0 6px;font:700 13px Georgia,serif}.row19 i span{display:block;padding:0 22px;font:9px/1.5 var(--font-elite)}.row19 button:has(i){width:178px}.up20{width:112px;height:157px;display:grid;place-items:center;text-align:center;border:2px dashed #f0d597;border-radius:10px;cursor:pointer;align-self:flex-start;margin-top:5px}.note20{margin:0;font-size:13px}
    .shelf19{display:flex;flex-wrap:wrap;gap:30px;align-items:flex-start}.shelf19>div{text-align:center;width:180px}.shelf19 small{display:block;margin:6px}
    .book19,.closed19{border:0;background:none;padding:0;cursor:pointer;filter:drop-shadow(8px 12px 10px #000b)}.book19 svg{width:170px;display:block;margin:auto}.book19:hover{translate:0 -6px}
    .link19{background:none;border:0;color:#f0d597;text-decoration:underline;cursor:pointer}
    .stage19{width:min(1000px,94vw);height:min(600px,72vh);display:flex;justify-content:center;align-items:center;touch-action:pan-y;user-select:none}
    .closed19 svg{height:min(590px,70vh);display:block}.stage19 .spread11{width:100%;height:100%}.stage19 .pg11{padding-top:88px}`;
  document.head.append(style);
  applyPaper();
})();
