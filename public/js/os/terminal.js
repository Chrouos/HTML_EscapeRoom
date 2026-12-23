// The terminal pane: scrollback, prompt, input history, tab completion.
// It knows nothing about the game; shell.js decides what a line means.
import { el, sleep, reducedMotion, stickToEnd } from './util.js';
import { sound } from './sound.js';

const MAX_LINES = 500;

export function createTerminal({ out, form, input, promptLabel, onLine, onComplete, onEscape }) {
  const history = [];
  let historyIndex = -1;
  let shellPlaceholder = null; // kept while a seal asks for an answer
  let lineNumber = 0; // every output node gets data-n, handy for tests and debugging

  const { toEnd: scrollToEnd, follow } = stickToEnd(out);

  function trim() {
    while (out.childElementCount > MAX_LINES) out.firstElementChild.remove();
  }

  function append(node) {
    lineNumber += 1;
    node.dataset.n = String(lineNumber);
    follow(() => {
      out.append(node);
      trim();
    });
    return node;
  }

  function print(text = '', cls = '') {
    return append(el('div', { class: `t-line ${cls}`.trim() }, String(text)));
  }

  function printLines(lines, cls = '') {
    lines.forEach(line => print(line, cls));
  }

  function echo(line) {
    return append(el('div', { class: 't-line t-echo' },
      el('span', { class: 't-echo-prompt', text: promptLabel.textContent + ' ' }), line));
  }

  function clear() {
    out.replaceChildren();
  }

  function setPrompt(text, mode = 'shell') {
    promptLabel.textContent = text;
    form.dataset.mode = mode;
    if (mode === 'shell') input.placeholder = shellPlaceholder ?? input.placeholder;
    else {
      shellPlaceholder ??= input.placeholder;
      input.placeholder = '輸入答案，按 Enter 送出';
    }
  }

  function submitLine(raw, { echoed = false } = {}) {
    scrollToEnd(); // the player's own command: show what it does
    const line = raw.replace(/\s+$/, '');
    if (!echoed) echo(line);
    if (line.trim()) {
      if (history[history.length - 1] !== line) history.push(line);
      if (history.length > 100) history.shift();
    }
    historyIndex = -1;
    return onLine(line);
  }

  // Types a command into the input (as if by hand), then runs it.
  // Types a command into the scrollback (as if by hand), then runs it.
  // It never touches the input field, so the player's own typing is safe.
  // Several clicks in a row run one after another.
  let typeChain = Promise.resolve();
  function typeCommand(command) {
    typeChain = typeChain.then(async () => {
      scrollToEnd();
      const text = el('span', { class: 't-echo-cmd' });
      append(el('div', { class: 't-line t-echo' },
        el('span', { class: 't-echo-prompt', text: promptLabel.textContent + ' ' }), text));
      if (!reducedMotion) {
        for (const char of command) {
          text.textContent += char;
          sound.key();
          await sleep(char === ' ' ? 22 : 12);
        }
        await sleep(70);
      } else {
        text.textContent = command;
      }
      await submitLine(command, { echoed: true });
    }).catch(() => {});
    return typeChain;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = input.value;
    input.value = '';
    submitLine(value);
  });

  input.addEventListener('keydown', event => {
    // Arrow keys, Tab and Esc belong to the input method while composing.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.length) return;
      event.preventDefault();
      if (event.key === 'ArrowUp') {
        historyIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      } else if (historyIndex !== -1) {
        historyIndex += 1;
        if (historyIndex >= history.length) historyIndex = -1;
      }
      input.value = historyIndex === -1 ? '' : history[historyIndex];
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
      return;
    }
    if (event.key === 'Tab' && !event.shiftKey && input.value.trim()) {
      const result = onComplete(input.value);
      if (!result) return; // nothing to complete: let Tab move focus
      event.preventDefault();
      if (result.line !== undefined) input.value = result.line;
      if (result.candidates && result.candidates.length > 1) {
        print(result.candidates.join('    '), 't-dim');
      }
      return;
    }
    if (event.key === 'Escape') {
      if (onEscape()) event.preventDefault();
      return;
    }
    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      clear();
      return;
    }
    if (event.key.length === 1) sound.key();
  });

  // Clicking empty terminal space focuses the prompt (unless selecting text).
  out.addEventListener('click', event => {
    if (window.getSelection && String(window.getSelection())) return;
    // Most buttons print their result below; the audio player acts in place.
    if (event.target.closest('button') && !event.target.closest('.frame-player')) scrollToEnd();
    if (event.target.closest('button, a, input, audio')) return;
    input.focus({ preventScroll: true });
  });

  return {
    print,
    printLines,
    append,
    echo,
    clear,
    setPrompt,
    typeCommand,
    // Shell modes (notably the parallel investigation seal) need to move a
    // player's unfinished answer between local prompts without reaching into
    // the terminal DOM.  Keep this tiny API deliberately value-oriented so
    // other terminal behaviour stays private.
    getInputValue() {
      return input.value;
    },
    setInputValue(value = '') {
      input.value = String(value);
    },
    scrollToEnd,
    follow,
    focus() {
      input.focus({ preventScroll: true });
    },
    get history() {
      return history.slice();
    }
  };
}
