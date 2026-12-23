// Aggregates the real game content (design §4). Each content file is owned by
// a writer; this module only stitches them together and fails loudly when a
// file is missing.

const config = {
  powerMinutes: 60,
  radioCooldownMs: 45000,
  nudgeMs: [150000, 300000],
  autoHintEvery: 3, echoObservationAfterMs: 120000,
  names: { A: '林澄', B: '周岑' }
};

const PARTS = {
  chapters: './chapters',
  npc: './npc',
  temptations: './temptations',
  endings: './endings',
  sides: './sides',
  mainFiles: './files/main',
  worldFiles: './files/world',
  sideFiles: './files/sides'
};

// True only when the content file itself is missing (not something it requires).
function isMissing(error, request) {
  return error.code === 'MODULE_NOT_FOUND' && error.message.split('\n')[0].includes(`'${request}'`);
}

// Accepts `module.exports = [...]` as well as `module.exports = { chapters: [...] }`.
function pick(mod, key) {
  if (mod && typeof mod === 'object' && !Array.isArray(mod) && Object.hasOwn(mod, key)) {
    return mod[key];
  }
  return mod;
}

function loadContent() {
  const loaded = {};
  const missing = [];
  for (const [key, request] of Object.entries(PARTS)) {
    try {
      loaded[key] = require(request);
    } catch (error) {
      if (!isMissing(error, request)) throw error;
      missing.push(`game/content/${request.slice(2)}.js`);
    }
  }
  if (missing.length > 0) {
    throw new Error(`ORPHEUS content is incomplete. Missing: ${missing.join(', ')}`);
  }

  return {
    config,
    chapters: pick(loaded.chapters, 'chapters'),
    sides: pick(loaded.sides, 'sides'),
    files: [
      ...pick(loaded.mainFiles, 'files'),
      ...pick(loaded.worldFiles, 'files'),
      ...pick(loaded.sideFiles, 'files')
    ],
    npc: pick(loaded.npc, 'npc'),
    temptations: pick(loaded.temptations, 'temptations'),
    endings: pick(loaded.endings, 'endings')
  };
}

module.exports = loadContent();
