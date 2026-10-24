// FILES pane: a keyboard-navigable tree built from the virtual fs.
// Click / Enter on a file asks the terminal to `cat` it.
import { el } from './util.js';
import { basename, DIR_LABEL, ROOT_DIRS } from './fs.js';

export function createTree({ root, fs, onOpenFile }) {
  const expanded = new Set(['/case', '/private']);
  let signature = '';
  let selectedId = null;
  let focusKey = null;
  let sealPath = null;

  function hasNew(dir) {
    const prefix = dir + '/';
    return fs.files.some(file => file.isNew && file.path.startsWith(prefix));
  }

  function countFiles(dir) {
    const prefix = dir + '/';
    return fs.files.filter(file => file.path.startsWith(prefix) && !file.locked).length;
  }

  function fileRow(file, branch, depth) {
    const name = basename(file.path);
    const isSeal = file.path === sealPath;
    const classes = ['tree-item', 'tree-file', `kind-${file.kind || 'text'}`];
    if (file.locked) classes.push('is-locked');
    if (file.isNew) classes.push('is-new');
    if (file.opened) classes.push('is-opened');
    if (isSeal) classes.push('is-seal');
    if (file.id === selectedId) classes.push('is-selected');
    const row = el('div', {
      class: classes.join(' '),
      role: 'treeitem',
      tabindex: '-1',
      'aria-level': String(depth + 1),
      'aria-disabled': file.locked ? 'true' : null,
      'aria-selected': file.id === selectedId ? 'true' : 'false',
      title: file.locked ? '尚未解鎖' : `${file.title || name} — cat ${file.path}`,
      dataset: { key: file.path, fileId: file.id, kind: 'file' }
    },
    el('span', { class: 'tree-branch', 'aria-hidden': 'true', text: branch }),
    el('span', { class: 'tree-name', text: file.locked ? `░ ${name}` : name }));
    if (isSeal) row.append(el('span', { class: 'tree-mark seal-mark', text: '◀ 待解鎖' }));
    else if (file.locked) row.append(el('span', { class: 'tree-mark', text: '[鎖]' }));
    else if (file.isNew) row.append(el('span', { class: 'tree-mark new-mark', text: '●', title: '新檔案' }));
    return row;
  }

  function dirRow(dir, depth) {
    const open = expanded.has(dir);
    const count = countFiles(dir);
    const row = el('div', {
      class: `tree-item tree-dir ${hasNew(dir) ? 'has-new' : ''}`,
      role: 'treeitem',
      tabindex: '-1',
      'aria-level': String(depth + 1),
      'aria-expanded': open ? 'true' : 'false',
      title: DIR_LABEL[dir] || dir,
      dataset: { key: dir, kind: 'dir' }
    },
    el('span', { class: 'tree-caret', 'aria-hidden': 'true', text: open ? '▾' : '▸' }),
    el('span', { class: 'tree-name', text: `${basename(dir)}/` }),
    el('span', { class: 'tree-count', text: String(count) }));
    if (DIR_LABEL[dir]) row.append(el('span', { class: 'tree-label', text: DIR_LABEL[dir] }));
    if (hasNew(dir) && !open) row.append(el('span', { class: 'tree-mark new-mark', text: '●' }));
    return row;
  }

  function build(dir, depth, container) {
    const { dirs, files } = fs.list(dir);
    const entries = [...dirs.map(d => ({ dir: d })), ...files.map(f => ({ file: f }))];
    entries.forEach((entry, i) => {
      const last = i === entries.length - 1;
      if (entry.dir) {
        container.append(dirRow(entry.dir, depth));
        if (expanded.has(entry.dir)) {
          const group = el('div', { role: 'group', class: 'tree-group' });
          build(entry.dir, depth + 1, group);
          container.append(group);
        }
      } else {
        container.append(fileRow(entry.file, last ? '└─' : '├─', depth));
      }
    });
  }

  function items() {
    return [...root.querySelectorAll('[role="treeitem"]')];
  }

  function render(force = false) {
    const sig = JSON.stringify([
      fs.files.map(f => [f.id, f.path, f.locked, f.isNew, f.opened]),
      [...expanded], selectedId, sealPath
    ]);
    if (!force && sig === signature) return;
    signature = sig;
    const hadFocus = root.contains(document.activeElement);
    const frag = document.createDocumentFragment();
    build('/', 0, frag);
    root.replaceChildren(frag);
    const list = items();
    const target = list.find(item => item.dataset.key === focusKey) || list[0];
    if (target) {
      target.tabIndex = 0;
      if (hadFocus) target.focus({ preventScroll: true });
    }
  }

  function setFocus(item) {
    if (!item) return;
    items().forEach(node => {
      node.tabIndex = -1;
    });
    item.tabIndex = 0;
    focusKey = item.dataset.key;
    item.focus({ preventScroll: false });
  }

  function toggle(dir, open) {
    const want = open === undefined ? !expanded.has(dir) : open;
    if (want) expanded.add(dir);
    else expanded.delete(dir);
    focusKey = dir;
    render(true);
  }

  function activate(item) {
    if (!item) return;
    focusKey = item.dataset.key;
    if (item.dataset.kind === 'dir') {
      toggle(item.dataset.key);
      return;
    }
    const file = fs.findById(item.dataset.fileId);
    if (!file) return;
    if (file.locked) {
      onOpenFile(file);
      return;
    }
    onOpenFile(file);
  }

  root.addEventListener('click', event => {
    const item = event.target.closest('[role="treeitem"]');
    if (!item) return;
    activate(item);
  });

  root.addEventListener('keydown', event => {
    const list = items();
    const current = event.target.closest('[role="treeitem"]');
    const index = list.indexOf(current);
    if (index === -1) return;
    const key = event.key;
    if (key === 'ArrowDown') setFocus(list[Math.min(list.length - 1, index + 1)]);
    else if (key === 'ArrowUp') setFocus(list[Math.max(0, index - 1)]);
    else if (key === 'Home') setFocus(list[0]);
    else if (key === 'End') setFocus(list[list.length - 1]);
    else if (key === 'ArrowRight' && current.dataset.kind === 'dir') toggle(current.dataset.key, true);
    else if (key === 'ArrowLeft') {
      if (current.dataset.kind === 'dir' && expanded.has(current.dataset.key)) toggle(current.dataset.key, false);
      else {
        const parent = current.dataset.key.replace(/\/[^/]+$/, '');
        const parentItem = list.find(item => item.dataset.key === parent);
        if (parentItem) setFocus(parentItem);
      }
    } else if (key === 'Enter' || key === ' ') activate(current);
    else return;
    event.preventDefault();
  });

  root.addEventListener('focusin', event => {
    const item = event.target.closest('[role="treeitem"]');
    if (item) focusKey = item.dataset.key;
  });

  return {
    update({ seal }) {
      sealPath = seal || null;
      // Folders that just received something new open themselves once.
      for (const dir of ROOT_DIRS) {
        if (hasNew(dir) && !expanded.has(`seen:${dir}`)) {
          expanded.add(dir);
          expanded.add(`seen:${dir}`);
        }
      }
      if (sealPath) expanded.add(sealPath.replace(/\/[^/]+$/, '') || '/');
      render();
    },
    select(fileId) {
      selectedId = fileId;
      const file = fs.findById(fileId);
      if (file) {
        const parent = file.path.replace(/\/[^/]+$/, '');
        expanded.add(parent);
        focusKey = file.path;
      }
      render();
    },
    focus() {
      const list = items();
      const target = list.find(item => item.tabIndex === 0) || list[0];
      if (target) target.focus();
    }
  };
}
