// Small helpers shared by every OS module.

export const reducedMotion = (() => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
})();

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

// sessionStorage / localStorage wrappers that never throw.
export const store = {
  get(key, fallback = null, area = 'session') {
    try {
      const raw = (area === 'local' ? localStorage : sessionStorage).getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value, area = 'session') {
    try {
      (area === 'local' ? localStorage : sessionStorage).setItem(key, JSON.stringify(value));
    } catch {
      // private mode or blocked storage: the game still works, just forgets
    }
  }
};

// Server clock, corrected by the offset of the latest view.
let clockOffset = 0;
export function syncClock(serverNow) {
  if (Number.isFinite(serverNow)) clockOffset = serverNow - Date.now();
}
export function now() {
  return Date.now() + clockOffset;
}

// A 5-row block font for big ASCII text (room code, ACCESS GRANTED, logo).
const GLYPHS = {
  A: [' ### ', '#   #', '#####', '#   #', '#   #'],
  B: ['#### ', '#   #', '#### ', '#   #', '#### '],
  C: [' ####', '#    ', '#    ', '#    ', ' ####'],
  D: ['#### ', '#   #', '#   #', '#   #', '#### '],
  E: ['#####', '#    ', '#### ', '#    ', '#####'],
  F: ['#####', '#    ', '#### ', '#    ', '#    '],
  G: [' ####', '#    ', '#  ##', '#   #', ' ####'],
  H: ['#   #', '#   #', '#####', '#   #', '#   #'],
  I: ['#####', '  #  ', '  #  ', '  #  ', '#####'],
  J: ['#####', '   # ', '   # ', '#  # ', ' ##  '],
  K: ['#   #', '#  # ', '###  ', '#  # ', '#   #'],
  L: ['#    ', '#    ', '#    ', '#    ', '#####'],
  M: ['#   #', '## ##', '# # #', '#   #', '#   #'],
  N: ['#   #', '##  #', '# # #', '#  ##', '#   #'],
  O: [' ### ', '#   #', '#   #', '#   #', ' ### '],
  P: ['#### ', '#   #', '#### ', '#    ', '#    '],
  Q: [' ### ', '#   #', '# # #', '#  # ', ' ## #'],
  R: ['#### ', '#   #', '#### ', '#  # ', '#   #'],
  S: [' ####', '#    ', ' ### ', '    #', '#### '],
  T: ['#####', '  #  ', '  #  ', '  #  ', '  #  '],
  U: ['#   #', '#   #', '#   #', '#   #', ' ### '],
  V: ['#   #', '#   #', '#   #', ' # # ', '  #  '],
  W: ['#   #', '#   #', '# # #', '## ##', '#   #'],
  X: ['#   #', ' # # ', '  #  ', ' # # ', '#   #'],
  Y: ['#   #', ' # # ', '  #  ', '  #  ', '  #  '],
  Z: ['#####', '   # ', '  #  ', ' #   ', '#####'],
  0: [' ### ', '#  ##', '# # #', '##  #', ' ### '],
  1: ['  #  ', ' ##  ', '  #  ', '  #  ', ' ### '],
  2: [' ### ', '#   #', '  ## ', ' #   ', '#####'],
  3: ['#### ', '    #', ' ### ', '    #', '#### '],
  4: ['#   #', '#   #', '#####', '    #', '    #'],
  5: ['#####', '#    ', '#### ', '    #', '#### '],
  6: [' ### ', '#    ', '#### ', '#   #', ' ### '],
  7: ['#####', '    #', '   # ', '  #  ', '  #  '],
  8: [' ### ', '#   #', ' ### ', '#   #', ' ### '],
  9: [' ### ', '#   #', ' ####', '    #', ' ### '],
  '-': ['     ', '     ', '#####', '     ', '     '],
  ' ': ['   ', '   ', '   ', '   ', '   ']
};

// The same glyphs drawn as a grid of "phosphor dots", so it never depends on
// which font happens to have block characters.
export function bigTextNode(text, className = '') {
  const wrap = document.createElement('div');
  wrap.className = `big ${className}`.trim();
  wrap.setAttribute('aria-hidden', 'true');
  for (const line of String(text).toUpperCase().split('\n')) {
    const rows = ['', '', '', '', ''];
    [...line].forEach((char, index) => {
      const glyph = GLYPHS[char] || GLYPHS[' '];
      glyph.forEach((row, i) => {
        rows[i] += (index ? ' ' : '') + row;
      });
    });
    const cols = rows[0].length;
    const grid = document.createElement('div');
    grid.className = 'big-line';
    grid.style.gridTemplateColumns = `repeat(${cols}, var(--px))`;
    let html = '';
    for (const row of rows) {
      for (const c of row.padEnd(cols, ' ')) html += c === '#' ? '<i class="on"></i>' : '<i></i>';
    }
    grid.innerHTML = html;
    wrap.append(grid);
  }
  return wrap;
}

// Extra pause (ms) after the character at index i, for "spoken" typing.
// Only the end of a punctuation run pauses: 「……」 waits once, not twice.
export const PUNCT_PAUSE = { comma: 150, stop: 350, ellipsis: 550, dash: 300 };
export function punctuationPause(text, i) {
  const c = text[i];
  const next = text[i + 1];
  if (c === '…') return next === '…' ? 0 : PUNCT_PAUSE.ellipsis;
  if (c === '—') return next === '—' ? 0 : PUNCT_PAUSE.dash;
  if ('。！？!?'.includes(c)) return next && '。！？!?」』'.includes(next) ? 0 : PUNCT_PAUSE.stop;
  if ('，、,；;：:'.includes(c)) return PUNCT_PAUSE.comma;
  return 0;
}

// Chinese-friendly label for a speaker tag.
export const SPEAKER_LABEL = {
  ECHO: 'ECHO',
  ORPHEUS: 'ORPHEUS',
  RADIO: '老許',
  REC: 'REC',
  SYSTEM: 'SYS'
};

export function onceKey(code, role, name) {
  return `orpheus:${code}:${role || 'x'}:${name}`;
}

// Keeps a scrolling log on its newest line, unless the reader has moved up.
// New text also leaves a gap below, so only moving up counts as leaving. That
// is read from the position itself, not only from scroll events: those arrive a
// frame late, and a line typed letter by letter would win against the wheel.
export function stickToEnd(node, onChange = () => {}) {
  let atEnd = true;
  let lastTop = 0;
  let size = '';
  const sizeOf = () => `${node.clientWidth}x${node.clientHeight}`;
  const set = value => {
    if (value === atEnd) return;
    atEnd = value;
    onChange(atEnd);
  };
  const check = () => {
    if (node.scrollHeight - node.scrollTop - node.clientHeight < 8) set(true);
    // A new size can move it too; the observer below handles that.
    else if (node.scrollTop < lastTop - 1 && (!size || size === sizeOf())) set(false);
    lastTop = node.scrollTop;
  };
  const toEnd = () => {
    node.scrollTop = node.scrollHeight;
    lastTop = node.scrollTop;
    set(true);
  };
  // change: an edit that may itself move the position (removing old lines).
  const follow = change => {
    check();
    if (typeof change === 'function') change();
    if (atEnd) toEnd();
    return atEnd;
  };
  node.addEventListener('scroll', check);
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      size = sizeOf();
      if (atEnd) toEnd();
      else lastTop = node.scrollTop;
    }).observe(node);
  }
  return { toEnd, follow };
}
