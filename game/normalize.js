// Answer normalization (design §4 "Answer normalization").
// Players type answers in many shapes; we compare a normalized form and a
// "compact" form that ignores every separator.

const DASHES = /[－—–‐‒―−_]/g;
const ARROWS = /-*>+|[→➔➜➡⇒]/g;
const SEPARATORS = /[/,、，;]/g;
const OUTER_PUNCTUATION = /^[\s「『"'“‘]+|[\s」』"'”’。.!]+$/g;
const COMPACT_STRIP = /[\s\-,/._()]/g;

function toHalfWidth(text) {
  return text
    .replace(/[！-～]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
    .replace(/　/g, ' ');
}

// 2038-04-17, 2038/04/17, 2038.4.17, 2038 4 17, 20380417, 2038年4月17日 and
// 2038/04/17（六） all become 2038-04-17.
const FULL_DATE = /^(\d{4})\s*[-/.,、年\s]\s*(\d{1,2})\s*[-/.,、月\s]\s*(\d{1,2})\s*日?\s*(?:\(?(?:週|星期)?[一二三四五六日]\)?)?$/;
const MONTH_DAY = /^\d{1,2}\s*[-/.月]\s*\d{1,2}\s*日?$/;

function normalizeDate(text) {
  const match = text.match(FULL_DATE) || text.replace(/\s+/g, '').match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!match) return null;
  return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
}

function normalizeAnswer(value) {
  const text = toHalfWidth(String(value ?? ''))
    .toUpperCase()
    .replace(DASHES, '-')
    .replace(OUTER_PUNCTUATION, '')
    .replace(/\s+/g, ' ')
    .trim();

  const date = normalizeDate(text);
  if (date) return date;

  return text
    .replace(ARROWS, ' ')
    .replace(SEPARATORS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*-\s*/g, '-');
}

function compactAnswer(value) {
  return normalizeAnswer(value).replace(COMPACT_STRIP, '');
}

function matchesAnswer(value, answers) {
  const normalized = normalizeAnswer(value);
  if (normalized === '') return false;
  const compact = compactAnswer(value);
  return (answers || []).some((answer) =>
    normalizeAnswer(answer) === normalized || (compact !== '' && compactAnswer(answer) === compact)
  );
}

// "4/17" for a question whose answer is a full date: incomplete, not wrong.
function needsYear(value, answers) {
  const text = toHalfWidth(String(value ?? '')).replace(DASHES, '-').trim();
  return MONTH_DAY.test(text) && (answers || []).some((answer) => /^\d{4}-\d{2}-\d{2}$/.test(answer));
}

// Could this be an attempt at such an answer at all? A date needs a digit and
// a name needs a letter; anything closer than that is a real attempt.
function fitsFormat(value, answers) {
  const text = normalizeAnswer(value);
  return (answers || []).some((answer) => (/\d/.test(answer) ? /\d/ : /[A-Z]/).test(text));
}

module.exports = { fitsFormat, needsYear, normalizeAnswer, compactAnswer, matchesAnswer };
