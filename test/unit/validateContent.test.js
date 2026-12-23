const test = require('node:test');
const assert = require('node:assert/strict');
const content = require('../fixtures/content');
const { validateContent } = require('../../game/validateContent');

function clone() {
  return structuredClone(content);
}

test('the fixture content is valid', () => {
  const { errors } = validateContent(content);
  assert.deepEqual(errors, []);
});

test('reports broken references, hint counts and missing seals', () => {
  const broken = clone();
  broken.chapters[0].steps[0].clueFiles = ['f.a.wristband', 'f.ghost'];
  broken.chapters[0].steps[1].hints = ['only one'];
  broken.files = broken.files.filter((file) => file.id !== 'f.case.ch3');
  broken.files.find((file) => file.id === 'f.a.rule').unlock = { solved: 'ch9.nothing' };
  broken.temptations[0].trigger = { temptation: 'zz', outcome: 'accepted' };
  broken.sides[0].hints = [];
  const { errors } = validateContent(broken);
  const text = errors.join('\n');
  assert.match(text, /unknown clue file "f\.ghost"/);
  assert.match(text, /step ch1\.identity: no clue file visible to B/);
  assert.match(text, /step ch1\.startup: needs exactly 3 hints/);
  assert.match(text, /chapter ch3: no seal file/);
  assert.match(text, /unknown step "ch9\.nothing"/);
  assert.match(text, /unknown temptation "zz"/);
  assert.match(text, /side s1: needs exactly 3 hints/);
});

test('reports duplicate ids', () => {
  const broken = clone();
  broken.files.push({ ...broken.files[0] });
  assert.match(validateContent(broken).errors.join('\n'), /duplicate id "f\.case\.ch1"/);
});

test('validates switchboard configuration and conditional chat references', () => {
  const broken = clone();
  broken.chapters[0].steps[1].switchboard = true;
  broken.chapters[0].steps[1].mode = 'single';
  broken.npc.chatReactions[0].when = { sideSolved: 'missing' };
  broken.endings.split.routeLines = [];
  const errors = validateContent(broken).errors.join('\n');
  assert.match(errors, /switchboard requires the joint startup step/);
  assert.match(errors, /unknown side "missing"/);
  assert.match(errors, /routeLines must be a non-empty array/);
});

test('validates parallel groups and malformed conditional solve lines', () => {
  const singleton = clone();
  singleton.chapters[0].steps[0].parallelGroup = 'only-one';
  let errors = validateContent(singleton).errors.join('\n');
  assert.match(errors, /parallelGroup "only-one" needs at least 2 steps/);

  const malformed = clone();
  malformed.chapters[0].steps[0].parallelGroup = '  ';
  malformed.chapters[0].steps[0].onSolveWhen = { when: { always: true } };
  errors = validateContent(malformed).errors.join('\n');
  assert.match(errors, /step ch1\.identity: parallelGroup must be a non-empty string/);
  assert.match(errors, /step ch1\.identity\.onSolveWhen: must be an array/);

  const separated = clone();
  separated.chapters[1].steps[0].parallelGroup = 'separated';
  const middle = { ...separated.chapters[1].steps[1], id: 'ch2.middle' };
  separated.chapters[1].steps.splice(1, 0, middle);
  separated.chapters[1].steps[2].parallelGroup = 'separated';
  errors = validateContent(separated).errors.join('\n');
  assert.match(errors, /chapter ch2: parallelGroup "separated" steps must be contiguous/);
});

test('flags answers in file bodies unless the file is allowed to reveal them', () => {
  const broken = clone();
  broken.files.push({ id: 'f.spoiler', path: '/staff/spoiler.txt', audience: 'both', unlock: { always: true }, title: 't', kind: 'text', body: '答案是 orpheus-17' });
  assert.match(validateContent(broken).errors.join('\n'), /f\.spoiler: body contains the answer of ch1\.identity/);

  broken.files.at(-1).revealsAnswerOf = ['ch1.identity'];
  assert.deepEqual(validateContent(broken).errors, []);

  // Files that only unlock after the step is solved may quote it.
  broken.files.at(-1).revealsAnswerOf = undefined;
  broken.files.at(-1).unlock = { chapter: 2 };
  assert.deepEqual(validateContent(broken).errors, []);
});

test('mentioned paths must exist', () => {
  const broken = clone();
  broken.chapters[0].steps[0].hints[0] = '去看 /private/missing_note.txt 那張。';
  broken.npc.join.push({ speaker: 'ECHO', text: '打開 /case/01_identity.lock 就好。' });
  const { errors } = validateContent(broken);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /mentions \/private\/missing_note\.txt/);
});

test('reports missing endings and npc parts', () => {
  const broken = clone();
  delete broken.endings.truth;
  delete broken.endings.split.variants.bComplied;
  delete broken.npc.power[5];
  broken.npc.chatReactions.push({ id: 'who', keywords: [], speaker: 'NOBODY', audience: 'all', lines: [] });
  const text = validateContent(broken).errors.join('\n');
  assert.match(text, /ending truth is missing/);
  assert.match(text, /variants\.aComplied and variants\.bComplied/);
  assert.match(text, /npc\.power\.5 missing/);
  assert.match(text, /duplicate id/);
  assert.match(text, /unknown speaker "NOBODY"/);
});
