const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeAnswer, matchesAnswer, needsYear } = require('../../game/normalize');

test('normalizes case, full-width characters and whitespace', () => {
  assert.equal(normalizeAnswer('  orpheus-17 '), 'ORPHEUS-17');
  assert.equal(normalizeAnswer('ＯＲＰＨＥＵＳ－１７'), 'ORPHEUS-17');
  assert.equal(normalizeAnswer('aux　  core   emergency'), 'AUX CORE EMERGENCY');
});

test('treats dash-like characters as "-" and drops spaces around it', () => {
  assert.equal(normalizeAnswer('ORPHEUS — 17'), 'ORPHEUS-17');
  assert.equal(normalizeAnswer('LANTERN_042'), 'LANTERN-042');
  assert.equal(normalizeAnswer('manual － override'), 'MANUAL-OVERRIDE');
});

test('accepts "/" and "," as token separators', () => {
  assert.equal(normalizeAnswer('AUX/BATTERY/CORE'), 'AUX BATTERY CORE');
  assert.equal(normalizeAnswer('beta, alpha ,gamma'), 'BETA ALPHA GAMMA');
  assert.equal(normalizeAnswer('2，4，1，3'), '2 4 1 3');
});

test('normalizes the three date shapes', () => {
  assert.equal(normalizeAnswer('2038-04-17'), '2038-04-17');
  assert.equal(normalizeAnswer('2038/04/17'), '2038-04-17');
  assert.equal(normalizeAnswer('20380417'), '2038-04-17');
  assert.equal(normalizeAnswer('2038/4/7'), '2038-04-07');
});

test('trims Chinese answers', () => {
  assert.equal(normalizeAnswer(' 許守仁 '), '許守仁');
  assert.ok(matchesAnswer('老許', ['許守仁', '老許', '1103']));
});

test('compact comparison: the supervisor examples all match', () => {
  assert.ok(matchesAnswer('2413', ['2 4 1 3']));
  assert.ok(matchesAnswer('2 4 1 3', ['2 4 1 3']));
  assert.ok(matchesAnswer('2,4,1,3', ['2 4 1 3']));
  assert.ok(matchesAnswer('LANTERN042', ['LANTERN-042']));
  assert.ok(matchesAnswer('lantern-042', ['LANTERN-042']));
  assert.ok(matchesAnswer('ORPHEUS 17', ['ORPHEUS-17']));
  assert.ok(matchesAnswer('2038/04/18', ['2038-04-18']));
  assert.ok(matchesAnswer('20380418', ['2038-04-18']));
  assert.ok(matchesAnswer('2038-04-18', ['2038-04-18']));
  assert.ok(matchesAnswer('AUX,CORE,EMERGENCY', ['AUX CORE EMERGENCY']));
});

test('wrong and empty answers do not match', () => {
  assert.equal(matchesAnswer('ORPHEUS-18', ['ORPHEUS-17']), false);
  assert.equal(matchesAnswer('2 4 3 1', ['2 4 1 3']), false);
  assert.equal(matchesAnswer('', ['ORPHEUS-17']), false);
  assert.equal(matchesAnswer('---', ['ORPHEUS-17']), false);
  assert.equal(matchesAnswer('2038-04-19', ['2038-04-17']), false);
});

test('accepts the shapes Taiwanese players and the game itself write', () => {
  for (const value of ['2038年4月17日', '2038年04月17日', '2038 4 17', '2038,4,17', '2038/04/17（六）', '2038-04-17。', '「2038-04-17」']) {
    assert.ok(matchesAnswer(value, ['2038-04-17']), value);
  }
  for (const value of ['AUX → BATTERY → CORE', 'aux->battery->core', 'AUX > BATTERY > CORE', 'AUX；BATTERY；CORE']) {
    assert.ok(matchesAnswer(value, ['AUX BATTERY CORE']), value);
  }
  assert.ok(matchesAnswer('2→4→1→3', ['2 4 1 3']));
  assert.ok(matchesAnswer('POWER。', ['POWER']));
  assert.ok(matchesAnswer('許守仁（1103）', ['許守仁 1103']));
  assert.equal(matchesAnswer('2038年4月18日', ['2038-04-17']), false);
});

test('a date without a year is incomplete, not wrong', () => {
  for (const value of ['4/17', '4月17日', '04-17']) assert.ok(needsYear(value, ['2038-04-17']), value);
  assert.equal(needsYear('4/17', ['12']), false);
  assert.equal(needsYear('2038-04-18', ['2038-04-17']), false);
});
