// The v3 game engine. It mutates a plain room state object in place; the store
// wraps every call in a transaction. Time comes from the injected `now`.
//
//   const engine = createEngine(content, { now });
//   const state = engine.createGame('123456');
//   engine.start(state);                 // when B joins
//   engine.act(state, 'A', { type: 'submit', stepId, value });
//   engine.tick(state);                  // time-based triggers
//   engine.view(state, 'A');

const { normalizeAnswer, matchesAnswer } = require('./normalize');
const { evaluate } = require('./conditions');
const { GameError } = require('./errors');
const { createModel, otherRole, ROLES } = require('./model');
const { buildView } = require('./view');

const POWER_MARKS = [45, 30, 15, 5, 0];
const GROUP_GAP_MS = 800;
const MAX_ANSWER_LENGTH = 120;
const MAX_CHAT_LENGTH = 300;
const SPEAKER_ALIASES = { 老許: 'RADIO' };

function result(status, message = '') {
  return { status, message };
}

function roomLabel(role) {
  return `觀測室 ${role}`;
}

function stripSpeakerPrefix(text) {
  return String(text).replace(/^老許[：:]\s*/, '');
}

function asList(lines) {
  if (lines == null) return [];
  return Array.isArray(lines) ? lines : [lines];
}

function createEngine(content, { now = Date.now } = {}) {
  const model = createModel(content);
  const { config, chapters, finalChapter } = model;
  const npc = content.npc;

  // ---------- events ----------

  // Events get their seq when they become visible, so seq order is always
  // display order. Lines due in the future wait in state.scheduled.
  function pushEvent(state, event, at) {
    state.counters.seq += 1;
    const seq = state.counters.seq;
    state.events.push({
      id: `e${seq}`,
      seq,
      at,
      speaker: event.speaker,
      text: event.text,
      audience: event.audience || 'both',
      kind: event.kind || 'npc',
      from: event.from || null,
      ref: event.ref || null
    });
  }

  function schedule(state, event, at, nowMs) {
    if (at <= nowMs) {
      pushEvent(state, event, at);
      return;
    }
    state.counters.scheduled += 1;
    state.scheduled.push({ at, order: state.counters.scheduled, event });
  }

  // Moves scheduled lines that are now due into the event log.
  function releaseDue(state, nowMs) {
    if (state.scheduled.length === 0) return;
    const due = state.scheduled.filter((entry) => entry.at <= nowMs);
    if (due.length === 0) return;
    state.scheduled = state.scheduled.filter((entry) => entry.at > nowMs);
    due.sort((a, b) => a.at - b.at || a.order - b.order);
    for (const entry of due) pushEvent(state, entry.event, entry.at);
  }

  // Turns authored content (string or line object) into a line.
  // defaults: { speaker, audience, only, sender, kind, ref, delay, stagger, immediate }
  //   only   → force this audience (private whispers can never go wider)
  //   sender → what audience 'sender' means
  function toLine(raw, defaults, index) {
    const isText = typeof raw === 'string';
    const line = isText ? { text: raw } : raw;
    const speakerRaw = line.speaker || defaults.speaker || 'SYSTEM';
    const speaker = SPEAKER_ALIASES[speakerRaw] || speakerRaw;
    let audience = defaults.only || line.audience || defaults.audience || 'both';
    if (audience === 'sender') audience = defaults.sender || 'both';
    const baseDelay = line.delay ?? defaults.delay ?? 0;
    const delay = isText ? baseDelay + index * (defaults.stagger || 0) : baseDelay;
    return {
      speaker,
      text: speaker === 'RADIO' ? stripSpeakerPrefix(line.text) : String(line.text),
      audience,
      delay,
      kind: defaults.kind || (speaker === 'SYSTEM' ? 'system' : 'npc'),
      ref: defaults.ref || null
    };
  }

  // Where a new group starts when nothing forces a flush: right after the
  // last line that is still waiting to play.
  function queueStart(state, at) {
    const pending = state.scheduled.map((entry) => entry.at).filter((entryAt) => entryAt > at);
    return pending.length === 0 ? at : Math.max(...pending) + GROUP_GAP_MS;
  }

  // One emitter per action/tick. Everything goes through one ordered queue,
  // so the log always reads in authored order:
  //   - lines(group)    → plays after everything queued before it
  //   - milestone()     → a step solved, a chapter turned, the ending: deliver
  //                       every line still waiting from earlier, right now
  //   - event()/immediate lines (unlock, fail, chat, hints, replies) do the
  //     same flush first, so they never jump ahead of older story lines
  // flush: true (debug only) delivers every line at once.
  function createEmitter(state, at, { flush = false } = {}) {
    const earlierUpTo = state.counters.scheduled; // scheduled entries from before this emitter
    let cursor = queueStart(state, at);
    let ownEnd = null; // end of this emitter's own queued lines

    function flushEarlier() {
      const earlier = state.scheduled.filter((entry) => entry.order <= earlierUpTo);
      if (earlier.length > 0) {
        state.scheduled = state.scheduled.filter((entry) => entry.order > earlierUpTo);
        earlier.sort((a, b) => a.at - b.at || a.order - b.order);
        for (const entry of earlier) pushEvent(state, entry.event, at);
      }
      cursor = ownEnd ?? at;
    }

    function place(line, lineAt) {
      if (flush) pushEvent(state, line, at);
      else schedule(state, line, lineAt, at);
    }

    return {
      now: at,
      milestone: flushEarlier,
      event(event) {
        flushEarlier();
        place(event, cursor);
      },
      lines(rawLines, defaults = {}) {
        const list = asList(rawLines).map((raw, index) => toLine(raw, defaults, index));
        if (list.length === 0) return;
        if (defaults.immediate) flushEarlier();
        const base = cursor;
        let last = base;
        for (const line of list) {
          place(line, base + line.delay);
          last = Math.max(last, base + line.delay);
        }
        cursor = last + GROUP_GAP_MS;
        ownEnd = cursor;
      }
    };
  }

  // ---------- lifecycle ----------

  function createGame(code) {
    return {
      code,
      createdAt: now(),
      revision: 0,
      players: { A: null, B: null },
      startedAt: null,
      chapter: 1,
      stepIndex: 0,
      stepStartedAt: null,
      solved: {},
      joint: {},
      attempts: {},
      hintTier: {},
      radioReadyAt: 0,
      nudged: {},
      sides: {},
      opened: { A: [], B: [] },
      known: { A: [], B: [] },
      temptations: {},
      final: { A: null, B: null },
      ending: null,
      firedReactions: [],
      powerAnnounced: [],
      counters: { seq: 0, scheduled: 0, wrong: 0, radioIdle: 0 },
      events: [],
      scheduled: []
    };
  }

  // Both players are present: boot lines, ECHO intro, chapter 1. Runs once.
  function start(state) {
    if (state.startedAt) return false;
    const at = now();
    state.startedAt = at;
    state.stepStartedAt = at;
    for (const role of ROLES) state.known[role] = model.openFileIds(state, role);
    const out = createEmitter(state, at);
    out.lines(npc.join, { speaker: 'ORPHEUS' });
    startChapter(state, out);
    settle(state, out);
    return true;
  }

  function startChapter(state, out) {
    const chapter = chapters[state.chapter - 1];
    const number = String(chapter.number).padStart(2, '0');
    out.lines([{ text: `CHAPTER ${number} ── ${chapter.title}` }], { speaker: 'SYSTEM', kind: 'chapter', ref: chapter.id });
    out.lines(chapter.onStart, { speaker: 'ECHO' });
  }

  function openFinal(state, out) {
    for (const record of Object.values(state.temptations)) {
      if (record.state === 'pending') Object.assign(record, { state: 'ignored', at: out.now });
    }
    out.lines(npc.finalOpen, { speaker: 'ORPHEUS' });
  }

  function solveStep(state, out, step, by, value) {
    out.milestone();
    state.solved[step.id] = { by, at: out.now, value };
    delete state.joint[step.id];
    out.event({ speaker: 'SYSTEM', kind: 'unlock', text: `封條解除：${step.title}`, ref: step.id });
    out.lines(step.onSolve, { speaker: 'ECHO' });
    if (step.onSolveByChoice) out.lines(step.onSolveByChoice[value], { speaker: 'ECHO' });
    advance(state, out);
  }

  function advance(state, out) {
    const chapter = chapters[state.chapter - 1];
    state.stepIndex += 1;
    state.stepStartedAt = out.now;
    if (state.stepIndex < chapter.steps.length) return;

    out.lines(chapter.onComplete, { speaker: 'ECHO' });
    state.chapter += 1;
    state.stepIndex = 0;
    if (state.chapter < finalChapter) startChapter(state, out);
    else openFinal(state, out);
  }

  function solveSide(state, out, side, by) {
    state.sides[side.id] = { solved: true, at: out.now, by };
    out.event({ speaker: 'SYSTEM', kind: 'evidence', text: `取得證據：${side.evidence.title}`, ref: side.id });
    out.lines(side.onSolve, { speaker: 'RADIO' });
  }

  // Anything that follows from the current state: temptations and new files.
  function settle(state, out) {
    if (model.phaseOf(state) === 'waiting') return;
    triggerTemptations(state, out);
    announceNewFiles(state, out);
  }

  function triggerTemptations(state, out) {
    for (const temptation of content.temptations) {
      if (model.phaseOf(state) !== 'playing') return;
      if (state.temptations[temptation.id]) continue;
      if (!evaluate(temptation.trigger, { state, role: temptation.role })) continue;

      // A newer temptation for the same role retires the old pending one.
      for (const other of content.temptations) {
        const record = state.temptations[other.id];
        if (other.role === temptation.role && record?.state === 'pending') {
          Object.assign(record, { state: 'ignored', at: out.now });
        }
      }
      state.temptations[temptation.id] = { state: 'pending', at: out.now };
      out.lines(temptation.message, {
        speaker: 'ECHO', only: temptation.role, kind: 'temptation', ref: temptation.id
      });
    }
  }

  function announceNewFiles(state, out) {
    for (const role of ROLES) {
      const visible = model.openFileIds(state, role);
      const known = new Set(state.known[role]);
      const fresh = visible.filter((id) => !known.has(id));
      state.known[role] = visible;
      if (fresh.length === 0) continue;
      const paths = fresh.map((id) => model.filesById.get(id).path);
      out.event({ speaker: 'SYSTEM', kind: 'system', audience: role, text: `新檔案：${paths.join('、')}` });
    }
  }

  // ---------- time ----------

  function tick(state) {
    const at = now();
    releaseDue(state, at);
    const phase = model.phaseOf(state);
    if (phase === 'waiting' || phase === 'ending') return;
    const out = createEmitter(state, at);
    announcePower(state, out);
    if (phase === 'playing') nudge(state, out);
    settle(state, out);
  }

  function announcePower(state, out) {
    const { remainingMs } = model.powerInfo(state, out.now);
    const crossed = POWER_MARKS.filter((mark) =>
      remainingMs <= mark * 60000 && !state.powerAnnounced.includes(mark));
    if (crossed.length === 0) return;
    state.powerAnnounced.push(...crossed);
    // If several marks passed at once (a long sleep, a debug jump), only say the latest.
    const latest = Math.min(...crossed);
    out.lines(npc.power?.[latest], { speaker: 'ORPHEUS' });
  }

  function nudge(state, out) {
    const step = model.currentStep(state);
    if (!step) return;
    const elapsed = out.now - state.stepStartedAt;
    config.nudgeMs.forEach((afterMs, index) => {
      if (state.nudged[step.id]?.[index] || elapsed < afterMs) return;
      const flags = state.nudged[step.id] || (state.nudged[step.id] = [false, false]);
      flags[index] = true;
      out.lines(step.nudges?.[index], { speaker: 'RADIO' });
    });
  }

  // ---------- hints ----------

  function giveHint(state, out, id, hints) {
    const tier = state.hintTier[id] || 0;
    if (!hints || tier >= hints.length) return false;
    state.hintTier[id] = tier + 1;
    out.lines(hints[tier], { speaker: 'RADIO', ref: id, immediate: true });
    return true;
  }

  function hintTargets(state, role) {
    const targets = [];
    const step = model.currentStep(state);
    if (step) targets.push({ id: step.id, hints: step.hints });
    if (model.phaseOf(state) !== 'ending') {
      for (const side of content.sides) {
        if (!state.sides[side.id]?.solved && model.sideAvailable(side, state, role)) {
          targets.push({ id: side.id, hints: side.hints });
        }
      }
    }
    return targets.filter((target) => (state.hintTier[target.id] || 0) < (target.hints || []).length);
  }

  function wrongAnswer(state, role, out, { id, title, hints }) {
    state.attempts[id] = (state.attempts[id] || 0) + 1;
    state.counters.wrong += 1;
    out.event({ speaker: 'SYSTEM', kind: 'fail', from: role, text: `${roomLabel(role)} 解鎖失敗：${title}`, ref: id });

    // Deterministic "1 in 3": the 2nd, 5th, 8th… wrong answer in the room.
    const pool = npc.wrongAnswer || [];
    if (pool.length > 0 && state.counters.wrong % 3 === 2) {
      const line = pool[Math.floor(state.counters.wrong / 3) % pool.length];
      out.lines(line, { speaker: 'ECHO', only: role, delay: 900, immediate: true });
    }
    if (state.attempts[id] % config.autoHintEvery === 0) giveHint(state, out, id, hints);
    return result('wrong', '答案不符。');
  }

  // ---------- actions ----------

  function requireStarted(state) {
    if (!state.startedAt) throw new GameError('NOT_STARTED', '等待另一台終端連線。', 409);
  }

  function cleanAnswer(value) {
    const text = String(value ?? '').trim();
    if (text === '') throw new GameError('EMPTY_ANSWER', '請輸入答案。');
    if (text.length > MAX_ANSWER_LENGTH) throw new GameError('ANSWER_TOO_LONG', '答案太長了。');
    return text;
  }

  function submitStep(state, role, action, out) {
    requireStarted(state);
    const step = model.currentStep(state);
    if (!step || step.id !== action.stepId) return result('stale', '這道封條已經不是目前的進度。');
    const text = cleanAnswer(action.value);

    if (step.kind === 'choice') {
      const choice = step.choices.find((option) => normalizeAnswer(option) === normalizeAnswer(text));
      if (!choice) return result('invalid', `請輸入 ${step.choices.join(' 或 ')}。`);
      if (step.mode !== 'joint') {
        solveStep(state, out, step, role, choice);
        return result('correct', '已記錄。');
      }
      return submitJoint(state, role, step, choice, out);
    }

    if (!matchesAnswer(text, step.answers)) return wrongAnswer(state, role, out, step);
    const value = normalizeAnswer(text);
    if (step.mode !== 'joint') {
      solveStep(state, out, step, role, value);
      return result('correct', '封條解除。');
    }
    return submitJoint(state, role, step, value, out);
  }

  function submitJoint(state, role, step, value, out) {
    const partner = otherRole(role);
    const entry = state.joint[step.id] || (state.joint[step.id] = { A: null, B: null });
    const firstTime = entry[role] == null;
    entry[role] = value;

    if (entry[partner] == null) {
      if (firstTime) out.lines(npc.jointWaiting, { speaker: 'SYSTEM', only: partner, immediate: true });
      return result('waiting', '已送出，等待對方覆核。');
    }
    if (step.kind === 'choice' && entry[partner] !== value) {
      entry.A = null;
      entry.B = null;
      out.lines(npc.jointMismatch, { speaker: 'ECHO', immediate: true });
      return result('mismatch', '兩端意見不一致，請協調後重新送出。');
    }
    solveStep(state, out, step, 'both', value);
    return result('correct', '雙方確認，封條解除。');
  }

  function submitSide(state, role, action, out) {
    requireStarted(state);
    const side = model.sidesById.get(action.sideId);
    if (!side || !model.sideAvailable(side, state, role)) {
      throw new GameError('SIDE_NOT_FOUND', '找不到這個調查。', 404);
    }
    if (model.phaseOf(state) === 'ending' || state.sides[side.id]?.solved) {
      return result('stale', '這份證據已經歸檔。');
    }
    const text = cleanAnswer(action.value);
    if (!matchesAnswer(text, side.answers)) return wrongAnswer(state, role, out, side);
    solveSide(state, out, side, role);
    return result('correct', '證據已歸檔。');
  }

  function openFile(state, role, action, out) {
    const file = model.filesById.get(action.fileId);
    const status = file ? model.fileStatus(file, state, role) : 'absent';
    if (status === 'absent') throw new GameError('FILE_NOT_FOUND', '找不到這個檔案。', 404);
    if (status === 'locked') throw new GameError('FILE_LOCKED', '檔案仍受保護。', 403);
    if (state.opened[role].includes(file.id)) return result('opened');
    state.opened[role].push(file.id);
    // onOpen lines go to the opener unless the line explicitly says otherwise.
    out.lines(file.onOpen, { speaker: 'ECHO', audience: role, sender: role, immediate: true });
    return result('opened');
  }

  function chat(state, role, action, out) {
    const text = String(action.text ?? '').replace(/\s+/g, ' ').trim();
    if (text === '') throw new GameError('EMPTY_MESSAGE', '訊息是空的。');
    if (text.length > MAX_CHAT_LENGTH) throw new GameError('MESSAGE_TOO_LONG', `訊息最多 ${MAX_CHAT_LENGTH} 字。`);
    out.event({ speaker: role, kind: 'chat', from: role, text });
    if (state.startedAt) reactToChat(state, role, text, out);
    return result('sent');
  }

  // At most one reaction per speaker per message (ECHO and 老許 may both
  // answer); each reaction fires once per room.
  function reactToChat(state, role, text, out) {
    const lower = text.toLowerCase();
    const answered = new Set();
    for (const reaction of npc.chatReactions || []) {
      const speaker = SPEAKER_ALIASES[reaction.speaker] || reaction.speaker;
      if (answered.has(speaker) || state.firedReactions.includes(reaction.id)) continue;
      if (!reaction.keywords.some((keyword) => lower.includes(String(keyword).toLowerCase()))) continue;
      state.firedReactions.push(reaction.id);
      out.lines(reaction.lines, {
        speaker: reaction.speaker,
        audience: reaction.audience === 'sender' ? role : 'both',
        sender: role,
        delay: 1200,
        stagger: 1800,
        immediate: true
      });
      answered.add(speaker);
    }
  }

  function callRadio(state, role, action, out) {
    requireStarted(state);
    if (out.now < state.radioReadyAt) {
      const seconds = Math.ceil((state.radioReadyAt - out.now) / 1000);
      return result('cooldown', `${stripSpeakerPrefix(npc.radioCooldown || '等一下。')}（${seconds} 秒）`);
    }
    state.radioReadyAt = out.now + config.radioCooldownMs;

    const targets = hintTargets(state, role);
    const target = targets.find((candidate) => candidate.id === action.target) || targets[0];
    if (target && giveHint(state, out, target.id, target.hints)) return result('hint', '老許回應了。');

    const idle = npc.radioIdle || [];
    if (idle.length > 0) {
      out.lines(idle[state.counters.radioIdle % idle.length], { speaker: 'RADIO', immediate: true });
      state.counters.radioIdle += 1;
    }
    return result('idle', '老許那邊沒有新消息。');
  }

  function answerTemptation(state, role, action, out) {
    const temptation = model.temptationsById.get(action.id);
    if (!temptation || temptation.role !== role) {
      throw new GameError('TEMPTATION_NOT_FOUND', '沒有這則請求。', 404);
    }
    if (action.choice !== 'accept' && action.choice !== 'refuse') {
      throw new GameError('BAD_CHOICE', '只能選擇 accept 或 refuse。');
    }
    const record = state.temptations[temptation.id];
    if (!record || record.state !== 'pending') return result('stale', '這則請求已經失效。');
    if (!model.temptationReady(state, temptation.id)) return result('stale', '這則訊息還沒傳完。');
    record.state = action.choice === 'accept' ? 'accepted' : 'refused';
    record.at = out.now;
    out.lines(temptation.options?.[action.choice]?.reply, { speaker: 'ECHO', only: role, immediate: true });
    return result(record.state);
  }

  function chooseFinal(state, role, action, out) {
    requireStarted(state);
    const phase = model.phaseOf(state);
    if (phase === 'ending') return result('stale', '結局已經決定。');
    if (phase !== 'final') throw new GameError('NOT_FINAL', '出口協定還沒開啟。', 409);

    const choice = normalizeAnswer(action.choice);
    const option = model.finalOptions(state).find((candidate) => candidate.id === choice);
    if (!option) throw new GameError('BAD_CHOICE', '請選擇 COMPLY、RESIST 或 TRUTH。');
    if (!option.available) return result('unavailable', option.reason);

    const partner = otherRole(role);
    const firstTime = state.final[role] == null;
    state.final[role] = choice;
    if (state.final[partner] == null) {
      if (firstTime) {
        out.lines(npc.finalWaiting, { speaker: 'SYSTEM', only: role, immediate: true });
        out.event({ speaker: 'SYSTEM', kind: 'system', audience: partner, text: '另一端已做出選擇。' });
      }
      return result('waiting', '已送出，等待另一端。');
    }

    const id = model.pickEnding(state.final.A, state.final.B, model.evidenceCount(state));
    out.milestone();
    state.ending = { id, at: out.now };
    out.event({ speaker: 'SYSTEM', kind: 'ending', text: content.endings[id].title, ref: id });
    return result('ending', content.endings[id].title);
  }

  const handlers = {
    submit: submitStep,
    side: submitSide,
    open: openFile,
    chat,
    radio: callRadio,
    temptation: answerTemptation,
    final: chooseFinal
  };

  function act(state, role, action) {
    if (!ROLES.includes(role)) throw new GameError('BAD_ROLE', '未知的終端。', 403);
    const handler = action && handlers[action.type];
    if (!handler) throw new GameError('BAD_ACTION', '未知的動作。');
    tick(state);
    const out = createEmitter(state, now());
    const outcome = handler(state, role, action, out);
    settle(state, out);
    return outcome;
  }

  // ---------- debug (ORPHEUS_DEBUG=1 only, never reachable from act) ----------

  function debug(state, op = {}) {
    requireStarted(state);
    tick(state);
    const out = createEmitter(state, now(), { flush: true });

    if (op.op === 'jump') {
      const target = Math.max(1, Math.min(Number(op.chapter) || 1, finalChapter));
      while (model.phaseOf(state) === 'playing' && state.chapter < target) {
        const step = model.currentStep(state);
        const value = step.kind === 'choice'
          ? (step.choices.includes(op.choice) ? op.choice : step.choices[0])
          : normalizeAnswer(step.answers[0]);
        solveStep(state, out, step, 'both', value);
        settle(state, out);
      }
    } else if (op.op === 'evidence') {
      const count = Math.max(0, Number(op.count) || 0);
      for (const side of content.sides) {
        if (model.evidenceCount(state) >= count) break;
        if (!state.sides[side.id]?.solved) solveSide(state, out, side, 'A');
      }
    } else if (op.op === 'power') {
      const remainingMs = Math.max(0, Number(op.remainingMs) || 0);
      state.startedAt = out.now - (config.powerMinutes * 60000 - remainingMs);
      announcePower(state, out);
    } else {
      throw new GameError('BAD_DEBUG_OP', 'op must be jump, evidence or power.');
    }
    settle(state, out);
    return result('debug', op.op);
  }

  function view(state, role) {
    return buildView(model, state, role, now());
  }

  return { model, createGame, start, tick, act, view, debug };
}

module.exports = { createEngine };
