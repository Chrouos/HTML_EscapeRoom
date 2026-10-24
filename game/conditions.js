// The small condition language used by file unlocks, hideWhen, side
// availability and temptation triggers (design §4).
//
// ctx = { state, role }  — role is needed for { opened } conditions.

const OUTCOMES = ['accepted', 'refused', 'ignored', 'resolved'];
const KEYS = ['always', 'chapter', 'solved', 'sideSolved', 'opened', 'temptation', 'all', 'any', 'not'];

function evaluate(cond, ctx) {
  // No condition means "always".
  if (cond == null) return true;
  const { state, role } = ctx;

  if (cond.always !== undefined) return cond.always === true;
  if (cond.chapter !== undefined) return state.chapter >= cond.chapter;
  if (cond.solved !== undefined) return Boolean(state.solved[cond.solved]);
  if (cond.sideSolved !== undefined) return Boolean(state.sides[cond.sideSolved]?.solved);
  if (cond.opened !== undefined) return Boolean(role && state.opened[role]?.includes(cond.opened));
  if (cond.temptation !== undefined) return temptationMatches(state.temptations[cond.temptation], cond.outcome);
  if (cond.all !== undefined) return cond.all.every((child) => evaluate(child, ctx));
  if (cond.any !== undefined) return cond.any.some((child) => evaluate(child, ctx));
  if (cond.not !== undefined) return !evaluate(cond.not, ctx);

  throw new Error(`Unknown condition: ${JSON.stringify(cond)}`);
}

function temptationMatches(record, outcome) {
  if (!record || record.state === 'pending') return false;
  if (outcome === 'resolved') return true;
  return record.state === outcome;
}

// Walks a condition and reports problems; used by the content validator.
// refs = { steps: Set, sides: Set, files: Set, temptations: Set, maxChapter }
function checkCondition(cond, refs, where, errors) {
  if (cond == null) return;
  if (typeof cond !== 'object' || Array.isArray(cond)) {
    errors.push(`${where}: condition must be an object`);
    return;
  }
  const keys = Object.keys(cond).filter((key) => key !== 'outcome');
  if (keys.length !== 1 || !KEYS.includes(keys[0])) {
    errors.push(`${where}: unknown condition ${JSON.stringify(cond)}`);
    return;
  }
  const key = keys[0];
  const value = cond[key];
  if (key === 'chapter' && !(Number.isInteger(value) && value >= 1 && value <= refs.maxChapter)) {
    errors.push(`${where}: chapter must be 1..${refs.maxChapter}`);
  }
  if (key === 'solved' && !refs.steps.has(value)) errors.push(`${where}: unknown step "${value}"`);
  if (key === 'sideSolved' && !refs.sides.has(value)) errors.push(`${where}: unknown side "${value}"`);
  if (key === 'opened' && !refs.files.has(value)) errors.push(`${where}: unknown file "${value}"`);
  if (key === 'temptation') {
    if (!refs.temptations.has(value)) errors.push(`${where}: unknown temptation "${value}"`);
    if (!OUTCOMES.includes(cond.outcome)) errors.push(`${where}: temptation outcome must be one of ${OUTCOMES.join('/')}`);
  }
  if (key === 'all' || key === 'any') {
    if (!Array.isArray(value)) errors.push(`${where}: ${key} must be an array`);
    else value.forEach((child, index) => checkCondition(child, refs, `${where}.${key}[${index}]`, errors));
  }
  if (key === 'not') checkCondition(value, refs, `${where}.not`, errors);
}

module.exports = { evaluate, checkCondition };
