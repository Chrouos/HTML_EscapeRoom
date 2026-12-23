// Virtual filesystem built from view.files. Only paths matter here; the
// content of each file stays on the file object from the view.

export const ROOT_DIRS = ['/case', '/private', '/logs', '/archive', '/mail', '/staff', '/evidence'];

export const DIR_LABEL = {
  '/case': '主線封條',
  '/private': '本端私人資料',
  '/logs': '系統日誌',
  '/archive': '研究檔案',
  '/mail': '內部郵件',
  '/staff': '員工雜務',
  '/evidence': '支線調查'
};

// Files the main line needs, as opposed to everyday staff paperwork.
export function isKeyFile(path) {
  return /^\/(case|private)\//.test(path);
}

function splitPath(path) {
  return String(path || '').split('/').filter(Boolean);
}

export function normalizePath(cwd, input) {
  const raw = String(input || '').trim();
  let parts;
  if (!raw || raw === '~') parts = [];
  else if (raw.startsWith('/')) parts = [];
  else parts = splitPath(cwd);
  for (const part of splitPath(raw.replace(/^~/, ''))) {
    if (part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return '/' + parts.join('/');
}

export function basename(path) {
  const parts = splitPath(path);
  return parts[parts.length - 1] || '/';
}

export function createFs() {
  let files = [];
  let byPath = new Map();
  let dirs = new Set(['/', ...ROOT_DIRS]);
  let lowerMap = new Map(); // lowercased path -> canonical path (files and dirs)

  function load(list) {
    files = Array.isArray(list) ? list.filter(file => file && file.path) : [];
    byPath = new Map(files.map(file => [file.path, file]));
    dirs = new Set(['/', ...ROOT_DIRS]);
    for (const file of files) {
      const parts = splitPath(file.path);
      for (let i = 1; i < parts.length; i += 1) dirs.add('/' + parts.slice(0, i).join('/'));
    }
    lowerMap = new Map();
    for (const d of dirs) lowerMap.set(d.toLowerCase(), d);
    for (const f of files) lowerMap.set(f.path.toLowerCase(), f.path);
  }

  // Case-insensitive lookup: returns the canonical path or null.
  function canonical(path) {
    return lowerMap.get(String(path || '').toLowerCase().replace(/\/+$/, '') || '/') || null;
  }

  // Resolve what the player typed (absolute, relative, any case, trailing slash).
  function resolve(cwd, input) {
    const wanted = normalizePath(cwd, input);
    return canonical(wanted) || wanted;
  }

  function isDir(path) {
    const real = canonical(path);
    return Boolean(real && dirs.has(real));
  }

  function getFile(path) {
    const real = canonical(path);
    return (real && byPath.get(real)) || null;
  }

  function findById(id) {
    return files.find(file => file.id === id) || null;
  }

  // Fallback for "cat wristband_scan.txt" typed from anywhere: a unique match by name.
  function findByName(name) {
    const wanted = String(name || '').toLowerCase().replace(/^.*\//, '');
    if (!wanted) return null;
    const matches = files.filter(file => basename(file.path).toLowerCase() === wanted);
    return matches.length === 1 ? matches[0] : null;
  }

  // Direct children of a directory: { dirs: [path], files: [file] }
  function list(path) {
    const dir = canonical(path) || path;
    const prefix = dir === '/' ? '/' : dir + '/';
    const childDirs = [];
    const childFiles = [];
    for (const d of dirs) {
      if (d === dir || !d.startsWith(prefix)) continue;
      if (!d.slice(prefix.length).includes('/')) childDirs.push(d);
    }
    for (const file of files) {
      if (!file.path.startsWith(prefix)) continue;
      if (!file.path.slice(prefix.length).includes('/')) childFiles.push(file);
    }
    const rootOrder = path => {
      const index = ROOT_DIRS.indexOf(path);
      return index === -1 ? 99 : index;
    };
    childDirs.sort((a, b) => rootOrder(a) - rootOrder(b) || a.localeCompare(b));
    childFiles.sort((a, b) => a.path.localeCompare(b.path));
    return { dirs: childDirs, files: childFiles };
  }

  // Tab completion for a partial path typed relative to cwd.
  function complete(cwd, partial) {
    const raw = String(partial || '');
    const slash = raw.lastIndexOf('/');
    const head = slash === -1 ? '' : raw.slice(0, slash + 1);
    const tail = slash === -1 ? raw : raw.slice(slash + 1);
    const dir = canonical(normalizePath(cwd, head || '.'));
    if (!dir || !dirs.has(dir)) return [];
    const { dirs: childDirs, files: childFiles } = list(dir);
    const names = [
      ...childDirs.map(d => basename(d) + '/'),
      ...childFiles.map(f => basename(f.path))
    ];
    const lowerTail = tail.toLowerCase();
    return names.filter(name => name.toLowerCase().startsWith(lowerTail)).map(name => head + name);
  }

  return {
    load,
    resolve,
    isDir,
    getFile,
    findById,
    findByName,
    list,
    complete,
    get files() {
      return files;
    }
  };
}
