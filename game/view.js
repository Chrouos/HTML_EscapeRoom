// The per-role view (design §5). This is the ONLY data a client receives, so
// every field is copied explicitly from a whitelist. Never spread content
// objects in here: answers, hints, onOpen lines and revealsAnswerOf must stay
// on the server.

const { otherRole, audienceIncludes } = require('./model');

function buildView(model, state, role, now) {
  const partner = otherRole(role);
  const phase = model.phaseOf(state);
  const { events, nextEventAt } = eventsView(model, state, role, now);

  return {
    code: state.code,
    revision: state.revision,
    serverNow: now,
    me: { role, name: model.nameOf(state, role) },
    partner: { present: Boolean(state.players[partner]) && !state.offline?.[partner], name: model.nameOf(state, partner) },
    phase,
    power: model.powerInfo(state, now),
    chapter: chapterView(model, state, phase),
    chapters: model.chapters.map((chapter, index) => ({
      number: chapter.number,
      title: chapter.title,
      state: chapterState(state, index)
    })),
    step: stepView(model, state, role, partner),
    parallelSteps: parallelStepsView(model, state, role, partner),
    files: filesView(model, state, role),
    sides: sidesView(model, state, role),
    evidence: {
      count: model.evidenceCount(state),
      total: model.content.sides.length,
      items: model.evidenceItems(state)
    },
    authorizationAudit: model.authorizationAudit(state),
    mirrorRecovery: model.mirrorRecovery(state, role),
    temptation: temptationView(model, state, role),
    radio: { readyAt: state.radioReadyAt || 0 },
    events,
    nextEventAt,
    effects: { powerOn: model.powerOn(state) },
    final: phase === 'final' ? {
      options: model.finalOptions(state, role),
      sourceNotes: model.sourceNotes(state, role),
      mine: state.final[role],
      partnerChosen: Boolean(state.final[partner]),
      pendingRoute: model.pendingRoute(state),
      routeNotice: routeNotice(state, role)
    } : null,
    ending: phase === 'ending' ? endingView(model, state, role, partner) : null
  };
}

// What became of the last exit request, for the player who did not decide it.
function routeNotice(state, role) {
  const last = state.finalRoute?.history?.at(-1);
  if (!last || state.finalRoute.pending) return null;
  const mine = state.final[role];
  if (last.initiator === role) {
    return last.status === 'blocked' && !mine ? '對方攔截了你的出口請求，這條路不能再提了。請選別的出口。' : null;
  }
  if (last.status !== 'withdrawn') return null;
  return mine ? `對方撤回了出口請求。你選的 ${mine} 還在。` : '對方撤回了出口請求。請選一個出口。';
}

function chapterState(state, index) {
  const number = index + 1;
  if (number < state.chapter) return 'done';
  if (number === state.chapter) return 'active';
  return 'locked';
}

function chapterView(model, state, phase) {
  if (phase === 'final' || phase === 'ending') {
    return { id: 'final', number: model.finalChapter, title: '出口協定', subtitle: 'EXIT PROTOCOL', card: [], sealPath: null };
  }
  const chapter = model.currentChapter(state);
  return {
    id: chapter.id,
    number: chapter.number,
    title: chapter.title,
    subtitle: chapter.subtitle || '',
    card: [...(chapter.card || [])],
    sealPath: model.sealPathFor(chapter.id)
  };
}

function stepView(model, state, role, partner) {
  return stepViewFor(model, state, role, partner, model.currentStep(state));
}

function parallelStepsView(model, state, role, partner) {
  const steps = model.activeSteps(state);
  if (!steps[0]?.parallelGroup) return [];
  return steps.map((step) => stepViewFor(model, state, role, partner, step));
}

function stepViewFor(model, state, role, partner, step) {
  if (!step) return null;
  const chapter = model.currentChapter(state);
  const entry = state.joint[step.id];
  const board = step.switchboard === true ? (state.switchboard || {
    slot: 0, pending: { A: null, B: null }, batch: { A: false, B: false },
    fault: null, reset: { A: false, B: false }
  }) : null;
  return {
    id: step.id,
    title: step.title,
    prompt: step.prompt,
    format: step.format || '',
    kind: step.kind || 'answer',
    choices: step.kind === 'choice' ? [...step.choices] : null,
    mode: step.mode || 'single',
    seal: model.sealPathFor(chapter.id),
    attempts: state.attempts[step.id] || 0,
    joint: step.mode === 'joint'
      ? { mine: entry?.[role] != null, partner: entry?.[partner] != null }
      : null,
    switchboard: board ? {
      slot: board.slot,
      total: 3,
      mine: Boolean(board.pending?.[role] || board.batch?.[role]),
      partner: Boolean(board.pending?.[partner] || board.batch?.[partner]),
      fault: board.fault,
      resetMine: Boolean(board.reset?.[role]),
      resetPartner: Boolean(board.reset?.[partner]),
      outcome: board.outcome || null
    } : null
  };
}

function filesView(model, state, role) {
  const opened = new Set(state.opened[role]);
  return model.visibleFiles(state, role).map(({ file, status }) => {
    const locked = status === 'locked';
    const wasOpened = opened.has(file.id);
    return {
      id: file.id,
      path: file.path,
      title: file.title,
      kind: file.kind || 'text',
      meta: locked ? null : (file.meta || null),
      body: locked ? null : (file.body ?? ''),
      audioUrl: locked ? null : (file.audioUrl || null),
      imageUrl: locked ? null : (file.imageUrl || null),
      imageAlt: locked ? null : (file.imageAlt || null),
      sealFor: file.sealFor || null,
      caseFor: file.caseFor || null,
      locked,
      opened: wasOpened,
      isNew: !locked && !wasOpened
    };
  });
}

function sidesView(model, state, role) {
  if (!state.startedAt) return [];
  return model.content.sides
    .filter((side) => model.sideAvailable(side, state, role))
    .map((side) => ({
      id: side.id,
      title: side.title,
      prompt: side.prompt,
      format: side.format || '',
      solved: Boolean(state.sides[side.id]?.solved),
      attempts: state.attempts[side.id] || 0,
      caseFile: model.caseFileFor(side.id, state, role)
    }));
}

function temptationView(model, state, role) {
  const temptation = model.content.temptations.find((candidate) =>
    candidate.role === role && model.temptationReady(state, candidate.id));
  if (!temptation) return null;
  return {
    id: temptation.id,
    title: temptation.title,
    message: temptation.message.map((line) => (typeof line === 'string' ? line : line.text)),
    options: ['accept', 'refuse'].map((id) => ({ id, label: temptation.options[id].label }))
  };
}

// state.events only holds lines that are already due (scheduled ones wait in
// state.scheduled), so seq order is display order.
function eventsView(model, state, role, now) {
  const events = state.events
    .filter((event) => audienceIncludes(event.audience, role) && event.at <= now)
    .map((event) => ({
      id: event.id,
      seq: event.seq,
      at: event.at,
      speaker: event.speaker,
      text: event.text,
      kind: event.kind,
      from: event.from,
      ref: event.ref,
      private: event.audience === role,
      mine: event.from === role
    }));
  const future = (state.scheduled || [])
    .filter((entry) => audienceIncludes(entry.event.audience, role))
    .map((entry) => entry.at);
  const observationAt = model.echoObservationAt(state, role, now);
  if (observationAt != null) future.push(observationAt);
  return { events, nextEventAt: future.length > 0 ? Math.min(...future) : null };
}

function temptationSummary(model, state, role) {
  return model.content.temptations
    .filter((temptation) => temptation.role === role && state.temptations[temptation.id])
    .map((temptation) => {
      const outcome = state.temptations[temptation.id].state;
      let text = temptation.debrief?.[outcome] || '';
      if (temptation.id === 'a2' && outcome === 'accepted' && state.mirrorRecovery?.restored) {
        text += '後來兩端核對 B1 紙本核對卡，把 02:17:41 的原始鏡像救了回來。';
      }
      return {
        id: temptation.id,
        title: temptation.title,
        outcome,
        text
      };
    });
}

function endingView(model, state, role, partner) {
  const ending = model.content.endings[state.ending.id];
  const choiceStep = model.chapters.flatMap((chapter) => chapter.steps).find((step) => step.kind === 'choice');
  const authorization = choiceStep ? (state.solved[choiceStep.id]?.value || null) : null;
  return {
    id: state.ending.id,
    title: ending.title,
    lines: model.endingLines(state),
    debrief: {
      evidence: model.evidenceItems(state),
      authorization: { A: authorization, B: authorization },
      finalChoices: { A: state.final.A, B: state.final.B },
      routeHistory: (state.finalRoute?.history || []).map((route) => ({
        initiator: route.initiator,
        kind: route.kind,
        status: route.status
      })),
      myChoices: temptationSummary(model, state, role),
      partnerSecrets: temptationSummary(model, state, partner),
      durationMs: state.ending.at - state.startedAt,
      authorizationAudit: model.authorizationAudit(state)
    }
  };
}

module.exports = { buildView };
