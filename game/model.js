// Read-only questions about a room state, shared by the engine and the view.
// Nothing in here mutates state.

const { evaluate } = require('./conditions');

const ROLES = ['A', 'B'];
const DEFAULT_CONFIG = {
  powerMinutes: 60,
  radioCooldownMs: 45000,
  nudgeMs: [150000, 300000],
  autoHintEvery: 3,
  echoObservationAfterMs: 60000,
  echoObservationCooldownMs: 120000,
  echoObservationLimit: 2,
  names: { A: '林澄', B: '周岑' }
};

const FINAL_OPTIONS = [
  { id: 'COMPLY', label: '讓 ECHO 接手撤離程序', desc: '最快。門交給 ECHO 開，最後的紀錄也由它來寫。' },
  { id: 'RESIST', label: '拒絕 ECHO，手動撤離', desc: '會切斷自動供電，沒同步的資料可能救不回來。至少要兩份證據才有把握。' },
  { id: 'TRUTH', label: '公開全部原始紀錄', desc: '兩端都選才算。紀錄全部送出去，兩扇門一起開。你們自己做過的事也會公開。' }
];

// Explicit private-offer routes. COMPLY remains the normal two-person
// protocol; these choices are only added after the matching ECHO offer was
// accepted and require the other role's explicit route decision.
const ROUTE_OPTIONS = {
  A: { id: 'SOLO', kind: 'single', label: '請 ECHO 開單人撤離路徑', desc: '要另一端允許才會開。' },
  B: { id: 'BACKUP', kind: 'backup', label: '請 ECHO 開備援出口', desc: '要另一端允許才會開。' }
};
const ROUTE_SOURCES = { A: 'a3', B: 'b3' };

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

  // A parallel group is a small set of independent investigations inside one
  // chapter.  Keep the persisted stepIndex as the cursor for old rooms, but
  // derive the actual active work from solved ids so a reconnect (or two
  // interleaved submissions) cannot accidentally reopen a completed step.
  function activeSteps(state) {
    if (phaseOf(state) !== 'playing') return [];
    const chapter = chapters[state.chapter - 1];
    if (!chapter) return [];
    let index = Math.max(0, Number.isInteger(state.stepIndex) ? state.stepIndex : 0);
    while (index < chapter.steps.length) {
      const step = chapter.steps[index];
      if (state.solved?.[step.id]) {
        index += 1;
        continue;
      }
      if (!step.parallelGroup) return [step];
      const group = chapter.steps.filter((candidate) => candidate.parallelGroup === step.parallelGroup);
      const pending = group.filter((candidate) => !state.solved?.[candidate.id]);
      if (pending.length > 0) return pending;
      index = Math.max(...group.map((candidate) => chapter.steps.indexOf(candidate))) + 1;
    }
    return [];
  }

  function currentStep(state) {
    return activeSteps(state)[0] || null;
  }

  function stepForAction(state, stepId) {
    return activeSteps(state).find((step) => step.id === stepId) || null;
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

  function authorizationAudit(state) {
    const audit = state.authorizationAudit || {};
    return {
      mode: audit.mode || null,
      status: audit.status || 'none',
      recoveredFromAuto: Boolean(audit.recoveredFromAuto),
      truthReady: audit.status === 'none' || audit.status === 'manual'
    };
  }

  function routeStatus(state, role) {
    const source = ROUTE_SOURCES[role];
    const request = ROUTE_OPTIONS[role];
    const record = source && state.temptations?.[source];
    const saved = state.finalRoute?.roles?.[role] || {};
    return {
      eligible: Boolean(record?.state === 'accepted' && !saved.blocked),
      blocked: Boolean(saved.blocked),
      kind: request?.kind || null
    };
  }

  function pendingRoute(state) {
    const pending = state.finalRoute?.pending;
    if (!pending) return null;
    return {
      requestId: pending.requestId,
      initiator: pending.initiator,
      kind: pending.kind,
      evidenceFound: Boolean(state.sides.s3?.solved)
    };
  }

  function finalOptions(state, role = null) {
    const count = evidenceCount(state);
    const total = sides.length;
    const pending = pendingRoute(state);
    // While a request is pending, neither terminal can overwrite it through
    // the ordinary final action. The partner uses finalRoute explicitly;
    // the initiator waits for that decision too.
    const waitingForRoute = Boolean(role && pending);
    const options = FINAL_OPTIONS.map((option) => {
      const audit = authorizationAudit(state);
      const available = option.id !== 'TRUTH'
        || (total > 0 && count >= total && audit.truthReady);
      const evidenceNote = count >= total
        ? `證據 ${count}/${total}，已經到齊。${role && sourceNotes(state, role).length ? '但你這端的原始檔案有缺損，見下方。' : ''}`
        : '需要全部證據才能解鎖。';
      return {
        ...option,
        desc: option.id === 'TRUTH' ? option.desc + evidenceNote : option.desc,
        available: waitingForRoute ? false : available,
        reason: waitingForRoute
          ? (pending.initiator === role ? '你的出口請求還沒有回覆。要改選，先撤回。' : '請先回覆另一端的出口請求。')
          : (available ? null : (option.id === 'TRUTH' && count >= total && !audit.truthReady
            ? '校驗日期還沒有人工核對。請林研究員打開 /private/checksum_paper.txt，周研究員打開 /private/current_version_diff.txt。'
            : `證據不足（${count}/${total}）。現在還能查：按終端畫面最下面的「證據」。`))
      };
    });
    if (role && !pending && routeStatus(state, role).eligible) {
      options.push({
        ...ROUTE_OPTIONS[role],
        // A special request is still a new decision by this terminal even if
        // the partner already submitted an ordinary choice.  The engine keeps
        // that choice intact while the request is pending; only an explicit
        // allow turns the partner's slot into ALLOW for the split ending.
        available: true,
        reason: null
      });
    }
    return options;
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
    const variants = ending.variants || {};
    const accepted = (id) => (state.temptations[id]?.state === 'accepted' ? variants[`${id}Accepted`] || [] : []);
    if (state.ending.id !== 'split') {
      // Optional extra paragraphs for offers that were accepted.
      return [...(ending.lines || []), ...content.temptations.flatMap(({ id }) => accepted(id))];
    }

    const route = state.ending.route?.status === 'allowed' ? state.ending.route : null;
    const leaver = route ? route.initiator : (state.final.A === 'COMPLY' ? 'A' : 'B');
    const key = leaver === 'A' ? 'aComplied' : 'bComplied';
    const blocked = (role) => ((state.finalRoute?.history || [])
      .some((entry) => entry.initiator === role && entry.status === 'blocked') ? variants[`blocked${role}`] || [] : []);
    const opening = [...((route && ending.routeLines) || ending.lines || [])];
    const story = [...(variants[key] || [])];
    // The records come before the green light and the fate of the TRUTH choice
    // before the last paragraph: ECHO's line closes the ending.
    opening.splice(-1, 0, ...accepted('a3'), ...blocked('A'), ...accepted('b3'), ...blocked('B'));
    if (state.final[otherRole(leaver)] === 'TRUTH') story.splice(-1, 0, ...(variants[`${key}Truth`] || []));
    return [...opening, ...story];
  }

  // What this player's accepted offers cost the original records. Private: the
  // partner never sees it.
  function sourceNotes(state, role) {
    const accepted = (id) => state.temptations?.[id]?.state === 'accepted';
    const notes = [];
    if (role === 'A') {
      if (accepted('a2') && !state.mirrorRecovery?.restored) {
        notes.push('本機鏡像刪掉了，還救得回來：輸入 mirror，跟對方核對 B1 紙本。');
      }
      if (accepted('a1')) notes.push('舊索引封存了，這端拿不回來；對方那端還有一份。');
    } else {
      if (accepted('b1')) notes.push('名冊上 A 的身分欄被標成「可疑」，改不回來。');
      if (accepted('b2')) notes.push('A 端鏡像交給 ECHO 了，拿不回來。');
    }
    return notes;
  }

  // A whisper's options only make sense once its lines have been delivered.
  function temptationReady(state, id) {
    if (state.temptations[id]?.state !== 'pending') return false;
    return !(state.scheduled || []).some((entry) => entry.event.kind === 'temptation' && entry.event.ref === id);
  }

  // Temporary role-local holds created by an ECHO request. The engine mutates
  // these records; the model only exposes them for action validation.
  function activeTrap(state, role) {
    return state.traps?.[role] || null;
  }

  // Before A submits a recovery request, B cannot tell whether A accepted
  // the private a2 offer; accepted-but-not-requested is still hidden.
  function mirrorRecovery(state, role) {
    const recovery = state.mirrorRecovery || {};
    const accepted = state.temptations?.a2?.state === 'accepted';
    const chapterReady = state.chapter >= 4;
    const hidden = { status: 'hidden', requestId: null, source: null };
    if (!accepted || !chapterReady) return hidden;
    if (recovery.restored) {
      return { status: 'restored', requestId: null, source: 'offline-card' };
    }
    const pending = recovery.pending;
    if (pending) {
      return {
        status: 'pending',
        requestId: pending.requestId,
        source: 'offline-card',
        canCancel: role === 'A',
        canConfirm: role === 'B',
        canDecline: role === 'B'
      };
    }
    return role === 'A'
      ? { status: 'available', requestId: null, source: 'offline-card', canRequest: true }
      : hidden;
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

  // Read-only deadline for the role-private ECHO observation. This is exposed
  // to the client as nextEventAt so a quiet room still wakes without polling
  // forever. Final and ending phases deliberately return no deadline.
  function echoObservationAt(state, role, now) {
    if (phaseOf(state) !== 'playing') return null;
    const record = state.echoObservation?.[role];
    // The engine has two authored observation lines. Clamp custom limits so a
    // content override cannot schedule a third line with missing copy.
    const observationLimit = Math.min(config.echoObservationLimit, 2);
    if (!record || record.count >= observationLimit) return null;
    const lastMeaningfulAt = Number.isFinite(record.lastMeaningfulAt)
      ? record.lastMeaningfulAt : state.startedAt;
    if (!Number.isFinite(lastMeaningfulAt)) return null;
    let at = lastMeaningfulAt + config.echoObservationAfterMs;
    if (Number.isFinite(record.lastObservedAt)) {
      at = Math.max(at, record.lastObservedAt + config.echoObservationCooldownMs);
    }
    // A due deadline is returned as now; the next API request ticks the room
    // and emits the private event, after which the cooldown deadline moves on.
    return Math.max(now, at);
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
    activeSteps,
    currentStep,
    stepForAction,
    fileStatus,
    visibleFiles,
    openFileIds,
    sealPathFor,
    caseFileFor,
    sideAvailable,
    evidenceItems,
    evidenceCount,
    authorizationAudit,
    finalOptions,
    sourceNotes,
    routeStatus,
    pendingRoute,
    pickEnding,
    endingLines,
    temptationReady,
    activeTrap,
    mirrorRecovery,
    nameOf,
    powerInfo,
    echoObservationAt,
    chapterDone,
    powerOn
  };
}

module.exports = { createModel, otherRole, audienceIncludes, ROLES, DEFAULT_CONFIG, FINAL_OPTIONS };
