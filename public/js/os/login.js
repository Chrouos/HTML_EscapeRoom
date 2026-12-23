// Login screen (index page and the "join this room" prompt).
// The HTML already contains every line and both forms, so it works without
// JS; this module adds the CRT power-on, the typed banner and keyboard control.
import { bigTextNode, reducedMotion, sleep } from './util.js';
import { typewrite, crtPowerOn, createSkip } from './fx.js';
import { sound } from './sound.js';

export async function startLogin() {
  const root = document.getElementById('login');
  if (!root) return;
  const screen = document.getElementById('screen');
  const logo = root.querySelector('.login-logo');
  const typed = [...root.querySelectorAll('[data-type]')];
  const reveal = [...root.querySelectorAll('[data-reveal]')];
  const createForm = document.getElementById('create-form');
  const joinForm = document.getElementById('join-form');
  const joinOpen = document.getElementById('join-open');
  const codeInput = document.getElementById('room-code');
  const mode = root.dataset.mode || 'menu';

  if (logo) logo.replaceChildren(bigTextNode('ORPHEUS'));

  function openJoin() {
    if (!joinForm) return;
    joinForm.classList.add('open');
    root.dataset.state = 'prompt';
    codeInput.focus();
    codeInput.select();
  }

  function closeJoin() {
    if (!joinForm) return;
    joinForm.classList.remove('open');
    root.dataset.state = 'menu';
    if (joinOpen) joinOpen.focus();
  }

  // A second Enter would cancel the first request, reply and all. Allow another
  // try after a few seconds in case the first really was lost.
  let sentAt = -Infinity;
  root.addEventListener('submit', event => {
    if (performance.now() - sentAt < 4000) event.preventDefault();
    else sentAt = performance.now();
  });
  window.addEventListener('pageshow', () => { sentAt = -Infinity; });

  if (joinOpen) joinOpen.addEventListener('click', openJoin);
  if (codeInput) {
    codeInput.addEventListener('input', () => {
      const caret = codeInput.selectionStart;
      codeInput.value = codeInput.value.toUpperCase().replace(/\s+/g, '');
      codeInput.setSelectionRange(caret, caret);
      sound.key();
    });
  }

  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const inPrompt = document.activeElement === codeInput;
    if (event.key === 'Escape' && inPrompt) {
      event.preventDefault();
      closeJoin();
      return;
    }
    if (mode === 'join' && event.key === 'Enter' && !event.target.closest('a, button')) {
      const form = root.querySelector('form');
      if (form) {
        event.preventDefault();
        form.requestSubmit ? form.requestSubmit() : form.submit();
      }
      return;
    }
    if (inPrompt || mode !== 'menu') return;
    if (event.key === '1' && createForm) {
      event.preventDefault();
      createForm.querySelector('button').classList.add('is-pressed');
      createForm.requestSubmit ? createForm.requestSubmit() : createForm.submit();
    } else if (event.key === '2') {
      event.preventDefault();
      openJoin();
    }
  });

  // Back here after a wrong code: no replay, straight to the prompt.
  if (mode === 'menu' && root.dataset.openPrompt === 'true') {
    openJoin();
    return;
  }

  // ---- animated intro
  const texts = typed.map(node => node.textContent);
  if (!reducedMotion) {
    typed.forEach(node => {
      node.textContent = '';
    });
    reveal.forEach(node => node.classList.add('is-hidden'));
    if (logo) logo.classList.add('is-hidden');
  }
  await crtPowerOn(screen);
  const skip = createSkip({ swallowKeys: false });
  try {
    if (logo && !reducedMotion) {
      logo.classList.remove('is-hidden');
      logo.classList.add('big-scan');
      await skip.wait(700);
    }
    for (let i = 0; i < typed.length; i += 1) {
      await typewrite(typed[i], texts[i], { speed: 10, skip });
      await skip.wait(120);
    }
    for (const node of reveal) {
      node.classList.remove('is-hidden');
      await skip.wait(90);
    }
  } finally {
    skip.dispose();
    typed.forEach((node, i) => {
      node.textContent = texts[i];
    });
    reveal.forEach(node => node.classList.remove('is-hidden'));
    if (logo) logo.classList.remove('is-hidden');
  }

  await sleep(0);
  // The player may already have pressed 1/2 during the intro: keep their focus.
  if (document.activeElement && document.activeElement !== document.body) return;
  if (mode === 'join') {
    const button = root.querySelector('#join-confirm');
    if (button) button.focus();
  } else if (codeInput && (codeInput.value || root.dataset.openPrompt === 'true')) {
    openJoin();
  } else {
    const first = root.querySelector('.menu-item');
    if (first) first.focus({ preventScroll: true });
  }
}
