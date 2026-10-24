// The terminal pane: scrollback, prompt, input history, tab completion.
// It knows nothing about the game; shell.js decides what a line means.
import { el, sleep, reducedMotion } from './util.js';
import { sound } from './sound.js';

const MAX_LINES = 500;

export function createTerminal({ out, form, input, promptLabel, onLine, onComplete, onEscape }) {
  const history = [];
  let historyIndex = -1;
  let lineNumber = 0; // every output node gets data-n, handy for tests and debugging

  function scrollToEnd() {
    out.scrollTop = out.scrollHeight;
  }

  function trim() {
    while (out.childElementCount > MAX_LINES) out.firstElementChild.remove();
  }

  function append(node) {
    lineNumber += 1;
    node.dataset.n = String(lineNumber);
    out.append(node);
    trim();
    scrollToEnd();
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
  }

  function submitLine(raw, { echoed = false } = {}) {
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
    scrollToEnd,
    focus() {
      input.focus({ preventScroll: true });
    },
    get history() {
      return history.slice();
    }
  };
}
