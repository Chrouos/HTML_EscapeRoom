// Content validation (design §7). Returns { errors, warnings } as readable
// strings; scripts/validate-content.js prints them and sets the exit code.

const { checkCondition } = require('./conditions');
const { normalizeAnswer } = require('./normalize');

const ROOT_FOLDERS = ['case', 'private', 'logs', 'archive', 'mail', 'staff', 'evidence'];
const FILE_KINDS = ['text', 'lock', 'case', 'audio', 'image', 'mail'];
const SPEAKERS = ['ECHO', 'ORPHEUS', 'RADIO', 'REC', 'SYSTEM', '老許'];
const AUDIENCES = ['both', 'A', 'B'];
const ENDING_IDS = ['split', 'comply', 'truth', 'resist', 'containment'];
const POWER_KEYS = ['45', '30', '15', '5', '0'];
const NPC_LINE_LIMIT = 90;
const PATH_MENTION = new RegExp(`/(?:${ROOT_FOLDERS.join('|')})/[A-Za-z0-9_.\\-/]*[A-Za-z0-9_\\-]\\.[A-Za-z0-9]+`, 'g');

function validateContent(content) {
  const errors = [];
  const warnings = [];
  const error = (message) => errors.push(message);
  const warn = (message) => warnings.push(message);

  for (const key of ['config', 'chapters', 'sides', 'files', 'npc', 'temptations', 'endings']) {
    if (!content || content[key] == null) error(`content.${key} is missing`);
  }
  if (errors.length > 0) return { errors, warnings };

  const { chapters, sides, files, npc, temptations, endings } = content;
  const steps = chapters.flatMap((chapter) => chapter.steps || []);

  // ---------- ids ----------
  const refs = {
    steps: new Set(),
    sides: new Set(),
    files: new Set(),
    temptations: new Set(),
    maxChapter: chapters.length + 1
  };
  const seen = new Set();
  function registerId(id, kind, bucket) {
    if (typeof id !== 'string' || id === '') return error(`${kind} without an id`);
    if (seen.has(id)) error(`duplicate id "${id}" (${kind})`);
    seen.add(id);
    if (bucket) bucket.add(id);
  }
  chapters.forEach((chapter) => registerId(chapter.id, 'chapter'));
  steps.forEach((step) => registerId(step.id, 'step', refs.steps));
  sides.forEach((side) => registerId(side.id, 'side', refs.sides));
  files.forEach((file) => registerId(file.id, 'file', refs.files));
  temptations.forEach((temptation) => registerId(temptation.id, 'temptation', refs.temptations));

  const filesById = new Map(files.map((file) => [file.id, file]));
  const condition = (cond, where) => checkCondition(cond, refs, where, errors);

  // ---------- lines ----------
  function checkLines(lines, where, { allowSender = false, allowStrings = true } = {}) {
    if (lines == null) return;
    const list = Array.isArray(lines) ? lines : [lines];
    list.forEach((line, index) => {
      const at = `${where}[${index}]`;
      if (typeof line === 'string') {
        if (!allowStrings) error(`${at}: expected a line object`);
        if (line.trim() === '') error(`${at}: empty text`);
        else if (line.length > NPC_LINE_LIMIT) warn(`${at}: ${line.length} chars (limit ${NPC_LINE_LIMIT})`);
        return;
      }
      if (!line || typeof line.text !== 'string' || line.text.trim() === '') return error(`${at}: missing text`);
      if (line.speaker && !SPEAKERS.includes(line.speaker)) error(`${at}: unknown speaker "${line.speaker}"`);
      const audiences = allowSender ? [...AUDIENCES, 'sender'] : AUDIENCES;
      if (line.audience && !audiences.includes(line.audience)) error(`${at}: bad audience "${line.audience}"`);
      if (line.delay != null && !(typeof line.delay === 'number' && line.delay >= 0)) error(`${at}: delay must be a number >= 0`);
      condition(line.when, `${at}.when`);
      if (line.text.length > NPC_LINE_LIMIT) warn(`${at}: ${line.text.length} chars (limit ${NPC_LINE_LIMIT})`);
    });
  }

  function checkHints(hints, where) {
    if (!Array.isArray(hints) || hints.length !== 3) error(`${where}: needs exactly 3 hints`);
    else checkLines(hints, `${where}.hints`);
  }

  function checkClues(clueFiles, where, { strict }) {
    const ids = clueFiles || [];
    ids.filter((id) => !filesById.has(id)).forEach((id) => error(`${where}: unknown clue file "${id}"`));
    const clues = ids.map((id) => filesById.get(id)).filter(Boolean);
    for (const role of ['A', 'B']) {
      if (!clues.some((file) => file.audience === role || file.audience === 'both' || !file.audience)) {
        (strict ? error : warn)(`${where}: no clue file visible to ${role}`);
      }
    }
  }

  // ---------- chapters & steps ----------
  chapters.forEach((chapter, index) => {
    const where = `chapter ${chapter.id}`;
    if (chapter.number !== index + 1) error(`${where}: number should be ${index + 1}`);
    if (!chapter.title) error(`${where}: missing title`);
    if (!Array.isArray(chapter.steps) || chapter.steps.length === 0) error(`${where}: has no steps`);
    if (!Array.isArray(chapter.card) || chapter.card.length === 0) warn(`${where}: empty card`);
    checkLines(chapter.onStart, `${where}.onStart`);
    checkLines(chapter.onComplete, `${where}.onComplete`);
    if (!files.some((file) => file.kind === 'lock' && file.sealFor === chapter.id)) {
      error(`${where}: no seal file (kind 'lock', sealFor '${chapter.id}')`);
    }

    const parallelGroups = new Map();
    chapter.steps.forEach((step, stepIndex) => {
      if (step.parallelGroup === undefined) return;
      if (typeof step.parallelGroup !== 'string' || step.parallelGroup.trim() === '') {
        error(`step ${step.id}: parallelGroup must be a non-empty string`);
        return;
      }
      const indexes = parallelGroups.get(step.parallelGroup) || [];
      indexes.push(stepIndex);
      parallelGroups.set(step.parallelGroup, indexes);
    });
    for (const [group, indexes] of parallelGroups) {
      if (indexes.length < 2) {
        error(`${where}: parallelGroup "${group}" needs at least 2 steps`);
        continue;
      }
      if (indexes.at(-1) - indexes[0] + 1 !== indexes.length) {
        error(`${where}: parallelGroup "${group}" steps must be contiguous`);
      }
    }
  });

  steps.forEach((step) => {
    const where = `step ${step.id}`;
    if (!step.title || !step.prompt) error(`${where}: needs title and prompt`);
    if (step.mode && !['single', 'joint'].includes(step.mode)) error(`${where}: bad mode "${step.mode}"`);
    if (step.switchboard && (step.id !== 'ch1.startup' || step.mode !== 'joint' || step.kind !== 'answer'
      || !Array.isArray(step.answers) || !step.answers.includes('AUX CORE EMERGENCY'))) {
      error(`${where}: switchboard requires the joint startup step and its expected sequence`);
    }
    if (step.kind === 'choice') {
      if (!Array.isArray(step.choices) || step.choices.length < 2) error(`${where}: choice step needs choices`);
      const answers = [...(step.answers || [])].sort().join('|');
      if (answers !== [...(step.choices || [])].sort().join('|')) error(`${where}: choice answers must equal choices`);
      for (const key of Object.keys(step.onSolveByChoice || {})) {
        if (!(step.choices || []).includes(key)) error(`${where}: onSolveByChoice has unknown choice "${key}"`);
        checkLines(step.onSolveByChoice[key], `${where}.onSolveByChoice.${key}`);
      }
    } else if (step.kind && step.kind !== 'answer') {
      error(`${where}: bad kind "${step.kind}"`);
    } else if (!Array.isArray(step.answers) || step.answers.length === 0) {
      error(`${where}: needs answers`);
    }
    checkClues(step.clueFiles, where, { strict: true });
    checkHints(step.hints, where);
    if (!Array.isArray(step.nudges) || step.nudges.length !== 2) error(`${where}: needs exactly 2 nudges`);
    else checkLines(step.nudges, `${where}.nudges`);
    checkLines(step.onSolve, `${where}.onSolve`);
    if (step.onSolveWhen !== undefined && !Array.isArray(step.onSolveWhen)) {
      error(`${where}.onSolveWhen: must be an array`);
    } else {
      (step.onSolveWhen || []).forEach((variant, index) => {
        if (!variant || !variant.when) error(`${where}.onSolveWhen[${index}]: needs when condition`);
        else condition(variant.when, `${where}.onSolveWhen[${index}].when`);
        checkLines(variant?.lines, `${where}.onSolveWhen[${index}].lines`);
      });
    }
  });

  // ---------- sides ----------
  sides.forEach((side) => {
    const where = `side ${side.id}`;
    condition(side.available, `${where}.available`);
    if (!Array.isArray(side.answers) || side.answers.length === 0) error(`${where}: needs answers`);
    if (!side.evidence?.title || !side.evidence?.summary) error(`${where}: evidence needs title and summary`);
    checkClues(side.clueFiles, where, { strict: false });
    checkHints(side.hints, where);
    checkLines(side.onSolve, `${where}.onSolve`);
    if (!files.some((file) => file.kind === 'case' && file.caseFor === side.id)) {
      error(`${where}: no case file (kind 'case', caseFor '${side.id}')`);
    }
  });

  // ---------- files ----------
  files.forEach((file) => {
    const where = `file ${file.id}`;
    const folder = String(file.path || '').split('/')[1];
    if (!file.path || !file.path.startsWith('/') || !ROOT_FOLDERS.includes(folder)) {
      error(`${where}: path "${file.path}" must start with /${ROOT_FOLDERS.join(', /')}`);
    }
    if (file.audience && !AUDIENCES.includes(file.audience)) error(`${where}: bad audience "${file.audience}"`);
    if (file.kind && !FILE_KINDS.includes(file.kind)) error(`${where}: bad kind "${file.kind}"`);
    if (!file.title) error(`${where}: missing title`);
    if (typeof file.body !== 'string') error(`${where}: body must be a string`);
    condition(file.unlock, `${where}.unlock`);
    condition(file.hideWhen, `${where}.hideWhen`);
    if (file.kind === 'lock' && !chapters.some((chapter) => chapter.id === file.sealFor)) {
      error(`${where}: sealFor "${file.sealFor}" is not a chapter`);
    }
    if (file.kind === 'case' && !refs.sides.has(file.caseFor)) error(`${where}: caseFor "${file.caseFor}" is not a side`);
    for (const id of [].concat(file.revealsAnswerOf || [])) {
      if (!refs.steps.has(id) && !refs.sides.has(id)) error(`${where}: revealsAnswerOf unknown "${id}"`);
    }
    checkLines(file.onOpen, `${where}.onOpen`);
  });

  // Same path for the same role must be a deliberate variant (different conditions).
  for (let i = 0; i < files.length; i += 1) {
    for (let j = i + 1; j < files.length; j += 1) {
      const a = files[i];
      const b = files[j];
      if (a.path !== b.path) continue;
      const overlap = a.audience === b.audience || [a.audience, b.audience].includes('both') || !a.audience || !b.audience;
      if (!overlap) continue;
      const sameRules = JSON.stringify([a.unlock, a.hideWhen]) === JSON.stringify([b.unlock, b.hideWhen]);
      // A file marked `variantOf` the other is an intended swap (e.g. a temptation effect).
      const declaredVariant = a.variantOf === b.id || b.variantOf === a.id;
      if (declaredVariant && !sameRules) continue;
      (sameRules ? error : warn)(`files ${a.id} and ${b.id} share path ${a.path}`);
    }
  }

  // ---------- temptations ----------
  temptations.forEach((temptation) => {
    const where = `temptation ${temptation.id}`;
    if (!['A', 'B'].includes(temptation.role)) error(`${where}: role must be A or B`);
    condition(temptation.trigger, `${where}.trigger`);
    if (!temptation.title) error(`${where}: missing title`);
    if (!Array.isArray(temptation.message) || temptation.message.length === 0) error(`${where}: needs message lines`);
    checkLines(temptation.message, `${where}.message`);
    for (const option of ['accept', 'refuse']) {
      if (!temptation.options?.[option]?.label) error(`${where}: options.${option}.label missing`);
      checkLines(temptation.options?.[option]?.reply, `${where}.options.${option}.reply`);
    }
    for (const outcome of ['accepted', 'refused', 'ignored']) {
      if (typeof temptation.debrief?.[outcome] !== 'string' || temptation.debrief[outcome].trim() === '') {
        error(`${where}: debrief.${outcome} missing`);
      }
    }
  });

  // ---------- endings ----------
  for (const id of ENDING_IDS) {
    const ending = endings[id];
    if (!ending) {
      error(`ending ${id} is missing`);
      continue;
    }
    if (!ending.title) error(`ending ${id}: missing title`);
    if (!Array.isArray(ending.lines) || ending.lines.length === 0) error(`ending ${id}: needs lines`);
    if (ending.routeLines !== undefined && (!Array.isArray(ending.routeLines) || ending.routeLines.length === 0)) {
      error(`ending ${id}: routeLines must be a non-empty array`);
    } else if (ending.routeLines) checkLines(ending.routeLines, `ending ${id}.routeLines`);
  }
  if (endings.split && (!endings.split.variants?.aComplied || !endings.split.variants?.bComplied)) {
    error('ending split: needs variants.aComplied and variants.bComplied');
  }

  // ---------- npc ----------
  if (!Array.isArray(npc.join) || npc.join.length === 0) error('npc.join: needs lines');
  checkLines(npc.join, 'npc.join');
  for (const key of POWER_KEYS) {
    if (!npc.power?.[key]) error(`npc.power.${key} missing`);
    else checkLines(npc.power[key], `npc.power.${key}`);
  }
  for (const key of ['wrongAnswer', 'radioIdle', 'jointMismatch', 'finalOpen']) {
    if (!npc[key] || (Array.isArray(npc[key]) && npc[key].length === 0)) error(`npc.${key}: needs lines`);
    checkLines(npc[key], `npc.${key}`);
  }
  checkLines(npc.mirrorRecovered, 'npc.mirrorRecovered');
  checkLines(npc.radioFinal, 'npc.radioFinal');
  checkLines(npc.radioRunning, 'npc.radioRunning');
  if (npc.radioLateCase && !npc.radioLateCase.includes('{title}')) error('npc.radioLateCase: needs {title}');
  checkLines(npc.radioPaused, 'npc.radioPaused');
  if (npc.laoxuReplies) {
    for (const pool of ['questions', 'told', 'held', 'others']) {
      if (!npc.laoxuReplies[pool]?.length) error(`npc.laoxuReplies.${pool}: needs lines`);
      checkLines(npc.laoxuReplies[pool], `npc.laoxuReplies.${pool}`);
    }
    for (const entry of npc.laoxuReplies.about || []) {
      if (!entry.keywords?.length || !entry.lines?.length) error('npc.laoxuReplies.about: needs keywords and lines');
      checkLines(entry.lines, 'npc.laoxuReplies.about');
    }
    if (!(npc.laoxuReplies.cooldownMs > 0)) error('npc.laoxuReplies: needs cooldownMs');
  }
  if (npc.echoReplies) {
    for (const pool of ['questions', 'others', 'silent']) {
      if (!npc.echoReplies[pool]?.length) error(`npc.echoReplies.${pool}: needs lines`);
      checkLines([].concat(npc.echoReplies[pool] || []), `npc.echoReplies.${pool}`);
    }
    if (!(npc.echoReplies.cooldownMs > 0)) error('npc.echoReplies: needs cooldownMs');
  }
  if (npc.smallTalkPause && !refs.sides.has(npc.smallTalkPause.side)) {
    error(`npc.smallTalkPause: unknown side "${npc.smallTalkPause.side}"`);
  }
  for (const key of ['radioCooldown', 'jointWaiting', 'finalWaiting']) {
    if (!npc[key]) error(`npc.${key} missing`);
  }
  const reactionIds = new Set();
  (npc.chatReactions || []).forEach((reaction, index) => {
    const where = `npc.chatReactions[${reaction.id || index}]`;
    if (!reaction.id) error(`${where}: missing id`);
    if (reactionIds.has(reaction.id)) error(`${where}: duplicate id`);
    reactionIds.add(reaction.id);
    if (!Array.isArray(reaction.keywords) || reaction.keywords.length === 0) error(`${where}: needs keywords`);
    if (!SPEAKERS.includes(reaction.speaker)) error(`${where}: unknown speaker "${reaction.speaker}"`);
    if (!['sender', 'both'].includes(reaction.audience)) error(`${where}: audience must be sender or both`);
    condition(reaction.when, `${where}.when`);
    checkLines(reaction.lines, `${where}.lines`);
    checkLines(reaction.again, `${where}.again`);
  });

  // ---------- answers in file bodies ----------
  const order = new Map();
  chapters.forEach((chapter) => chapter.steps.forEach((step) => order.set(step.id, { index: order.size, chapter: chapter.number })));

  function impliesSolved(cond, stepId) {
    if (!cond) return false;
    const target = order.get(stepId);
    if (cond.solved) return (order.get(cond.solved)?.index ?? -1) >= target.index;
    if (cond.chapter) return cond.chapter > target.chapter;
    if (cond.all) return cond.all.some((child) => impliesSolved(child, stepId));
    if (cond.any) return cond.any.length > 0 && cond.any.every((child) => impliesSolved(child, stepId));
    return false;
  }

  for (const step of steps) {
    if (step.kind === 'choice') continue;
    const needles = new Set();
    for (const answer of step.answers || []) {
      const normalized = normalizeAnswer(answer);
      needles.add(normalized);
      if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) needles.add(normalized.replace(/-/g, '/'));
    }
    for (const file of files) {
      const allowed = [].concat(file.revealsAnswerOf || []).includes(step.id) || impliesSolved(file.unlock, step.id);
      if (allowed) continue;
      const body = String(file.body || '').toUpperCase();
      const hit = [...needles].find((needle) => needle && body.includes(needle));
      if (hit) error(`file ${file.id}: body contains the answer of ${step.id} ("${hit}") before it is solved (add revealsAnswerOf if intended)`);
    }
  }

  // ---------- mentioned paths must exist ----------
  const paths = new Set(files.map((file) => file.path));
  const skipKeys = new Set(['path', 'audioUrl', 'imageUrl', 'id']);
  function scan(value, where) {
    if (typeof value === 'string') {
      for (const match of value.match(PATH_MENTION) || []) {
        if (!paths.has(match)) error(`${where}: mentions ${match}, which is not a content file`);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => scan(item, `${where}[${index}]`));
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (!skipKeys.has(key)) scan(child, `${where}.${key}`);
      }
    }
  }
  chapters.forEach((chapter) => scan(chapter, `chapter ${chapter.id}`));
  sides.forEach((side) => scan(side, `side ${side.id}`));
  files.forEach((file) => scan(file, `file ${file.id}`));
  temptations.forEach((temptation) => scan(temptation, `temptation ${temptation.id}`));
  scan(npc, 'npc');
  scan(endings, 'endings');

  return { errors, warnings };
}

module.exports = { validateContent, ROOT_FOLDERS };
