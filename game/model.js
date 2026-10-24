// Read-only questions about a room state, shared by the engine and the view.
// Nothing in here mutates state.

const { evaluate } = require('./conditions');

const ROLES = ['A', 'B'];
const DEFAULT_CONFIG = {
  powerMinutes: 60,
  radioCooldownMs: 45000,
  nudgeMs: [150000, 300000],
  autoHintEvery: 3,
  names: { A: '林澄', B: '周岑' }
};

const FINAL_OPTIONS = [
  { id: 'COMPLY', label: '讓 ECHO 接手撤離程序', desc: '永遠可選。' },
  { id: 'RESIST', label: '拒絕 ECHO，手動撤離', desc: '永遠可選。證據至少兩份才有把握。' },
  { id: 'TRUTH', label: '公開全部原始紀錄', desc: '需要全部證據才能解鎖。' }
];

function otherRole(role) {
  return role === 'A' ? 'B' : 'A';
}

function audienceIncludes(audience, role) {
  return !audience || audience === 'both' || audience === role;
}

function createModel(content) {
  const config = { ...DEFAULT_CONFIG, ...content.config };
  const chapters = content.chapters;
  const finalChapter = chapters.length + 1;
  const files = content.files;
  const sides = content.sides;
  const temptations = content.temptations;

  const stepsById = new Map();
  chapters.forEach((chapter) => chapter.steps.forEach((step) => stepsById.set(step.id, { step, chapter })));
  const sidesById = new Map(sides.map((side) => [side.id, side]));
  const filesById = new Map(files.map((file) => [file.id, file]));
  const temptationsById = new Map(temptations.map((temptation) => [temptation.id, temptation]));

  function phaseOf(state) {
    if (!state.startedAt) return 'waiting';
    if (state.ending) return 'ending';
    if (state.chapter >= finalChapter) return 'final';
    return 'playing';
  }

  function currentChapter(state) {
    return chapters[Math.min(state.chapter, chapters.length) - 1];
  }

  function currentStep(state) {
    if (phaseOf(state) !== 'playing') return null;
    return chapters[state.chapter - 1].steps[state.stepIndex] || null;
  }

  // 'open' | 'locked' | 'absent' for one role.
  function fileStatus(file, state, role) {
    if (!audienceIncludes(file.audience, role)) return 'absent';
    const ctx = { state, role };
    if (file.hideWhen && evaluate(file.hideWhen, ctx)) return 'absent';
    if (evaluate(file.unlock, ctx)) return 'open';
    return file.listedWhenLocked ? 'locked' : 'absent';
  }

  function visibleFiles(state, role) {
    return files
      .map((file) => ({ file, status: fileStatus(file, state, role) }))
      .filter((entry) => entry.status !== 'absent');
  }

  function openFileIds(state, role) {
    return files.filter((file) => fileStatus(file, state, role) === 'open').map((file) => file.id);
  }

  function sealPathFor(chapterId) {
    const seal = files.find((file) => file.kind === 'lock' && file.sealFor === chapterId);
    return seal ? seal.path : null;
  }

  function caseFileFor(sideId, state, role) {
    const caseFile = files.find((file) => file.kind === 'case' && file.caseFor === sideId
      && fileStatus(file, state, role) === 'open');
    return caseFile ? caseFile.path : null;
  }

  function sideAvailable(side, state, role) {
    return evaluate(side.available, { state, role });
  }

  function evidenceItems(state) {
    return sides
      .filter((side) => state.sides[side.id]?.solved)
      .map((side) => ({ id: side.id, title: side.evidence.title, summary: side.evidence.summary }));
  }

  function evidenceCount(state) {
    return evidenceItems(state).length;
  }

  function finalOptions(state) {
    const count = evidenceCount(state);
    const total = sides.length;
    return FINAL_OPTIONS.map((option) => {
      const available = option.id !== 'TRUTH' || (total > 0 && count >= total);
      return { ...option, available, reason: available ? null : `證據不足（${count}/${total}）` };
    });
  }

  // Design §2 "Ending resolution", evaluated in exactly this order.
  function pickEnding(choiceA, choiceB, evidence) {
    if (choiceA !== choiceB && (choiceA === 'COMPLY' || choiceB === 'COMPLY')) return 'split';
    if (choiceA === 'COMPLY' && choiceB === 'COMPLY') return 'comply';
    if (choiceA === 'TRUTH' && choiceB === 'TRUTH' && evidence >= sides.length) return 'truth';
    if (evidence >= 2) return 'resist';
    return 'containment';
  }

  function endingLines(state) {
    const ending = content.endings[state.ending.id];
    const lines = [...(ending.lines || [])];
    const variants = ending.variants || {};
    if (state.ending.id === 'split') {
      const key = state.final.A === 'COMPLY' ? 'aComplied' : 'bComplied';
      lines.push(...(variants[key] || []));
    }
    // Optional extra paragraphs keyed by accepted temptations, e.g. variants.a3Accepted.
    for (const [key, extra] of Object.entries(variants)) {
      const match = key.match(/^(\w+)Accepted$/);
      if (match && state.temptations[match[1]]?.state === 'accepted') lines.push(...extra);
    }
    return lines;
  }

  // A whisper's options only make sense once its lines have been delivered.
  function temptationReady(state, id) {
    if (state.temptations[id]?.state !== 'pending') return false;
    return !(state.scheduled || []).some((entry) => entry.event.kind === 'temptation' && entry.event.ref === id);
  }

  function nameOf(state, role) {
    // A is named once ch1 is complete; B once ch2 starts. Both mean chapter >= 2.
    return state.chapter >= 2 ? config.names[role] : null;
  }

  function powerInfo(state, now) {
    const totalMs = config.powerMinutes * 60000;
    if (!state.startedAt) return { endsAt: null, remainingMs: totalMs, depleted: false };
    const endsAt = state.startedAt + totalMs;
    const remainingMs = Math.max(0, endsAt - now);
    return { endsAt, remainingMs, depleted: remainingMs === 0 };
  }

  function chapterDone(state, index) {
    return state.chapter > index + 1;
  }

  function powerOn(state) {
    return chapters.some((chapter, index) => chapter.effects?.powerOn && chapterDone(state, index));
  }

  return {
    config,
    content,
    chapters,
    finalChapter,
    stepsById,
    sidesById,
    filesById,
    temptationsById,
    phaseOf,
    currentChapter,
    currentStep,
    fileStatus,
    visibleFiles,
    openFileIds,
    sealPathFor,
    caseFileFor,
    sideAvailable,
    evidenceItems,
    evidenceCount,
    finalOptions,
    pickEnding,
    endingLines,
    temptationReady,
    nameOf,
    powerInfo,
    chapterDone,
    powerOn
  };
}

module.exports = { createModel, otherRole, audienceIncludes, ROLES, DEFAULT_CONFIG, FINAL_OPTIONS };
