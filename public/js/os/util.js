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
