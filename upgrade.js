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
