/* Nightwriter — The Writer's Desk */
(() => {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORAGE_KEY = 'nightwriter-desk-v2';
  const LEGACY_STORAGE_KEY = 'meridian-desk-v1';
  const GOOGLE_USER_KEY = 'nightwriter-google-user';
  const CONFIG = Object.assign({ googleClientId: '' }, window.NIGHTWRITER_CONFIG || {});

  /* ---------- Elements ---------- */
  const world = $('#world');
  const paperText = $('#paperText');
  const paperPlaceholder = $('#paperPlaceholder');
  const paperDate = $('#paperDate');
  const sketchCanvas = $('#sketchCanvas');
  const sketchHint = $('#sketchHint');
  const quoteText = $('#quoteText');
  const quoteAuthor = $('#quoteAuthor');
  const quoteDots = $('#quoteDots');
  const frameBtn = $('#frameBtn');
  const clock = $('#clock');
  const clockTicks = $('#clockTicks');
  const hourHand = $('#hourHand');
  const minHand = $('#minHand');
  const secHand = $('#secHand');
  const lamp = $('#lamp');
  const globe = $('#globe');
  const globeMap = $('#globeMap');
  const carriage = $('#carriage');
  const returnLever = $('#returnLever');
  const typebasket = $('#typebasket');
  const keyboard = $('#keyboard');
  const wordCount = $('#wordCount');
  const charCount = $('#charCount');
  const radio = $('#radio');
  const radioStation = $('#radioStation');
  const radioKnob = $('#radioKnob');
  const radioNeedle = $('#radioNeedle');
  const journal = $('#journal');
  const inkwell = $('#inkwell');
  const modeType = $('#modeType');
  const modeSketch = $('#modeSketch');
  const soundBtn = $('#soundBtn');
  const soundLabel = $('#soundLabel');
  const pdfBtn = $('#pdfBtn');
  const printBtn = $('#printBtn');
  const paper = $('#paper');
  const paperFileNo = $('#paperFileNo');
  const newDocBtn = $('#newDocBtn');
  const newDocLabel = $('#newDocLabel');
  const archiveBtn = $('#archiveBtn');
  const archiveCount = $('#archiveCount');
  const archiveModal = $('#archiveModal');
  const archiveList = $('#archiveList');
  const archiveClose = $('#archiveClose');
  const archiveNewBtn = $('#archiveNewBtn');
  const archiveTxtBtn = $('#archiveTxtBtn');
  const archiveSyncNote = $('#archiveSyncNote');
  const archiveTotal = $('#archiveTotal');
  const accountBtn = $('#accountBtn');
  const accountLabel = $('#accountLabel');
  const accountAvatar = $('#accountAvatar');
  const accountModal = $('#accountModal');
  const accountClose = $('#accountClose');
  const accountSignedOut = $('#accountSignedOut');
  const accountSignedIn = $('#accountSignedIn');
  const accountSetup = $('#accountSetup');
  const googleBtn = $('#googleBtn');
  const googleBtnLabel = $('#googleBtnLabel');
  const accountAvatarBig = $('#accountAvatarBig');
  const accountName = $('#accountName');
  const accountEmail = $('#accountEmail');
  const accountState = $('#accountState');
  const accountStatusText = $('#accountStatusText');
  const accountSyncBtn = $('#accountSyncBtn');
  const accountSignOutBtn = $('#accountSignOutBtn');
  const accountGuestBtn = $('#accountGuestBtn');
  const notesModal = $('#notesModal');
  const notesText = $('#notesText');
  const notesSaved = $('#notesSaved');
  const notesClose = $('#notesClose');
  const notesCancel = $('#notesCancel');
  const notesInsert = $('#notesInsert');
  const toast = $('#toast');
  const printSheet = $('#printSheet');
  const calMonth = $('#calMonth');
  const calDay = $('#calDay');
  const calWeekday = $('#calWeekday');
  const calYear = $('#calYear');
  const skSize = $('#skSize');
  const skUndo = $('#skUndo');
  const skClear = $('#skClear');
  const paperStateChip = $('#paperState');
  const paperStateNote = $('#paperStateNote');
  const paperStockNote = $('#paperStockNote');
  const paperStockBtn = $('#paperStock');
  const paperStockCount = $('#stockCount');
  const paperStockUnit = $('#stockUnit');
  const lampHint = $('#lampHint');
  const completeDocBtn = $('#completeDocBtn');
  const phLead = paperPlaceholder.querySelector('em');
  const phSub = paperPlaceholder.querySelector('span');

  /* ---------- Constants ---------- */
  const QUOTES = [
    { text: 'Fill your paper with the breathings of your heart.', author: 'William Wordsworth' },
    { text: 'A word after a word after a word is power.', author: 'Margaret Atwood' },
    { text: 'There is nothing to writing. All you do is sit down at a typewriter and bleed.', author: 'Ernest Hemingway' },
    { text: 'The first draft is just you telling yourself the story.', author: 'Terry Pratchett' }
  ];
  const STATIONS = ['off', 'rain', 'study'];
  const STATION_META = [
    { label: 'OFF', needle: '48%', knob: 0 },
    { label: 'RAIN', needle: '28%', knob: -48 },
    { label: 'STUDY', needle: '70%', knob: 48 }
  ];
  const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const BELL_AT = 48;
  const MAX_SHIFT = 56;
  const SKETCH_COLORS = ['#2b2622', '#7a4a2a', '#235243', '#9b2f2f', '#2f4f7a'];
  const SKETCH_SIZES = [1.6, 3.2, 6.2];
  const SKETCH_SIZE_NAMES = ['Small', 'Medium', 'Large'];
  const STOCK_MAX = 24;
  const STOCK_START = 23; // the first sheet is already on the platen

  /* ---------- State ---------- */
  const state = {
    mode: 'type',
    lampOn: false,
    soundOn: true,
    station: 0,
    quoteIndex: 0,
    notes: '',
    tool: 'pen',
    color: '#2b2622',
    size: 1,
    fileCounter: 0,
    stock: STOCK_START
  };

  function validStroke(s) {
    if (!s || typeof s !== 'object') return false;
    if (!['pen', 'pencil', 'eraser'].includes(s.tool)) return false;
    if (!Array.isArray(s.points) || s.points.length < 2 || s.points.length > 6000) return false;
    return typeof s.size === 'number' && isFinite(s.size);
  }

  /* ---------- Documents (the archive) ---------- */
  function migrateStrokes(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(validStroke).slice(-160).map(s => ({
      tool: s.tool,
      color: SKETCH_COLORS.includes(s.color) ? s.color : SKETCH_COLORS[0],
      size: clamp(Number(s.size) || 2, 0.5, 20),
      points: s.points.filter(n => typeof n === 'number' && isFinite(n))
    })).filter(s => s.points.length >= 2);
  }
  function fileNoNum(fileNo) { const n = parseInt(String(fileNo || '').replace(/\D/g, ''), 10); return isFinite(n) ? n : 0; }
  function fileNoLabel(n) { return pad(n, 4); }
  function strokesSignature(list) {
    const s = list || [];
    const last = s.length ? s[s.length - 1] : null;
    return s.length + ':' + (last && last.points ? last.points.length : 0);
  }
  function makeDoc(fileNo, seed = {}) {
    const now = Date.now();
    return {
      id: seed.id || ('doc-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 7)),
      fileNo: fileNoLabel(fileNo),
      title: typeof seed.title === 'string' ? seed.title.slice(0, 90) : '',
      text: typeof seed.text === 'string' ? seed.text.slice(0, 20000) : '',
      strokes: migrateStrokes(seed.strokes),
      status: seed.status === 'filed' ? 'filed' : 'draft',
      completedAt: Number(seed.completedAt) || 0,
      createdAt: Number(seed.createdAt) || now,
      updatedAt: Number(seed.updatedAt) || Number(seed.createdAt) || now,
      _strokeSig: ''
    };
  }
  function sanitizeDoc(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (typeof raw.text !== 'string' && !Array.isArray(raw.strokes)) return null;
    return makeDoc(raw.fileNo || '0001', raw);
  }
  function docHasContent(doc) { return !!(doc && ((doc.text && doc.text.trim()) || (doc.strokes && doc.strokes.length))); }
  function docTitle(doc) {
    if (!doc) return 'Untitled page';
    const first = String(doc.text || '').split('\n').map(l => l.trim()).find(Boolean);
    if (first) return first.length > 54 ? first.slice(0, 52).trimEnd() + '…' : first;
    if (doc.strokes && doc.strokes.length) return 'Sketch page';
    return 'Untitled page';
  }
  function docDateLabel(doc) {
    const d = new Date((doc && doc.createdAt) || Date.now());
    return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }

  let documents = [];
  let activeDoc = null;
  let strokes = [];
  let loadSaved = null;
  let loadLegacy = null;
  try { loadSaved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (err) { loadSaved = null; }
  if (!loadSaved) { try { loadLegacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || 'null'); } catch (err) { loadLegacy = null; } }

  function applyDeskPrefs(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (typeof saved.notes === 'string') state.notes = saved.notes.slice(0, 8000);
    if (saved.mode === 'sketch' || saved.mode === 'type') state.mode = saved.mode;
    if (typeof saved.soundOn === 'boolean') state.soundOn = saved.soundOn;
    if (Number.isInteger(saved.stock)) state.stock = clamp(saved.stock, 0, STOCK_MAX);
    if (Number.isInteger(saved.station)) state.station = clamp(saved.station, 0, 2);
    if (Number.isInteger(saved.quoteIndex)) state.quoteIndex = clamp(saved.quoteIndex, 0, QUOTES.length - 1);
    if (['pen', 'pencil', 'eraser'].includes(saved.sketchTool)) state.tool = saved.sketchTool;
    if (SKETCH_COLORS.includes(saved.sketchColor)) state.color = saved.sketchColor;
    if (Number.isInteger(saved.sketchSize)) state.size = clamp(saved.sketchSize, 0, 2);
  }

  function ensureUniqueFileNos() {
    const seen = new Set();
    let maxNo = Math.max(state.fileCounter, ...documents.map(d => fileNoNum(d.fileNo)));
    documents.slice().sort((a, b) => a.createdAt - b.createdAt).forEach(doc => {
      let no = fileNoNum(doc.fileNo);
      if (!no || seen.has(no)) { no = ++maxNo; doc.fileNo = fileNoLabel(no); }
      seen.add(no);
    });
    state.fileCounter = Math.max(state.fileCounter, maxNo);
  }

  if (loadSaved && loadSaved.v === 2 && Array.isArray(loadSaved.docs)) {
    documents = loadSaved.docs.map(sanitizeDoc).filter(Boolean).slice(-200);
    applyDeskPrefs(loadSaved);
    state.fileCounter = Math.max(Number(loadSaved.fileCounter) || 0, ...documents.map(d => fileNoNum(d.fileNo)));
  } else if (loadLegacy && typeof loadLegacy === 'object') {
    applyDeskPrefs(loadLegacy);
    documents = [makeDoc('0001', { text: loadLegacy.text || '', strokes: loadLegacy.sketch || [] })];
    state.fileCounter = 1;
  }
  if (!documents.length) {
    documents = [makeDoc('0001')];
    state.fileCounter = Math.max(state.fileCounter, 1);
  }
  ensureUniqueFileNos();
  activeDoc = (loadSaved && loadSaved.v === 2 && loadSaved.activeId && documents.find(d => d.id === loadSaved.activeId))
    || documents.slice().reverse().find(docHasContent)
    || documents[0];
  strokes = activeDoc.strokes;
  activeDoc._strokeSig = strokesSignature(strokes);
  paperText.value = activeDoc.text;

  function persistDoc(force = false) {
    if (!activeDoc) return false;
    let changed = false;
    const text = paperText.value;
    if (activeDoc.text !== text) { activeDoc.text = text; changed = true; }
    const sig = strokesSignature(strokes);
    if (activeDoc._strokeSig !== sig || activeDoc.strokes !== strokes) {
      activeDoc._strokeSig = sig;
      activeDoc.strokes = strokes;
      changed = true;
    }
    const title = docTitle(activeDoc);
    if (activeDoc.title !== title) { activeDoc.title = title; changed = true; }
    if (changed || force) activeDoc.updatedAt = Date.now();
    return changed;
  }

  function localSnapshot() {
    return {
      v: 2,
      docs: documents,
      activeId: activeDoc ? activeDoc.id : '',
      fileCounter: state.fileCounter,
      notes: state.notes,
      mode: state.mode,
      stock: state.stock,
      lampOn: state.lampOn,
      soundOn: state.soundOn,
      station: state.station,
      quoteIndex: state.quoteIndex,
      sketchTool: state.tool,
      sketchColor: state.color,
      sketchSize: state.size
    };
  }
  function writeLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(localSnapshot())); } catch (err) { /* storage can be full or blocked; the desk still works */ }
    updateArchiveCount();
  }

  let saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      persistDoc();
      writeLocal();
      Cloud.schedulePush();
    }, 180);
  }
  function saveStateNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    persistDoc();
    writeLocal();
    Cloud.schedulePush(0);
  }

  let toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function dateStamp(d = new Date()) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function blurOnPointer(e) {
    if (e && e.detail > 0 && e.currentTarget && typeof e.currentTarget.blur === 'function') e.currentTarget.blur();
  }

  /* ---------- World scaling ---------- */
  let worldScale = 1;
  function fitWorld() {
    worldScale = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
    if (!isFinite(worldScale) || worldScale <= 0) worldScale = 1;
    world.style.transform = `scale(${worldScale})`;
    scheduleGuide();
  }
  window.addEventListener('resize', fitWorld);

  /* ---------- Sound engine (Web Audio, no files) ---------- */
  const Sound = (() => {
    let ctx = null;
    let master = null;
    let enabled = true;
    let desiredStation = 'off';
    let ambient = { name: 'off', gain: null, nodes: [] };
    let ambientStopTimer = null;
    let whiteBuf = null;
    const ambientBuffers = {};

    function ensure() {
      if (!enabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ctx = new AC(); } catch (err) { ctx = null; return null; }
        master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') { try { ctx.resume().catch(() => {}); } catch (err) { /* ignore */ } }
      return ctx;
    }

    function getWhite() {
      if (!whiteBuf) {
        const len = Math.floor(ctx.sampleRate * 1.2);
        whiteBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = whiteBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      return whiteBuf;
    }

    function getAmbientBuffer(kind, seconds) {
      const key = kind + ':' + seconds;
      if (ambientBuffers[key]) return ambientBuffers[key];
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      if (kind === 'white') {
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } else if (kind === 'brown') {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.02 * w) / 1.02;
          d[i] = last * 3.4;
        }
      } else {
        // Crackling hearth: soft brown bed with short random pops.
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.018 * w) / 1.018;
          d[i] = last * 1.5;
        }
        for (let p = 0; p < 85; p++) {
          const start = Math.floor(Math.random() * (len - 1600));
          const lenP = 90 + Math.floor(Math.random() * 500);
          const amp = 0.15 + Math.random() * 0.65;
          for (let i = 0; i < lenP; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.pow(1 - i / lenP, 3);
        }
        // Smooth the buffer edges so the loop does not click.
        for (let i = 0; i < 600; i++) {
          const f = i / 600;
          d[i] *= f;
          d[len - 1 - i] *= f;
        }
      }
      ambientBuffers[key] = buf;
      return buf;
    }

    function noiseClick(t, vol, freq) {
      const src = ctx.createBufferSource();
      src.buffer = getWhite();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t, Math.random() * 0.7, 0.06);
    }

    function clack(weight = 1) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noiseClick(t, 0.26 * weight, 1700 + Math.random() * 700);
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 + Math.random() * 22, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.055);
      const og = c.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.3 * weight, t + 0.005);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(og); og.connect(master);
      osc.start(t); osc.stop(t + 0.09);
      const tick = c.createOscillator();
      tick.type = 'triangle';
      tick.frequency.value = 2500 + Math.random() * 1100;
      const tg = c.createGain();
      tg.gain.setValueAtTime(0.05 * weight, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
      tick.connect(tg); tg.connect(master);
      tick.start(t); tick.stop(t + 0.03);
    }

    function space() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noiseClick(t, 0.2, 820);
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(78, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.07);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.32, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + 0.11);
    }

    function bell(delay = 0, scale = 0.85) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime + delay;
      const partials = [[1, 0.2, 1.7], [2.01, 0.09, 1.05], [3.03, 0.05, 0.62], [4.18, 0.03, 0.36], [5.43, 0.015, 0.24]];
      partials.forEach(([mult, vol, dec]) => {
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = 1760 * mult;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * scale), t + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + dec + 0.05);
      });
    }

    function carriageReturn() {
      const c = ensure(); if (!c) return;
      const t0 = c.currentTime;
      let t = t0;
      for (let i = 0; i < 16; i++) {
        const p = i / 15;
        noiseClick(t, 0.07 + 0.06 * p, 1200 + 450 * p);
        t += 0.036 - 0.02 * p;
      }
      // paper and rail swish
      const src = c.createBufferSource();
      src.buffer = getWhite();
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.7;
      bp.frequency.setValueAtTime(520, t0);
      bp.frequency.exponentialRampToValueAtTime(1500, t0 + 0.36);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t0, 0.1, 0.46);
      bell(Math.max(0.32, t - t0 + 0.02), 0.5);
    }

    function backspace() {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      noiseClick(t, 0.16, 1250 + Math.random() * 300);
      noiseClick(t + 0.028, 0.1, 1000);
    }

    function uiTick(freq = 620) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.035);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.06);
    }

    function stopAmbient(fade = 0.25) {
      if (ambientStopTimer) { clearTimeout(ambientStopTimer); ambientStopTimer = null; }
      if (ambient.gain) {
        const g = ambient.gain;
        const nodes = ambient.nodes;
        const t = ctx.currentTime;
        try {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
          g.gain.linearRampToValueAtTime(0.0001, t + fade);
        } catch (err) { /* ignore */ }
        ambientStopTimer = setTimeout(() => {
          nodes.forEach(n => { try { n.stop(); } catch (err) { /* already stopped */ } });
          try { g.disconnect(); } catch (err) { /* ignore */ }
          ambientStopTimer = null;
        }, fade * 1000 + 100);
      }
      ambient = { name: 'off', gain: null, nodes: [] };
    }

    function addLayer(g, bufferKind, filters, volume, lfoRate, lfoDepth) {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = getAmbientBuffer(bufferKind, 4);
      src.loop = true;
      let last = src;
      filters.forEach(f => {
        const n = ctx.createBiquadFilter();
        n.type = f.type;
        n.frequency.value = f.freq;
        if (f.q !== undefined) n.Q.value = f.q;
        last.connect(n);
        last = n;
      });
      const g1 = ctx.createGain();
      g1.gain.value = volume;
      last.connect(g1); g1.connect(g);
      if (lfoRate) {
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = lfoRate;
        const lg = ctx.createGain();
        lg.gain.value = lfoDepth;
        lfo.connect(lg); lg.connect(g1.gain);
        lfo.start(t);
        ambient.nodes.push(lfo);
      }
      src.start(t);
      ambient.nodes.push(src);
      return g1;
    }

    function startAmbient(name) {
      const c = ensure(); if (!c || name === 'off') return;
      if (ambient.name === name && ambient.gain) return;
      stopAmbient(0.2);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.linearRampToValueAtTime(1, c.currentTime + 1.1);
      g.connect(master);
      ambient = { name, gain: g, nodes: [] };
      if (name === 'rain') {
        addLayer(g, 'white', [{ type: 'highpass', freq: 550 }, { type: 'lowpass', freq: 5200, q: 0.4 }], 0.075, 0.09, 0.022);
        addLayer(g, 'white', [{ type: 'bandpass', freq: 2600, q: 0.6 }], 0.016, 0.31, 0.008);
        addLayer(g, 'brown', [{ type: 'lowpass', freq: 380 }], 0.09, 0.05, 0.025);
      } else if (name === 'study') {
        addLayer(g, 'brown', [{ type: 'lowpass', freq: 300 }], 0.13, 0.06, 0.035);
        addLayer(g, 'crackle', [{ type: 'highpass', freq: 900 }, { type: 'lowpass', freq: 6000, q: 0.5 }], 0.032, 0, 0);
      }
    }

    function unlock() {
      if (!enabled) return;
      const c = ensure(); if (!c) return;
      if (desiredStation !== 'off' && ambient.name !== desiredStation) startAmbient(desiredStation);
    }

    function setEnabled(on) {
      enabled = !!on;
      if (!ctx) return;
      const t = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
        if (enabled) {
          master.gain.linearRampToValueAtTime(0.9, t + 0.06);
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          if (desiredStation !== 'off') startAmbient(desiredStation);
        } else {
          master.gain.linearRampToValueAtTime(0.0001, t + 0.05);
          stopAmbient(0.12);
        }
      } catch (err) { /* ignore */ }
    }

    function setStation(name) {
      desiredStation = ['off', 'rain', 'study'].includes(name) ? name : 'off';
      if (!ctx || !enabled) return;
      if (desiredStation === 'off') stopAmbient(0.25);
      else startAmbient(desiredStation);
    }

    return { unlock, clack, space, bell, carriageReturn, backspace, uiTick, setEnabled, setStation };
  })();

  window.addEventListener('pointerdown', (e) => {
    Sound.unlock();
    if (newDocBtn.classList.contains('armed') && !newDocBtn.contains(e.target)) resetNewDocButton();
  }, { capture: true, passive: true });
  window.addEventListener('keydown', () => Sound.unlock(), { capture: true });

  /* ---------- Date, calendar, clock ---------- */
  const calendar = $('#calendar');
  const LOCAL_TZ = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'; } catch (err) { return 'local time'; }
  })();
  let lastDateKey = '';

  function updateDate() {
    const d = new Date();
    lastDateKey = dateStamp(d);
    calMonth.textContent = MONTHS_FULL[d.getMonth()].toUpperCase();
    calDay.textContent = String(d.getDate());
    calWeekday.textContent = WEEKDAYS_FULL[d.getDay()].toUpperCase();
    calYear.textContent = String(d.getFullYear());
    calendar.setAttribute('aria-label', `Today is ${WEEKDAYS_FULL[d.getDay()]}, ${MONTHS_FULL[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`);
    calendar.title = `Today · ${WEEKDAYS_FULL[d.getDay()]}, ${d.getDate()} ${MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`;
  }

  function buildClock() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 60; i++) {
      const mark = document.createElement('span');
      let cls = 'clock-mark';
      if (i % 5 === 0) cls += ' major';
      if (i % 15 === 0) cls += ' hide';
      mark.className = cls;
      mark.style.transform = `rotate(${i * 6}deg)`;
      frag.appendChild(mark);
    }
    clockTicks.appendChild(frag);
  }

  function updateClock() {
    const d = new Date();
    const seconds = d.getSeconds() + d.getMilliseconds() / 1000;
    const minutes = d.getMinutes() + seconds / 60;
    const hours = (d.getHours() % 12) + minutes / 60;
    secHand.style.transform = `rotate(${seconds * 6}deg)`;
    minHand.style.transform = `rotate(${minutes * 6}deg)`;
    hourHand.style.transform = `rotate(${hours * 30}deg)`;
    const timeLabel = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    clock.setAttribute('aria-label', `Wall clock showing ${timeLabel}, your local time (${LOCAL_TZ})`);
    clock.title = `Local time · ${timeLabel} (${LOCAL_TZ})`;
    if (lastDateKey && dateStamp(d) !== lastDateKey) updateDate();
  }

  /* ---------- Framed quote ---------- */
  let quoteTimer = null;
  function paintQuote() {
    const q = QUOTES[state.quoteIndex];
    quoteText.textContent = `“${q.text}”`;
    quoteText.classList.toggle('long', q.text.length > 72);
    quoteAuthor.textContent = `— ${q.author}`;
    frameBtn.setAttribute('aria-label', `Framed quote: “${q.text}” — ${q.author}. Click for another quote.`);
    quoteDots.textContent = '';
    QUOTES.forEach((_, i) => {
      const dot = document.createElement('i');
      if (i === state.quoteIndex) dot.className = 'on';
      quoteDots.appendChild(dot);
    });
  }
  frameBtn.addEventListener('click', (e) => {
    clearTimeout(quoteTimer);
    frameBtn.classList.add('changing');
    Sound.uiTick(680);
    quoteTimer = setTimeout(() => {
      state.quoteIndex = (state.quoteIndex + 1) % QUOTES.length;
      paintQuote();
      frameBtn.classList.remove('changing');
      saveState();
    }, 180);
    blurOnPointer(e);
  });

  /* ---------- Lamp ---------- */
  let lampNudgeTimer = null;
  function nudgeLamp() {
    if (lampNudgeTimer) clearTimeout(lampNudgeTimer);
    lamp.classList.remove('nudge');
    lampHint.classList.remove('nudge');
    void lamp.offsetWidth;
    lamp.classList.add('nudge');
    lampHint.classList.add('nudge');
    showToast('Tap the lamp to turn the light on.');
    lampNudgeTimer = setTimeout(() => {
      lamp.classList.remove('nudge');
      lampHint.classList.remove('nudge');
      lampNudgeTimer = null;
    }, 700);
  }
  function updatePlaceholder() {
    const empty = paperText.value.length === 0;
    paperPlaceholder.classList.toggle('hidden', !empty);
    if (!empty) return;
    if (!state.lampOn) {
      phLead.textContent = 'The desk is dark.';
      phSub.textContent = 'Tap the lamp on the left to turn the light on.';
    } else {
      phLead.textContent = 'The page is listening.';
      phSub.textContent = 'Start typing on your keyboard, or use the keys below.';
    }
  }
  function applyLamp() {
    world.classList.toggle('lamps-off', !state.lampOn);
    lamp.setAttribute('aria-pressed', String(state.lampOn));
    lamp.dataset.tip = state.lampOn ? 'Lamp · click to switch off' : 'Lamp · click to turn the light on';
    lamp.setAttribute('aria-label', state.lampOn ? 'Desk lamp is on. Click to switch it off.' : 'Desk lamp is off. Click to turn the light on.');
    paperText.readOnly = !state.lampOn;
    paperText.setAttribute('aria-readonly', String(!state.lampOn));
    updatePlaceholder();
    scheduleGuide();
  }
  function setLamp(on) {
    state.lampOn = !!on;
    applyLamp();
    Sound.uiTick(state.lampOn ? 700 : 440);
    saveState();
  }
  lamp.addEventListener('click', (e) => {
    setLamp(!state.lampOn);
    blurOnPointer(e);
  });
  lampHint.addEventListener('click', (e) => {
    setLamp(true);
    blurOnPointer(e);
  });

  /* ---------- Radio and sound state ---------- */
  function applyRadioUI() {
    const meta = STATION_META[state.station];
    radioStation.textContent = meta.label;
    radioNeedle.style.left = meta.needle;
    radioKnob.style.transform = `rotate(${meta.knob}deg)`;
    radio.classList.toggle('playing', state.soundOn && state.station !== 0);
    radio.setAttribute('aria-label', state.station === 0
      ? 'Vintage radio. Radio is off. Click to tune to rain.'
      : `Vintage radio. Station: ${meta.label.toLowerCase()}. Click to change station.`);
  }
  function applySoundUI() {
    soundBtn.setAttribute('aria-pressed', String(state.soundOn));
    soundLabel.textContent = state.soundOn ? 'Sound on' : 'Sound off';
  }
  radio.addEventListener('click', (e) => {
    state.station = (state.station + 1) % STATIONS.length;
    if (state.station !== 0 && !state.soundOn) {
      state.soundOn = true;
      applySoundUI();
      Sound.setEnabled(true);
    }
    Sound.setStation(STATIONS[state.station]);
    Sound.uiTick(480 + state.station * 110);
    applyRadioUI();
    saveState();
    blurOnPointer(e);
  });
  soundBtn.addEventListener('click', (e) => {
    state.soundOn = !state.soundOn;
    Sound.setEnabled(state.soundOn);
    applySoundUI();
    applyRadioUI();
    if (state.soundOn) Sound.uiTick(640);
    saveState();
    blurOnPointer(e);
  });

  /* ---------- Typewriter keyboard ---------- */
  const letterPairs = (s) => Array.from(s).map(c => [c, c.toUpperCase()]);
  const KEY_LAYOUT = [
    { top: 100, cls: '', items: [['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')']] },
    { top: 138, cls: '', items: letterPairs('qwertyuiop') },
    { top: 176, cls: '', items: [...letterPairs('asdfghjkl'), [';', ':']] },
    { top: 214, cls: 'four', items: [{ type: 'shift' }, ...letterPairs('zxcvbnm'), [',', '<'], ['.', '>'], { type: 'backspace' }] },
    { top: 251, cls: 'five', items: [{ type: 'space' }, { type: 'return' }] }
  ];
  const keyButtons = [];
  let typebars = [];
  let spoolSpans = [];

  function buildTypewriter() {
    KEY_LAYOUT.forEach(rowDef => {
      const row = document.createElement('div');
      row.className = `krow ${rowDef.cls}`.trim();
      row.style.top = `${rowDef.top}px`;
      rowDef.items.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'key';
        if (Array.isArray(item)) {
          const [base, shift] = item;
          btn.dataset.base = base;
          btn.dataset.shift = shift;
          btn.setAttribute('aria-label', `${base}, shift for ${shift}`);
          if (shift !== base) {
            const sg = document.createElement('span');
            sg.className = 'shift-glyph';
            sg.textContent = shift;
            btn.appendChild(sg);
            const main = document.createElement('span');
            main.className = 'key-main';
            main.textContent = base;
            btn.appendChild(main);
          } else {
            const main = document.createElement('span');
            main.className = 'key-main';
            main.style.marginTop = '0';
            main.textContent = base;
            btn.appendChild(main);
          }
          btn.addEventListener('click', () => pressOnScreenChar(item, btn));
          keyButtons.push(btn);
        } else if (item.type === 'shift') {
          btn.id = 'shiftKey';
          btn.classList.add('wide', 'shift');
          btn.textContent = 'SHIFT';
          btn.setAttribute('aria-label', 'Shift');
          btn.setAttribute('aria-pressed', 'false');
          btn.addEventListener('click', () => {
            state.shift = !state.shift;
            updateShiftUI();
            Sound.uiTick(520);
            focusPaper();
          });
        } else if (item.type === 'backspace') {
          btn.classList.add('wide');
          btn.textContent = '⌫';
          btn.setAttribute('aria-label', 'Backspace');
          btn.addEventListener('click', () => {
            btn.classList.add('pressed');
            setTimeout(() => btn.classList.remove('pressed'), 110);
            insertBackspace();
          });
        } else if (item.type === 'space') {
          btn.classList.add('wide', 'space');
          btn.setAttribute('aria-label', 'Space');
          const line = document.createElement('span');
          line.className = 'space-line';
          btn.appendChild(line);
          btn.addEventListener('click', () => pressOnScreenChar([' ', ' '], btn, 'space'));
          keyButtons.push(btn);
        } else if (item.type === 'return') {
          btn.classList.add('wide');
          btn.dataset.type = 'return';
          btn.textContent = 'RETURN ↵';
          btn.setAttribute('aria-label', 'Return carriage');
          btn.addEventListener('click', () => insertNewline(btn));
          keyButtons.push(btn);
        }
        row.appendChild(btn);
      });
      keyboard.appendChild(row);
    });
    for (let i = 0; i < 15; i++) {
      const bar = document.createElement('span');
      bar.className = 'typebar';
      bar.style.setProperty('--rest', (-62 + i * (124 / 14)).toFixed(2) + 'deg');
      if (i % 2) bar.style.height = '98px';
      typebasket.appendChild(bar);
    }
    typebars = $$('.typebar', typebasket);
    spoolSpans = $$('.spool span');
  }

  /* ---------- Typing engine ---------- */
  let bellArmed = true;
  let returnTimer = null;
  let spoolRot = 0;
  let lastBar = -1;

  function focusPaper() {
    try { paperText.focus({ preventScroll: true }); } catch (err) { paperText.focus(); }
  }

  function updateShiftUI() {
    const shiftBtn = $('#shiftKey');
    if (!shiftBtn) return;
    shiftBtn.classList.toggle('active', state.shift);
    shiftBtn.setAttribute('aria-pressed', String(state.shift));
  }

  function flashKey(ch) {
    if (!ch) return;
    let target = null;
    if (ch === '\n') target = keyButtons.find(b => b.dataset.type === 'return');
    else if (ch === ' ') target = keyButtons.find(b => b.classList.contains('space'));
    else target = keyButtons.find(b => b.dataset.base === ch) || keyButtons.find(b => b.dataset.shift === ch) || keyButtons.find(b => b.dataset.base === ch.toLowerCase());
    if (!target) return;
    target.classList.add('pressed');
    setTimeout(() => target.classList.remove('pressed'), 95);
  }

  function strikeBar() {
    if (!typebars.length) return;
    let idx = Math.floor(Math.random() * typebars.length);
    if (idx === lastBar) idx = (idx + 1) % typebars.length;
    lastBar = idx;
    const bar = typebars[idx];
    bar.classList.remove('strike');
    void bar.offsetWidth;
    bar.classList.add('strike');
    setTimeout(() => bar.classList.remove('strike'), 170);
  }

  function spoolKick(amount) {
    spoolRot += amount * 13;
    spoolSpans.forEach(span => { span.style.transform = `rotate(${spoolRot}deg)`; });
  }

  function replaceSelection(text) {
    const el = paperText;
    const start = el.selectionStart == null ? el.value.length : el.selectionStart;
    const end = el.selectionEnd == null ? start : el.selectionEnd;
    el.setRangeText(text, start, end, 'end');
    const pos = start + text.length;
    el.selectionStart = pos;
    el.selectionEnd = pos;
  }

  function beginReturnAnimation() {
    carriage.classList.add('returning');
    void carriage.offsetWidth;
    clearTimeout(returnTimer);
    returnTimer = setTimeout(() => carriage.classList.remove('returning'), 440);
  }
  function endReturnAnimation() {
    carriage.classList.remove('returning');
    clearTimeout(returnTimer);
  }

  function updateCounters(val) {
    const words = (val.trim().match(/\S+/g) || []).length;
    const letters = val.replace(/\s/g, '').length;
    wordCount.textContent = pad(words, 4);
    charCount.textContent = pad(letters, 4);
  }

  function updateCarriage(ring = true) {
    const val = paperText.value;
    const pos = paperText.selectionStart == null ? val.length : paperText.selectionStart;
    const before = val.slice(0, pos);
    const nl = before.lastIndexOf('\n');
    const lineLen = before.length - (nl + 1);
    const x = state.mode === 'type' ? Math.min(lineLen, 52) * (MAX_SHIFT / 52) : 0;
    carriage.style.setProperty('--carriage-x', x < 0.005 ? '0px' : `-${x.toFixed(2)}px`);
    if (ring) {
      if (lineLen >= BELL_AT && bellArmed && !carriage.classList.contains('returning')) {
        bellArmed = false;
        Sound.bell(0, 0.8);
      } else if (lineLen < BELL_AT - 2 && !carriage.classList.contains('returning')) {
        bellArmed = true;
      }
    }
    scheduleGuide();
    return lineLen;
  }

  function syncTextState() {
    const val = paperText.value;
    reopenIfFiled();
    updatePlaceholder();
    updateCounters(val);
    updateCarriage();
    saveState();
  }

  function pressOnScreenChar(pair, btn, forcedKind) {
    if (!state.lampOn) { nudgeLamp(); return; }
    Sound.unlock();
    if (state.mode !== 'type') setMode('type', { silent: true });
    endReturnAnimation();
    const ch = state.shift ? pair[1] : pair[0];
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 110);
    focusPaper();
    replaceSelection(ch);
    const kind = forcedKind || (ch === ' ' ? 'space' : 'char');
    if (kind === 'space') Sound.space(); else Sound.clack();
    strikeBar();
    spoolKick(1);
    flashKey(kind === 'space' ? ' ' : ch);
    state.shift = false;
    updateShiftUI();
    syncTextState();
  }

  function insertTypedCharacter(ch) {
    if (!state.lampOn) { nudgeLamp(); return; }
    Sound.unlock();
    if (state.mode !== 'type') setMode('type', { silent: true });
    endReturnAnimation();
    focusPaper();
    replaceSelection(ch);
    if (ch === ' ') Sound.space(); else Sound.clack();
    strikeBar();
    spoolKick(1);
    flashKey(ch);
    state.shift = false;
    updateShiftUI();
    syncTextState();
  }

  function insertNewline(btn) {
    if (!state.lampOn) { nudgeLamp(); return; }
    Sound.unlock();
    if (state.mode !== 'type') setMode('type', { silent: true });
    if (btn) {
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 110);
    }
    focusPaper();
    replaceSelection('\n');
    Sound.carriageReturn();
    beginReturnAnimation();
    strikeBar();
    spoolKick(2);
    state.shift = false;
    updateShiftUI();
    syncTextState();
  }

  function insertBackspace() {
    if (!state.lampOn) { nudgeLamp(); return; }
    Sound.unlock();
    if (state.mode !== 'type') return;
    focusPaper();
    const el = paperText;
    let start = el.selectionStart == null ? el.value.length : el.selectionStart;
    let end = el.selectionEnd == null ? start : el.selectionEnd;
    endReturnAnimation();
    if (start === end) {
      if (start === 0) { Sound.backspace(); return; }
      start -= 1;
      el.setSelectionRange(start, start + 1);
    }
    el.setRangeText('', start, end, 'end');
    const pos = Math.min(start, el.value.length);
    el.selectionStart = pos;
    el.selectionEnd = pos;
    Sound.backspace();
    strikeBar();
    spoolKick(1);
    state.shift = false;
    updateShiftUI();
    syncTextState();
  }

  paperText.addEventListener('beforeinput', (e) => {
    if (!state.lampOn) { e.preventDefault(); nudgeLamp(); return; }
    if (state.mode !== 'type') return;
    const type = e.inputType || '';
    if (type === 'insertLineBreak' || type === 'insertParagraph') {
      Sound.carriageReturn();
      beginReturnAnimation();
      strikeBar();
      spoolKick(2);
    } else if (type.indexOf('delete') === 0) {
      endReturnAnimation();
      Sound.backspace();
      strikeBar();
      if (type === 'deleteContentBackward') spoolKick(1);
    } else if (type === 'insertText' && e.data && e.data !== '\n') {
      endReturnAnimation();
      if (e.data === ' ') Sound.space(); else Sound.clack();
      strikeBar();
      spoolKick(1);
      flashKey(e.data.length === 1 ? e.data : ' ');
      state.shift = false;
      updateShiftUI();
    }
  });

  paperText.addEventListener('input', (e) => {
    const type = (e && e.inputType) || '';
    if (type === 'insertFromPaste' || type === 'insertFromDrop' || type === 'insertReplacementText' || type === 'insertCompositionText') {
      endReturnAnimation();
      Sound.clack(0.85);
      strikeBar();
      if ((e.data || '').includes('\n')) beginReturnAnimation();
    }
    syncTextState();
  });

  document.addEventListener('selectionchange', () => {
    if (document.activeElement === paperText && state.mode === 'type') updateCarriage(false);
    else if (state.mode === 'type') scheduleGuide();
  });
  paperText.addEventListener('scroll', scheduleGuide, { passive: true });
  paperText.addEventListener('click', scheduleGuide);
  paperText.addEventListener('keyup', scheduleGuide);
  paperText.addEventListener('pointerdown', () => {
    if (!state.lampOn) nudgeLamp();
  });
  paperText.addEventListener('keydown', (e) => {
    if (state.lampOn) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') {
      e.preventDefault();
      nudgeLamp();
    }
  });

  returnLever.addEventListener('click', () => insertNewline());

  window.addEventListener('keydown', (e) => {
    if (!accountModal.hidden || !archiveModal.hidden || !notesModal.hidden) {
      if (e.key === 'Escape') {
        if (!accountModal.hidden) closeAccount();
        else if (!archiveModal.hidden) closeArchive();
        else closeNotes();
      }
      return;
    }
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      resetNewDocButton();
      return;
    }
    const active = document.activeElement;
    const tag = active ? active.tagName : '';
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'z' && state.mode === 'sketch') {
      e.preventDefault();
      undoSketch();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (active && (tag === 'INPUT' || tag === 'TEXTAREA' || active.isContentEditable)) return;
    if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (state.mode !== 'type') return;
    if (e.key === 'Enter') {
      e.preventDefault();
      insertNewline();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      insertBackspace();
    } else if (e.key.length === 1) {
      e.preventDefault();
      insertTypedCharacter(e.key);
    }
  });

  /* ---------- Sketch page ---------- */
  const sctx = sketchCanvas.getContext('2d');
  const CANVAS_W = sketchCanvas.width;
  const CANVAS_H = sketchCanvas.height;
  const undoStack = [];
  let drawing = false;
  let liveStroke = null;
  let activePointer = null;

  function applyStrokeStyle(c, s) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
    c.globalAlpha = s.tool === 'pencil' ? 0.52 : 1;
    c.strokeStyle = s.tool === 'eraser' ? '#000' : s.color;
    c.lineWidth = s.size;
  }

  function drawStroke(c, s) {
    const p = s.points;
    if (!p || p.length < 2) return;
    c.save();
    applyStrokeStyle(c, s);
    c.beginPath();
    if (p.length === 2) {
      c.moveTo(p[0], p[1]);
      c.lineTo(p[0] + 0.01, p[1]);
    } else {
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length - 2; i += 2) {
        const mx = (p[i] + p[i + 2]) / 2;
        const my = (p[i + 1] + p[i + 3]) / 2;
        c.quadraticCurveTo(p[i], p[i + 1], mx, my);
      }
      c.lineTo(p[p.length - 2], p[p.length - 1]);
    }
    c.stroke();
    c.restore();
  }

  function updateSketchHint() {
    sketchHint.classList.toggle('hidden', strokes.length > 0);
  }

  function redrawSketch() {
    sctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    for (const s of strokes) drawStroke(sctx, s);
    updateSketchHint();
  }

  function pushUndo() {
    undoStack.push(strokes.slice());
    if (undoStack.length > 25) undoStack.shift();
  }

  function undoSketch() {
    if (drawing) return;
    if (!undoStack.length) { showToast('Nothing to undo yet'); return; }
    strokes = undoStack.pop();
    redrawSketch();
    reopenIfFiled();
    saveState();
    Sound.uiTick(520);
  }

  function clearSketch() {
    if (drawing || !strokes.length) return;
    pushUndo();
    strokes = [];
    redrawSketch();
    reopenIfFiled();
    saveState();
    showToast('Sketch cleared — Undo can bring it back');
    Sound.uiTick(430);
  }

  function canvasPoint(e) {
    const rect = sketchCanvas.getBoundingClientRect();
    return [
      (e.clientX - rect.left) / rect.width * CANVAS_W,
      (e.clientY - rect.top) / rect.height * CANVAS_H
    ];
  }

  sketchCanvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'sketch' || drawing) return;
    if (!state.lampOn) { nudgeLamp(); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const [x, y] = canvasPoint(e);
    pushUndo();
    const base = SKETCH_SIZES[state.size] * 2;
    const size = state.tool === 'eraser' ? base * 3.4 : state.tool === 'pencil' ? base * 0.85 : base;
    liveStroke = { tool: state.tool, color: state.color, size, points: [x, y] };
    strokes.push(liveStroke);
    drawing = true;
    activePointer = e.pointerId;
    try { sketchCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    updateSketchHint();
    drawStroke(sctx, liveStroke);
  });

  sketchCanvas.addEventListener('pointermove', (e) => {
    if (!drawing || !liveStroke || e.pointerId !== activePointer) return;
    e.preventDefault();
    const pts = liveStroke.points;
    const n = pts.length;
    const lx = pts[n - 2];
    const ly = pts[n - 1];
    const [x, y] = canvasPoint(e);
    if (Math.hypot(x - lx, y - ly) < 1.4 || n >= 5998) return;
    sctx.save();
    applyStrokeStyle(sctx, liveStroke);
    sctx.beginPath();
    if (n === 2) {
      sctx.moveTo(lx, ly);
      sctx.lineTo(x, y);
    } else {
      const pmx = (pts[n - 4] + lx) / 2;
      const pmy = (pts[n - 3] + ly) / 2;
      const mx = (lx + x) / 2;
      const my = (ly + y) / 2;
      sctx.moveTo(pmx, pmy);
      sctx.quadraticCurveTo(lx, ly, mx, my);
    }
    sctx.stroke();
    sctx.restore();
    pts.push(x, y);
  });

  function endStroke(e) {
    if (!drawing || e.pointerId !== activePointer) return;
    drawing = false;
    liveStroke = null;
    activePointer = null;
    try { sketchCanvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    redrawSketch();
    reopenIfFiled();
    saveState();
  }
  sketchCanvas.addEventListener('pointerup', endStroke);
  sketchCanvas.addEventListener('pointercancel', endStroke);
  sketchCanvas.addEventListener('lostpointercapture', () => {
    if (drawing) {
      drawing = false;
      liveStroke = null;
      activePointer = null;
      redrawSketch();
      reopenIfFiled();
      saveState();
    }
  });

  const skToolBtns = $$('.sk-btn[data-tool]');
  const skColorBtns = $$('.sk-color');

  function updateSketchToolsUI() {
    skToolBtns.forEach(btn => {
      const on = btn.dataset.tool === state.tool;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    skColorBtns.forEach(btn => {
      const on = btn.dataset.color === state.color;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    skSize.dataset.size = String(state.size);
    skSize.title = `Brush size: ${SKETCH_SIZE_NAMES[state.size]} (click to change)`;
    skSize.setAttribute('aria-label', `Brush size: ${SKETCH_SIZE_NAMES[state.size]}. Click to change.`);
  }

  skToolBtns.forEach(btn => btn.addEventListener('click', () => {
    state.tool = btn.dataset.tool;
    updateSketchToolsUI();
    Sound.uiTick(600);
    saveState();
  }));
  skColorBtns.forEach(btn => btn.addEventListener('click', () => {
    state.color = btn.dataset.color;
    if (state.tool === 'eraser') state.tool = 'pen';
    updateSketchToolsUI();
    Sound.uiTick(660);
    saveState();
  }));
  skSize.addEventListener('click', () => {
    state.size = (state.size + 1) % SKETCH_SIZES.length;
    updateSketchToolsUI();
    Sound.uiTick(560 + state.size * 80);
    saveState();
  });
  skUndo.addEventListener('click', () => undoSketch());
  skClear.addEventListener('click', () => clearSketch());

  function composeSketchPage() {
    const out = document.createElement('canvas');
    out.width = 1280;
    out.height = 1040;
    const c = out.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 1280, 1040);
    bg.addColorStop(0, '#f8f1e3');
    bg.addColorStop(1, '#ebddc5');
    c.fillStyle = bg;
    c.fillRect(0, 0, out.width, out.height);
    c.save();
    c.strokeStyle = 'rgba(120, 90, 50, .25)';
    c.lineWidth = 2;
    c.strokeRect(36, 36, out.width - 72, out.height - 72);
    c.fillStyle = 'rgba(92, 65, 37, .78)';
    c.textBaseline = 'middle';
    c.font = '22px "Special Elite", "Courier New", monospace';
    c.fillText('DEPARTMENT OF RECORDS · FILE NO. ' + (activeDoc ? activeDoc.fileNo : '0001'), 70, 73);
    const d = new Date((activeDoc && activeDoc.createdAt) || Date.now());
    c.textAlign = 'right';
    c.fillText(`${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`, out.width - 70, 73);
    c.textAlign = 'left';
    c.fillStyle = 'rgba(110, 80, 45, .35)';
    c.fillRect(70, 99, out.width - 140, 2);
    c.restore();
    c.drawImage(sketchCanvas, 0, 122);
    return out;
  }

  /* ---------- PDF export (built in the browser, no library) ---------- */
  function asciiPdf(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u00A0/g, ' ')
      .replace(/\t/g, '    ')
      .replace(/\r\n?/g, '\n')
      .replace(/[^\x20-\x7E\n]/g, '?');
  }
  function pdfEsc(s) { return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function wrapPdfLine(line, maxChars) {
    const out = [];
    let rest = line;
    while (rest.length > maxChars) {
      let cut = rest.lastIndexOf(' ', maxChars);
      if (cut < Math.floor(maxChars * 0.4)) cut = maxChars;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).replace(/^ +/, '');
    }
    out.push(rest);
    return out;
  }
  function assemblePdf(objects) {
    let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets = [];
    objects.forEach((body, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach(o => { pdf += String(o).padStart(10, '0') + ' 00000 n \n'; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
    return new Blob([bytes], { type: 'application/pdf' });
  }
  function pdfTextAt(font, size, x, y, text) {
    return `BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEsc(text)}) Tj ET`;
  }
  function pdfHeaderCommands(doc) {
    const pageW = 612;
    const cmds = [];
    const title = 'DEPARTMENT OF RECORDS';
    const titleW = title.length * 16 * 0.6;
    cmds.push(pdfTextAt('F2', 16, (pageW - titleW) / 2, 742, title));
    const sub = 'Room 14, Lower Basement';
    cmds.push(pdfTextAt('F1', 9, (pageW - sub.length * 9 * 0.6) / 2, 727, sub));
    cmds.push('0.9 w 54 718 m 558 718 l S');
    cmds.push('0.4 w 54 713.5 m 558 713.5 l S');
    const fileText = 'File No. ' + String((doc && doc.fileNo) || '0001');
    cmds.push(pdfTextAt('F2', 11, 54, 694, fileText));
    const dateText = 'Date ' + docDateLabel(doc);
    const dateX = 558 - dateText.length * 11 * 0.6;
    cmds.push(pdfTextAt('F1', 11, dateX, 694, dateText));
    const leaderStart = 54 + fileText.length * 11 * 0.6 + 10;
    const leaderEnd = dateX - 10;
    if (leaderEnd > leaderStart + 20) cmds.push(`[0.9 2.6] 0 d 0.7 w ${leaderStart.toFixed(1)} 694 m ${leaderEnd.toFixed(1)} 694 l S [] 0 d`);
    return cmds;
  }
  function buildTextPdf(doc) {
    const pageW = 612, pageH = 792;
    const topY = 664, leading = 17, bottomY = 64;
    const rawLines = asciiPdf(doc.text).split('\n');
    const lines = [];
    rawLines.forEach(line => { wrapPdfLine(line, 78).forEach(l => lines.push(l)); });
    if (!lines.length) lines.push('');
    const maxLinesPerPage = Math.floor((topY - bottomY) / leading) + 1;
    const pageCount = Math.max(1, Math.ceil(lines.length / maxLinesPerPage));
    const pageIds = [];
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>'
    ];
    for (let p = 0; p < pageCount; p++) {
      const pageId = objects.length + 1;
      const contentId = pageId + 1;
      pageIds.push(pageId + ' 0 R');
      const cmds = pdfHeaderCommands(doc);
      const slice = lines.slice(p * maxLinesPerPage, (p + 1) * maxLinesPerPage);
      slice.forEach((line, i) => {
        if (line) cmds.push(pdfTextAt('F1', 11, 54, topY - i * leading, line));
      });
      const foot = `Page ${p + 1} of ${pageCount}`;
      cmds.push(pdfTextAt('F1', 9, (pageW - foot.length * 9 * 0.6) / 2, 36, foot));
      const stream = cmds.join('\n');
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
      objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    }
    objects[1] = `<< /Type /Pages /Kids [${pageIds.join(' ')}] /Count ${pageCount} >>`;
    return assemblePdf(objects);
  }
  function buildSketchPdf(doc) {
    const pageW = 612, pageH = 792;
    const canvas = composeSketchPage();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    let img = '';
    try { img = atob((dataUrl.split(',')[1]) || ''); } catch (err) { img = ''; }
    if (!img) return null;
    const imgW = canvas.width, imgH = canvas.height;
    const scale = Math.min(504 / imgW, 612 / imgH);
    const drawW = imgW * scale, drawH = imgH * scale;
    const drawX = (pageW - drawW) / 2, drawY = 660 - drawH;
    const cmds = pdfHeaderCommands(doc);
    cmds.push(`q ${drawW.toFixed(1)} 0 0 ${drawH.toFixed(1)} ${drawX.toFixed(1)} ${drawY.toFixed(1)} cm /Im1 Do Q`);
    const foot = 'Page 1 of 1';
    cmds.push(pdfTextAt('F1', 9, (pageW - foot.length * 9 * 0.6) / 2, 36, foot));
    const stream = cmds.join('\n');
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Im1 6 0 R >> >> /Contents 7 0 R >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>',
      `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n${img}\nendstream`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    ];
    return assemblePdf(objects);
  }

  /* ---------- Export and print ---------- */
  function exportTxt() {
    const text = paperText.value;
    if (!text.trim()) { showToast('Type something first.'); return; }
    const doc = activeDoc || { fileNo: '0001' };
    const blob = new Blob([text.replace(/\r\n/g, '\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `nightwriter-file-${doc.fileNo}.txt`);
    showToast('Text saved as a .txt file');
  }

  function exportCurrent() {
    if (!activeDoc) return;
    persistDoc();
    const doc = activeDoc;
    if (state.mode === 'sketch') {
      if (!strokes.length) { showToast('Sketch something first.'); return; }
      let blob = null;
      try { blob = buildSketchPdf(doc); } catch (err) { blob = null; }
      if (!blob) { showToast('Could not save the sketch. Try again.'); return; }
      downloadBlob(blob, `nightwriter-file-${doc.fileNo}-sketch.pdf`);
      showToast(`Sketch saved as PDF · File No. ${doc.fileNo}`);
    } else {
      if (!paperText.value.trim()) { showToast('Type something first.'); return; }
      const blob = buildTextPdf(doc);
      downloadBlob(blob, `nightwriter-file-${doc.fileNo}.pdf`);
      showToast(`PDF saved · File No. ${doc.fileNo}`);
    }
  }

  pdfBtn.addEventListener('click', (e) => {
    exportCurrent();
    blurOnPointer(e);
  });

  function buildPrintHeader() {
    const head = document.createElement('div');
    head.className = 'print-head';
    const left = document.createElement('span');
    left.textContent = 'DEPARTMENT OF RECORDS — NIGHTWRITER';
    const right = document.createElement('span');
    const d = new Date();
    right.textContent = `${pad(d.getDate())} ${MONTHS_FULL[d.getMonth()].toUpperCase()} ${d.getFullYear()}`;
    head.appendChild(left);
    head.appendChild(right);
    return head;
  }

  function printCurrent() {
    printSheet.textContent = '';
    printSheet.appendChild(buildPrintHeader());
    if (state.mode === 'sketch') {
      if (!strokes.length) { showToast('Nothing to print yet.'); return; }
      const img = document.createElement('img');
      img.className = 'print-sketch';
      img.alt = 'Sketch page';
      img.src = composeSketchPage().toDataURL('image/png');
      printSheet.appendChild(img);
    } else {
      const text = paperText.value;
      if (!text.trim()) { showToast('Nothing to print yet.'); return; }
      const body = document.createElement('div');
      body.className = 'print-body';
      body.textContent = text;
      printSheet.appendChild(body);
    }
    setTimeout(() => {
      try { window.print(); } catch (err) { showToast('Print is not available in this browser.'); }
    }, 80);
  }

  printBtn.addEventListener('click', (e) => {
    printCurrent();
    blurOnPointer(e);
  });

  /* ---------- Field Notes ---------- */
  let notesReturnFocus = false;
  let notesTimer = null;

  function openNotes(restoreFocus) {
    notesReturnFocus = !!restoreFocus;
    notesText.value = state.notes;
    notesSaved.textContent = 'Saved on this device';
    notesModal.hidden = false;
    setTimeout(() => {
      try {
        notesText.focus();
        notesText.setSelectionRange(notesText.value.length, notesText.value.length);
      } catch (err) { /* ignore */ }
    }, 60);
  }

  function closeNotes() {
    if (notesModal.hidden) return;
    state.notes = notesText.value;
    notesModal.hidden = true;
    saveState();
    if (notesReturnFocus) {
      notesReturnFocus = false;
      try { journal.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  journal.addEventListener('click', (e) => {
    openNotes(e.detail === 0);
    blurOnPointer(e);
  });
  notesClose.addEventListener('click', () => closeNotes());
  notesCancel.addEventListener('click', () => closeNotes());
  notesModal.addEventListener('pointerdown', (e) => {
    if (e.target === notesModal) closeNotes();
  });
  notesText.addEventListener('input', () => {
    state.notes = notesText.value;
    notesSaved.textContent = 'Saving…';
    saveState();
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => { notesSaved.textContent = 'Saved on this device'; }, 380);
  });
  notesInsert.addEventListener('click', () => {
    const note = notesText.value.trim();
    if (!note) {
      showToast('Write a note first.');
      notesText.focus();
      return;
    }
    const current = paperText.value;
    let sep = '';
    if (current.length) {
      if (current.endsWith('\n\n')) sep = '';
      else if (current.endsWith('\n')) sep = '\n';
      else sep = '\n\n';
    }
    notesReturnFocus = false;
    closeNotes();
    if (state.mode !== 'type') setMode('type', { silent: true });
    endReturnAnimation();
    focusPaper();
    const pos = paperText.value.length;
    paperText.setRangeText(sep + note, pos, pos, 'end');
    paperText.selectionStart = paperText.selectionEnd = paperText.value.length;
    Sound.carriageReturn();
    beginReturnAnimation();
    strikeBar();
    spoolKick(3);
    syncTextState();
    focusPaper();
    showToast('Note typed onto the page');
  });

  /* ---------- Rotating globe ---------- */
  const GLOBE_MAP_W = 170;
  let globeRot = 38;
  let globePaused = REDUCED_MOTION;
  let globeDragging = false;
  let globeLastX = 0;
  let globeLastT = 0;
  let globeVel = 0;
  let globeResumeAt = 0;
  let globeLast = 0;

  function applyGlobe() {
    const wrapped = ((globeRot % GLOBE_MAP_W) + GLOBE_MAP_W) % GLOBE_MAP_W;
    globeMap.style.transform = `translate3d(${(-wrapped).toFixed(2)}px, 0, 0)`;
    globe.setAttribute('aria-valuenow', String(Math.round(((globeRot % 360) + 360) % 360)));
  }
  function applyGlobePausedUI() {
    globe.classList.toggle('paused', globePaused);
    globe.dataset.tip = globePaused ? 'Spinning paused · double-click to spin' : 'Drag to spin · double-click to pause';
  }
  function toggleGlobePaused() {
    globePaused = !globePaused;
    applyGlobePausedUI();
    globeResumeAt = 0;
    Sound.uiTick(globePaused ? 420 : 680);
  }

  globe.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    globeDragging = true;
    globeLastX = e.clientX;
    globeLastT = performance.now();
    globeVel = 0;
    globe.classList.add('dragging');
    try { globe.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  globe.addEventListener('pointermove', (e) => {
    if (!globeDragging) return;
    const now = performance.now();
    const dx = (e.clientX - globeLastX) / worldScale;
    const dt = Math.max(0.008, (now - globeLastT) / 1000);
    const delta = -dx * 0.55;
    globeRot += delta;
    globeVel = globeVel * 0.35 + (delta / dt) * 0.65;
    globeLastX = e.clientX;
    globeLastT = now;
    applyGlobe();
  });
  function endGlobeDrag(e) {
    if (!globeDragging) return;
    globeDragging = false;
    globe.classList.remove('dragging');
    globeResumeAt = performance.now() + 900;
    globeVel = clamp(globeVel, -1700, 1700);
    try { globe.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (e.pointerType === 'mouse' && e.type !== 'pointercancel') {
      try { globe.blur(); } catch (err) { /* ignore */ }
    }
  }
  globe.addEventListener('pointerup', endGlobeDrag);
  globe.addEventListener('pointercancel', endGlobeDrag);
  globe.addEventListener('dblclick', () => toggleGlobePaused());
  globe.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      globeRot += e.key === 'ArrowRight' ? -17 : 17;
      globeVel = 0;
      applyGlobe();
      Sound.uiTick(520);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      toggleGlobePaused();
    }
  });

  function globeLoop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - globeLast) / 1000));
    globeLast = now;
    if (!globeDragging) {
      if (Math.abs(globeVel) > 3) {
        globeRot += globeVel * dt;
        globeVel *= Math.exp(-dt * 2.3);
        applyGlobe();
      } else {
        globeVel = 0;
        if (!globePaused && now >= globeResumeAt) {
          globeRot += 7.5 * dt;
          applyGlobe();
        }
      }
    }
    requestAnimationFrame(globeLoop);
  }

  /* ---------- Page mode and new sheet ---------- */
  function setMode(mode, opts = {}) {
    const next = mode === 'sketch' ? 'sketch' : 'type';
    const changed = state.mode !== next;
    state.mode = next;
    world.classList.toggle('mode-sketch', next === 'sketch');
    world.classList.toggle('mode-type', next === 'type');
    modeType.classList.toggle('active', next === 'type');
    modeType.setAttribute('aria-selected', String(next === 'type'));
    modeSketch.classList.toggle('active', next === 'sketch');
    modeSketch.setAttribute('aria-selected', String(next === 'sketch'));
    pdfBtn.title = next === 'sketch' ? 'Export your sketch page as a PDF' : 'Export your typed document as a PDF';
    if (next === 'sketch') {
      endReturnAnimation();
      try { paperText.blur(); } catch (err) { /* ignore */ }
      carriage.style.setProperty('--carriage-x', '0px');
      redrawSketch();
      if (!opts.silent && changed) Sound.uiTick(720);
    } else {
      updateCarriage(false);
      if (!opts.silent && !opts.initial && state.lampOn) focusPaper();
      if (!opts.silent && changed) Sound.uiTick(600);
    }
    scheduleGuide();
    if (!opts.silent) saveState();
  }

  /* ---------- Live typing guide (lit line that follows the caret) ---------- */
  const caretMirror = document.createElement('div');
  caretMirror.className = 'caret-mirror';
  caretMirror.setAttribute('aria-hidden', 'true');
  document.body.appendChild(caretMirror);
  let guideRaf = 0;

  function scheduleGuide() {
    if (guideRaf) return;
    guideRaf = requestAnimationFrame(() => {
      guideRaf = 0;
      updateTypeGuide();
    });
  }

  function updateTypeGuide() {
    const on = state.mode === 'type';
    paper.classList.toggle('guide-on', on);
    if (!on) return;
    const cs = getComputedStyle(paperText);
    const props = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'textIndent', 'textTransform'];
    props.forEach(p => { caretMirror.style[p] = cs[p]; });
    caretMirror.style.whiteSpace = 'pre-wrap';
    caretMirror.style.overflowWrap = 'break-word';
    caretMirror.style.wordBreak = 'normal';
    caretMirror.style.boxSizing = 'border-box';
    caretMirror.style.width = paperText.clientWidth + 'px';
    const value = paperText.value;
    const pos = paperText.selectionStart == null ? value.length : Math.min(paperText.selectionStart, value.length);
    caretMirror.textContent = value.slice(0, pos);
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    caretMirror.appendChild(marker);
    const lineH = parseFloat(cs.lineHeight) || 26;
    let gx = marker.offsetLeft;
    let gy = marker.offsetTop + lineH - 3 - (paperText.scrollTop || 0);
    const minX = 40;
    const maxX = Math.max(minX, paperText.clientWidth - 38);
    gx = clamp(gx, minX, maxX);
    gy = clamp(gy, 118, paper.clientHeight - 8);
    paper.style.setProperty('--gx', gx.toFixed(1) + 'px');
    paper.style.setProperty('--gy', gy.toFixed(1) + 'px');
  }

  /* ---------- Documents: switching, new document, archive ---------- */
  function resetNewDocButton() {
    newDocArmed = false;
    clearTimeout(newDocTimer);
    newDocBtn.classList.remove('armed');
    newDocLabel.textContent = 'Start new document';
  }

  let newDocArmed = false;
  let newDocTimer = null;

  function updateSheetUI() {
    const filed = !!(activeDoc && activeDoc.status === 'filed');
    const stock = clamp(state.stock, 0, STOCK_MAX);
    if (paperStateChip) {
      paperStateChip.textContent = filed ? 'Filed' : 'Draft';
      paperStateChip.dataset.state = filed ? 'filed' : 'draft';
    }
    if (paperStateNote) {
      paperStateNote.textContent = filed
        ? `Filed ${docDateLabel({ createdAt: (activeDoc && activeDoc.completedAt) || Date.now() })}`
        : 'Draft · not yet filed';
      paperStateNote.dataset.state = filed ? 'filed' : 'draft';
    }
    if (paperStockNote) {
      paperStockNote.textContent = stock > 0
        ? `Blank stock · ${stock} sheet${stock === 1 ? '' : 's'} left`
        : 'Blank stock · empty';
    }
    if (paperStockCount) paperStockCount.textContent = String(stock);
    if (paperStockUnit) paperStockUnit.textContent = stock === 1 ? 'sheet' : 'sheets';
    if (paperStockBtn) {
      paperStockBtn.classList.toggle('low', stock > 0 && stock <= 3);
      paperStockBtn.classList.toggle('empty', stock === 0);
      paperStockBtn.dataset.tip = stock >= STOCK_MAX
        ? `Blank stock · ${STOCK_MAX} sheets ready`
        : `Blank stock · ${stock} left · click to refill`;
      paperStockBtn.setAttribute('aria-label', `Blank paper stock. ${stock} blank sheet${stock === 1 ? '' : 's'} left. Click to refill to ${STOCK_MAX}.`);
    }
  }

  function updatePaperHeader() {
    if (!activeDoc) return;
    paperFileNo.textContent = activeDoc.fileNo;
    paperDate.textContent = docDateLabel(activeDoc);
    updateSheetUI();
  }

  function reopenIfFiled() {
    if (!activeDoc || activeDoc.status !== 'filed') return;
    activeDoc.status = 'draft';
    activeDoc.completedAt = 0;
    activeDoc.updatedAt = Date.now();
    updateSheetUI();
    showToast(`File No. ${activeDoc.fileNo} reopened as a draft`);
  }

  function makeBlankSheet(consume = true) {
    if (consume) {
      if (state.stock <= 0) return null;
      state.stock -= 1;
    }
    const doc = makeDoc(fileNoLabel(++state.fileCounter));
    documents.push(doc);
    return doc;
  }

  function refillStock() {
    const before = state.stock;
    state.stock = STOCK_MAX;
    updateSheetUI();
    saveStateNow();
    Sound.uiTick(before >= STOCK_MAX ? 520 : 700);
    showToast(before >= STOCK_MAX
      ? `Blank stock is full · ${STOCK_MAX} sheets ready`
      : `Blank stock refilled · ${STOCK_MAX} sheets ready`);
  }

  function updateArchiveCount() {
    archiveCount.textContent = `(${documents.filter(docHasContent).length})`;
  }

  function pruneEmptyDocs() {
    if (!activeDoc) return;
    for (let i = documents.length - 1; i >= 0; i--) {
      if (documents[i] !== activeDoc && !docHasContent(documents[i])) documents.splice(i, 1);
    }
  }

  function resetSketchUndo() {
    undoStack.length = 0;
    drawing = false;
    liveStroke = null;
    activePointer = null;
  }

  function loadDocIntoDesk(doc, opts = {}) {
    if (!doc) return;
    if (!documents.includes(doc)) documents.push(doc);
    activeDoc = doc;
    strokes = doc.strokes;
    doc._strokeSig = strokesSignature(strokes);
    resetSketchUndo();
    paperText.value = doc.text || '';
    paperText.scrollTop = 0;
    try { paperText.selectionStart = paperText.selectionEnd = paperText.value.length; } catch (err) { /* ignore */ }
    updatePlaceholder();
    updateCounters(paperText.value);
    bellArmed = true;
    updateCarriage(false);
    redrawSketch();
    updatePaperHeader();
    scheduleGuide();
    if (!opts.silent) {
      saveState();
      if (state.mode === 'type' && state.lampOn) focusPaper();
    }
  }

    function startNewDocument() {
    persistDoc();
    pruneEmptyDocs();
    resetNewDocButton();
    closeArchive();
    if (!activeDoc || !docHasContent(activeDoc)) {
      if (state.mode !== 'type') setMode('type', { silent: true });
      updatePaperHeader();
      showToast(`File No. ${activeDoc ? activeDoc.fileNo : '—'} is already a blank sheet on the platen`);
      if (state.lampOn) focusPaper();
      return;
    }
    if (state.stock <= 0) {
      updateSheetUI();
      showToast('Blank stock is empty. Tap the paper stack on the desk to refill.');
      return;
    }
    const doc = makeBlankSheet(true);
    if (!doc) return;
    if (state.mode !== 'type') setMode('type', { silent: true });
    loadDocIntoDesk(doc);
    saveStateNow();
    updateSheetUI();
    Sound.uiTick(700);
    showToast(`File No. ${doc.fileNo} started · ${state.stock} blank sheet${state.stock === 1 ? '' : 's'} left`);
  }

  function completeDocument() {
    persistDoc();
    pruneEmptyDocs();
    resetNewDocButton();
    if (!activeDoc || !docHasContent(activeDoc)) {
      showToast('Type or sketch something first.');
      return;
    }
    if (activeDoc.status === 'filed') {
      showToast(`File No. ${activeDoc.fileNo} is already filed.`);
      return;
    }
    if (state.stock <= 0) {
      updateSheetUI();
      showToast('Blank stock is empty. Tap the paper stack on the desk to refill.');
      return;
    }
    const filed = activeDoc;
    filed.status = 'filed';
    filed.completedAt = Date.now();
    filed.updatedAt = Date.now();
    const doc = makeBlankSheet(true);
    if (!doc) return;
    if (state.mode !== 'type') setMode('type', { silent: true });
    loadDocIntoDesk(doc);
    saveStateNow();
    updateSheetUI();
    Sound.uiTick(720);
    Sound.bell(0.1, 0.5);
    showToast(`File No. ${filed.fileNo} filed · File No. ${doc.fileNo} started`);
  }


  function mergeRemoteSnapshot(remote) {
    if (!remote || typeof remote !== 'object' || !Array.isArray(remote.docs)) return false;
    let changed = false;
    const byId = new Map(documents.map(d => [d.id, d]));
    remote.docs.map(sanitizeDoc).filter(Boolean).slice(-200).forEach(rd => {
      const local = byId.get(rd.id);
      if (!local) {
        documents.push(rd);
        byId.set(rd.id, rd);
        changed = true;
      } else if ((rd.updatedAt || 0) > (local.updatedAt || 0)) {
        local.text = rd.text;
        local.strokes = rd.strokes;
        local.title = rd.title;
        local.createdAt = rd.createdAt;
        local.updatedAt = rd.updatedAt;
        local.fileNo = rd.fileNo;
        local.status = rd.status;
        local.completedAt = rd.completedAt;
        changed = true;
      }
    });
    if (!state.notes.trim() && typeof remote.notes === 'string' && remote.notes.trim()) {
      state.notes = remote.notes.slice(0, 8000);
      changed = true;
    }
    state.fileCounter = Math.max(state.fileCounter, Number(remote.fileCounter) || 0);
    ensureUniqueFileNos();
    const activeEmpty = activeDoc && !docHasContent(activeDoc);
    if (activeEmpty) {
      const remoteActive = remote.activeId ? documents.find(d => d.id === remote.activeId && docHasContent(d)) : null;
      const fallback = remoteActive || documents.filter(d => d !== activeDoc && docHasContent(d)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (fallback) {
        documents = documents.filter(d => d !== activeDoc);
        loadDocIntoDesk(fallback, { silent: true });
        changed = true;
      }
    } else if (activeDoc) {
      const current = documents.find(d => d.id === activeDoc.id) || activeDoc;
      loadDocIntoDesk(current, { silent: true });
    }
    if (changed) writeLocal();
    return changed;
  }

  function buildCloudSnapshot() {
    persistDoc();
    return {
      app: 'nightwriter',
      v: 2,
      updatedAt: new Date().toISOString(),
      docs: documents.filter(docHasContent).map(d => ({ id: d.id, fileNo: d.fileNo, title: d.title, text: d.text, strokes: d.strokes, status: d.status, completedAt: d.completedAt || 0, createdAt: d.createdAt, updatedAt: d.updatedAt })),
      activeId: activeDoc ? activeDoc.id : '',
      fileCounter: state.fileCounter,
      notes: state.notes
    };
  }

  function formatWhen(ts) {
    const d = new Date(ts || Date.now());
    const h24 = d.getHours();
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h = h24 % 12 || 12;
    return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${h}:${pad(d.getMinutes())} ${ap}`;
  }

  function renderArchiveList() {
    persistDoc();
    pruneEmptyDocs();
    const all = documents.filter(docHasContent);
    const filedCount = all.filter(d => d.status === 'filed').length;
    const docs = all.sort((a, b) => {
      const af = a.status === 'filed' ? 1 : 0;
      const bf = b.status === 'filed' ? 1 : 0;
      if (af !== bf) return af - bf;
      if (af) return (b.completedAt || b.updatedAt) - (a.completedAt || a.updatedAt);
      return b.updatedAt - a.updatedAt;
    });
    archiveCount.textContent = `(${docs.length})`;
    archiveTotal.textContent = docs.length
      ? `${docs.length} file${docs.length === 1 ? '' : 's'} · ${filedCount} filed`
      : '0 files';
    archiveTxtBtn.disabled = !docs.length;
    archiveList.textContent = '';
    if (!docs.length) {
      const p = document.createElement('p');
      p.className = 'archive-empty';
      p.textContent = 'No documents yet. Start typing or sketching, and each page is kept here.';
      archiveList.appendChild(p);
      return;
    }
    docs.forEach(doc => {
      const item = document.createElement('div');
      item.className = 'archive-item' + (activeDoc && doc.id === activeDoc.id ? ' active' : '');
      item.setAttribute('role', 'listitem');
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'archive-open';
      open.setAttribute('aria-label', `Open File No. ${doc.fileNo}: ${doc.title || 'Untitled page'}`);
      const top = document.createElement('span'); top.className = 'ai-top';
      const file = document.createElement('span'); file.className = 'ai-file'; file.textContent = `No. ${doc.fileNo}`;
      const title = document.createElement('span'); title.className = 'ai-title'; title.textContent = doc.title || docTitle(doc);
      top.appendChild(file);
      top.appendChild(title);
      const filed = doc.status === 'filed';
      const stateTag = document.createElement('span');
      stateTag.className = 'ai-state-tag' + (filed ? ' filed' : '');
      stateTag.textContent = filed ? 'FILED' : 'DRAFT';
      top.appendChild(stateTag);
      if (activeDoc && doc.id === activeDoc.id) {
        const tag = document.createElement('span'); tag.className = 'ai-open-tag'; tag.textContent = 'OPEN';
        top.appendChild(tag);
      }
      open.appendChild(top);
      const preview = document.createElement('span'); preview.className = 'ai-preview';
      const flat = (doc.text || '').replace(/\s+/g, ' ').trim();
      preview.textContent = flat
        ? (flat.length > 170 ? flat.slice(0, 168) + '…' : flat)
        : `Sketch page · ${doc.strokes.length} stroke${doc.strokes.length === 1 ? '' : 's'}`;
      open.appendChild(preview);
      const words = flat ? (flat.match(/\S+/g) || []).length : 0;
      const meta = document.createElement('span'); meta.className = 'ai-meta';
      const stamp = filed && doc.completedAt ? `Filed ${formatWhen(doc.completedAt)}` : `Edited ${formatWhen(doc.updatedAt)}`;
      meta.textContent = `${stamp} · ${words} word${words === 1 ? '' : 's'}`;
      open.appendChild(meta);
      open.addEventListener('click', () => openDocumentFromArchive(doc.id));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'archive-del';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete File No. ${doc.fileNo}`);
      let armed = false;
      let timer = null;
      del.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          del.classList.add('armed');
          del.textContent = 'Confirm?';
          clearTimeout(timer);
          timer = setTimeout(() => { armed = false; del.classList.remove('armed'); del.textContent = 'Delete'; }, 2800);
          return;
        }
        clearTimeout(timer);
        deleteDocument(doc.id);
      });
      item.appendChild(open);
      item.appendChild(del);
      archiveList.appendChild(item);
    });
  }

  function openDocumentFromArchive(id) {
    persistDoc();
    pruneEmptyDocs();
    if (activeDoc && activeDoc.id === id) {
      closeArchive();
      if (state.mode === 'type') focusPaper();
      return;
    }
    const doc = documents.find(d => d.id === id);
    if (!doc) return;
    if (activeDoc && !docHasContent(activeDoc)) documents = documents.filter(d => d !== activeDoc);
    loadDocIntoDesk(doc, { silent: true });
    const want = (doc.text || '').trim() ? 'type' : 'sketch';
    if (state.mode !== want) setMode(want, { silent: true });
    if (want === 'type') focusPaper();
    saveState();
    closeArchive();
    Sound.uiTick(560);
    showToast(`Opened File No. ${doc.fileNo}`);
  }

  function deleteDocument(id) {
    const idx = documents.findIndex(d => d.id === id);
    if (idx < 0) return;
    const removed = documents[idx];
    const wasActive = activeDoc && activeDoc.id === id;
    documents.splice(idx, 1);
    if (wasActive) {
      let target = documents.filter(docHasContent).sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (!target) target = makeBlankSheet(true) || makeBlankSheet(false);
      loadDocIntoDesk(target, { silent: true });
      updateSheetUI();
    }
    renderArchiveList();
    saveStateNow();
    Sound.uiTick(400);
    showToast(`File No. ${removed.fileNo} deleted`);
  }

  function openArchive() {
    if (!notesModal.hidden) closeNotes();
    saveStateNow();
    renderArchiveList();
    archiveModal.hidden = false;
    Sound.uiTick(620);
    setTimeout(() => { try { archiveClose.focus(); } catch (err) { /* ignore */ } }, 60);
  }
  function closeArchive() {
    if (archiveModal.hidden) return;
    archiveModal.hidden = true;
  }

  /* ---------- Google Sign-In + Drive sync (free, no backend) ---------- */
  const Cloud = (() => {
    const FILE_NAME = 'nightwriter-desk.json';
    const SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
    const DRIVE = 'https://www.googleapis.com/drive/v3/files';
    const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
    let token = '';
    let tokenExp = 0;
    let user = null;
    let fileId = null;
    let gisPromise = null;
    let status = 'signed-out';
    let pushTimer = null;
    let syncing = false;
    let queued = false;
    let lastSyncedAt = 0;
    let statusHandler = () => {};

    function configured() { return !!(CONFIG.googleClientId && String(CONFIG.googleClientId).trim()); }
    function getToken() { return token && Date.now() < tokenExp ? token : ''; }
    function isConnected() { return !!(user && getToken()); }
    function getUser() { return user; }
    function getStatus() { return status; }
    function getLastSync() { return lastSyncedAt; }
    function onChange(fn) { statusHandler = typeof fn === 'function' ? fn : () => {}; }
    function setStatus(next) { status = next; try { statusHandler(); } catch (err) { /* ignore */ } }
    function storedUser() { try { return JSON.parse(localStorage.getItem(GOOGLE_USER_KEY) || 'null'); } catch (err) { return null; } }
    function saveUser(u) {
      user = u;
      try { if (u) localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(u)); else localStorage.removeItem(GOOGLE_USER_KEY); } catch (err) { /* ignore */ }
    }

    function loadGis() {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
      if (gisPromise) return gisPromise;
      gisPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => { gisPromise = null; reject(new Error('gis-load')); };
        document.head.appendChild(script);
      });
      return gisPromise;
    }

    function requestToken(silent, hint) {
      return loadGis().then(() => new Promise((resolve, reject) => {
        let settled = false;
        const finish = (fn, val) => { if (settled) return; settled = true; fn(val); };
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: String(CONFIG.googleClientId).trim(),
          scope: SCOPE,
          callback: (resp) => {
            if (resp && resp.access_token) {
              token = resp.access_token;
              tokenExp = Date.now() + (Math.max(60, Number(resp.expires_in) || 3600) - 45) * 1000;
              finish(resolve, resp);
            } else {
              finish(reject, new Error('token'));
            }
          },
          error_callback: (err) => finish(reject, new Error((err && (err.type || err.message)) || 'popup'))
        });
        try {
          const opts = { prompt: silent ? '' : 'select_account' };
          if (hint) opts.login_hint = hint;
          client.requestAccess(opts);
        } catch (err) { finish(reject, err); }
      }));
    }

    async function ensureToken() {
      if (getToken()) return token;
      if (!user || !configured()) throw new Error('auth');
      try { await requestToken(true); return token; }
      catch (err) { token = ''; tokenExp = 0; setStatus('reconnect'); throw new Error('auth'); }
    }

    async function driveFetch(url, opts = {}) {
      const t = await ensureToken();
      const headers = Object.assign({}, opts.headers || {}, { Authorization: 'Bearer ' + t });
      const res = await fetch(url, Object.assign({}, opts, { headers }));
      if (res.status === 401) { token = ''; tokenExp = 0; setStatus('reconnect'); throw new Error('auth'); }
      if (!res.ok) throw new Error('drive-' + res.status);
      return res;
    }

    async function fetchProfile() {
      const res = await driveFetch('https://www.googleapis.com/oauth2/v3/userinfo');
      const data = await res.json();
      return {
        name: data.name || data.given_name || 'Writer',
        given: data.given_name || String(data.name || '').split(' ')[0] || 'Writer',
        email: data.email || '',
        picture: data.picture || '',
        sub: data.sub || ''
      };
    }

    async function findFile() {
      const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
      const res = await driveFetch(`${DRIVE}?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=10`);
      const data = await res.json();
      const files = (data.files || []).filter(f => f && f.id);
      fileId = files.length ? files[0].id : null;
      return fileId;
    }

    async function downloadRemote() {
      try {
        if (!fileId) await findFile();
        if (!fileId) return null;
        const res = await driveFetch(`${DRIVE}/${fileId}?alt=media`);
        return await res.json();
      } catch (err) {
        if (err.message === 'auth') throw err;
        return null;
      }
    }

    function multipart(metadata, jsonText) {
      const boundary = 'nightwriter' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${jsonText}\r\n--${boundary}--`;
      return { body, type: 'multipart/related; boundary=' + boundary };
    }

    async function uploadSnapshot(snap) {
      const text = JSON.stringify(snap);
      if (!fileId) await findFile();
      if (fileId) {
        const part = multipart({ name: FILE_NAME, mimeType: 'application/json' }, text);
        const res = await driveFetch(`${UPLOAD}/${fileId}?uploadType=multipart&fields=id`, { method: 'PATCH', headers: { 'Content-Type': part.type }, body: part.body });
        const data = await res.json().catch(() => ({}));
        if (data && data.id) fileId = data.id;
      } else {
        const part = multipart({ name: FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' }, text);
        const res = await driveFetch(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': part.type }, body: part.body });
        const data = await res.json();
        if (data && data.id) fileId = data.id;
      }
    }

    async function pullThenPush() {
      setStatus('syncing');
      fileId = null;
      await findFile();
      const remote = await downloadRemote();
      mergeRemoteSnapshot(remote);
      await uploadSnapshot(buildCloudSnapshot());
      lastSyncedAt = Date.now();
      setStatus('synced');
      renderAccountUI();
    }

    async function signIn() {
      if (!configured()) throw new Error('not-configured');
      setStatus('syncing');
      try {
        const hint = (storedUser() || {}).email || '';
        await requestToken(false, hint);
        const profile = await fetchProfile();
        saveUser(profile);
        await pullThenPush();
        return profile;
      } catch (err) {
        if (!user) setStatus(storedUser() ? 'reconnect' : 'signed-out');
        else if (getToken()) setStatus('error');
        else setStatus('reconnect');
        renderAccountUI();
        throw err;
      }
    }

    function signOut() {
      clearTimeout(pushTimer);
      pushTimer = null;
      queued = false;
      syncing = false;
      const t = token;
      token = '';
      tokenExp = 0;
      fileId = null;
      lastSyncedAt = 0;
      if (t && window.google && window.google.accounts && window.google.accounts.oauth2 && typeof window.google.accounts.oauth2.revoke === 'function') {
        try { window.google.accounts.oauth2.revoke(t, () => {}); } catch (err) { /* ignore */ }
      }
      saveUser(null);
      setStatus('signed-out');
      renderAccountUI();
    }

    async function resume() {
      const saved = storedUser();
      if (!saved) {
        user = null;
        setStatus('signed-out');
        renderAccountUI();
        return false;
      }
      user = saved;
      if (!configured()) {
        setStatus('reconnect');
        renderAccountUI();
        return false;
      }
      setStatus('syncing');
      renderAccountUI();
      try {
        await requestToken(true, saved.email || '');
        const profile = await fetchProfile().catch(() => saved);
        saveUser(profile);
        await pullThenPush();
        return true;
      } catch (err) {
        token = '';
        tokenExp = 0;
        setStatus('reconnect');
        renderAccountUI();
        return false;
      }
    }

    async function pushNow() {
      if (!user || !getToken()) return;
      if (syncing) { queued = true; return; }
      syncing = true;
      setStatus('syncing');
      try {
        await uploadSnapshot(buildCloudSnapshot());
        lastSyncedAt = Date.now();
        setStatus('synced');
      } catch (err) {
        setStatus(err.message === 'auth' ? 'reconnect' : 'error');
      }
      syncing = false;
      renderAccountUI();
      if (queued) { queued = false; schedulePush(700); }
    }

    function schedulePush(delay = 1400) {
      if (!user || !getToken()) return;
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => { pushTimer = null; pushNow(); }, delay);
    }

    async function syncNow() {
      if (!user) return false;
      try {
        await ensureToken();
        await pullThenPush();
        return true;
      } catch (err) {
        setStatus(err.message === 'auth' ? 'reconnect' : 'error');
        renderAccountUI();
        return false;
      }
    }

    return { configured, getUser, getStatus, getLastSync, isConnected, onChange, signIn, signOut, resume, schedulePush, syncNow };
  })();

  /* ---------- Account UI ---------- */
  function googleMark() {
    const span = document.createElement('span');
    span.className = 'g-mark';
    span.innerHTML = '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.7 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.1 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.7-.2-3.4-.5-5H24v9.5h12.4c-.5 2.9-2.1 5.3-4.6 6.9l7.5 5.8c4.4-4.1 6.8-10.1 6.8-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.2C1 16.3 0 20 0 24s1 7.7 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.7l-7.5-5.8c-2.1 1.4-4.8 2.3-8 2.3-6.3 0-11.6-3.6-13.5-8.7l-7.9 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
    return span;
  }
  function initialOf(user) { return String((user && (user.given || user.name)) || 'W').trim().charAt(0).toUpperCase() || 'W'; }
  function paintAvatar(container, user) {
    if (!container) return;
    container.textContent = '';
    if (user && user.picture) {
      const img = document.createElement('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.src = user.picture;
      img.addEventListener('error', () => { container.textContent = ''; container.textContent = initialOf(user); }, { once: true });
      container.appendChild(img);
    } else if (user) {
      container.textContent = initialOf(user);
    } else {
      container.appendChild(googleMark());
    }
  }

  function statusCopy(status, user) {
    switch (status) {
      case 'syncing':
        return {
          chip: user ? `${user.given || user.name || 'Writer'} · Syncing…` : 'Connecting…',
          text: 'Syncing your documents with Google Drive…',
          note: 'Syncing with your Google account…'
        };
      case 'synced':
        return {
          chip: `${user && (user.given || user.name) ? (user.given || user.name) : 'Writer'} · Synced`,
          text: 'All documents are synced to your Google account.',
          note: `Synced with ${user && user.email ? user.email : 'your Google account'}`
        };
      case 'reconnect':
        return {
          chip: 'Reconnect to sync',
          text: 'Your Google session expired. Reconnect to resume sync.',
          note: 'Sync paused. Reconnect Google to resume.'
        };
      case 'error':
        return {
          chip: 'Sync issue · retry',
          text: 'Google Drive could not be reached. Your files are safe on this device.',
          note: 'Sync issue. Files are saved on this device.'
        };
      default:
        return {
          chip: 'Sign in to sync',
          text: '',
          note: 'Saved on this device. Sign in with Google to sync.'
        };
    }
  }

  function renderAccountUI() {
    const user = Cloud.getUser();
    const status = Cloud.getStatus();
    const copy = statusCopy(status, user);
    const configured = Cloud.configured();
    const signedIn = !!user;
    accountBtn.hidden = !configured;
    accountBtn.dataset.status = status;
    accountLabel.textContent = copy.chip;
    accountBtn.title = signedIn ? `${user.name || ''} <${user.email || ''}> · ${copy.text || copy.note}` : 'Sign in with Google to sync your documents';
    accountBtn.setAttribute('aria-label', signedIn ? `Google account: ${user.email || user.name}. ${copy.text || copy.note}` : 'Sign in with Google to sync your documents');
    paintAvatar(accountAvatar, user);
    archiveSyncNote.textContent = configured ? copy.note : 'Saved in this browser on this device.';
    accountSignedOut.hidden = signedIn;
    accountSignedIn.hidden = !signedIn;
    accountSetup.hidden = signedIn || Cloud.configured();
    if (signedIn) {
      accountName.textContent = user.name || user.given || 'Writer';
      accountEmail.textContent = user.email || '';
      accountState.dataset.status = status === 'signed-out' ? 'reconnect' : status;
      accountStatusText.textContent = copy.text || copy.note;
      accountSyncBtn.textContent = status === 'reconnect' ? 'Reconnect Google' : 'Sync now';
      paintAvatar(accountAvatarBig, user);
    } else {
      googleBtnLabel.textContent = 'Continue with Google';
    }
  }

  function openAccount() {
    renderAccountUI();
    accountModal.hidden = false;
    Sound.uiTick(620);
    setTimeout(() => { try { (Cloud.getUser() ? accountSyncBtn : googleBtn).focus(); } catch (err) { /* ignore */ } }, 60);
  }
  function closeAccount() {
    if (accountModal.hidden) return;
    accountModal.hidden = true;
  }

  async function doGoogleSignIn() {
    if (!Cloud.configured()) {
      accountSetup.hidden = false;
      showToast('Add your free Google Client ID in config.js to turn on sign-in.');
      return;
    }
    googleBtn.disabled = true;
    googleBtnLabel.textContent = 'Connecting to Google…';
    try {
      const profile = await Cloud.signIn();
      renderAccountUI();
      showToast(`Signed in as ${profile.email}. Your documents now sync with Google.`);
      closeAccount();
    } catch (err) {
      const msg = String((err && err.message) || '');
      if (msg === 'not-configured') showToast('Add your free Google Client ID in config.js to turn on sign-in.');
      else if (/popup|closed|cancel|interaction/i.test(msg)) showToast('Google sign-in was closed or blocked. Try again.');
      else if (msg === 'gis-load') showToast('Could not load Google Sign-In. Check your connection.');
      else showToast('Google sign-in did not complete. Try again.');
      renderAccountUI();
    } finally {
      googleBtn.disabled = false;
      googleBtnLabel.textContent = 'Continue with Google';
    }
  }

  accountBtn.addEventListener('click', (e) => { openAccount(); blurOnPointer(e); });
  accountClose.addEventListener('click', closeAccount);
  accountModal.addEventListener('pointerdown', (e) => { if (e.target === accountModal) closeAccount(); });
  accountGuestBtn.addEventListener('click', closeAccount);
  googleBtn.addEventListener('click', () => { doGoogleSignIn(); });
  accountSignOutBtn.addEventListener('click', () => {
    Cloud.signOut();
    showToast('Signed out. Your documents stay on this device.');
    closeAccount();
  });
  accountSyncBtn.addEventListener('click', async () => {
    if (Cloud.getStatus() === 'reconnect') { doGoogleSignIn(); return; }
    accountSyncBtn.disabled = true;
    const ok = await Cloud.syncNow();
    accountSyncBtn.disabled = false;
    renderAccountUI();
    showToast(ok ? 'All documents synced with Google' : 'Could not sync. Check your connection and try again.');
  });

  /* ---------- Page controls: cards, archive, guide ---------- */
  modeType.addEventListener('click', (e) => {
    setMode('type');
    blurOnPointer(e);
  });
  modeSketch.addEventListener('click', (e) => {
    setMode('sketch');
    blurOnPointer(e);
  });
  inkwell.addEventListener('click', (e) => {
    setMode('sketch');
    blurOnPointer(e);
  });
  newDocBtn.addEventListener('click', (e) => {
    persistDoc();
    if (!docHasContent(activeDoc) || newDocArmed) {
      startNewDocument();
    } else {
      newDocArmed = true;
      newDocBtn.classList.add('armed');
      newDocLabel.textContent = 'Start fresh? This page is archived';
      Sound.uiTick(520);
      clearTimeout(newDocTimer);
      newDocTimer = setTimeout(resetNewDocButton, 3600);
    }
    blurOnPointer(e);
  });
  archiveBtn.addEventListener('click', (e) => { openArchive(); blurOnPointer(e); });
  archiveClose.addEventListener('click', closeArchive);
  archiveModal.addEventListener('pointerdown', (e) => { if (e.target === archiveModal) closeArchive(); });
  archiveNewBtn.addEventListener('click', () => {
    resetNewDocButton();
    startNewDocument();
  });
  archiveTxtBtn.addEventListener('click', () => { persistDoc(); exportTxt(); });
  completeDocBtn.addEventListener('click', (e) => {
    completeDocument();
    blurOnPointer(e);
  });
  paperStockBtn.addEventListener('click', (e) => {
    if (!state.lampOn) nudgeLamp();
    else refillStock();
    blurOnPointer(e);
  });

  /* ---------- Start the desk ---------- */
  function init() {
    buildClock();
    updateDate();
    updateClock();
    setInterval(updateClock, 250);

    paintQuote();
    buildTypewriter();

    Sound.setEnabled(state.soundOn);
    Sound.setStation(STATIONS[state.station]);
    applySoundUI();
    applyRadioUI();
    state.lampOn = false;
    applyLamp();

    paperText.selectionStart = paperText.selectionEnd = paperText.value.length;
    updatePlaceholder();
    updateCounters(paperText.value);
    bellArmed = true;
    updateCarriage(false);
    updatePaperHeader();
    updateArchiveCount();

    redrawSketch();
    updateSketchToolsUI();

    applyGlobePausedUI();
    applyGlobe();

    setMode(state.mode, { initial: true, silent: true });
    fitWorld();
    scheduleGuide();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleGuide()).catch(() => {});

    Cloud.onChange(renderAccountUI);
    renderAccountUI();
    Cloud.resume();

    requestAnimationFrame((t) => {
      globeLast = t;
      applyGlobe();
      requestAnimationFrame(globeLoop);
    });
  }

  init();
})();
