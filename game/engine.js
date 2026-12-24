// The v3 game engine. It mutates a plain room state object in place; the store
// wraps every call in a transaction. Time comes from the injected `now`.
//
//   const engine = createEngine(content, { now });
//   const state = engine.createGame('123456');
//   engine.start(state);                 // when B joins
//   engine.act(state, 'A', { type: 'submit', stepId, value });
//   engine.tick(state);                  // time-based triggers
//   engine.view(state, 'A');

const { normalizeAnswer, matchesAnswer, needsYear, fitsFormat } = require('./normalize');
const { evaluate } = require('./conditions');
const { GameError } = require('./errors');
const { createModel, otherRole, audienceIncludes, ROLES } = require('./model');
const { buildView } = require('./view');

const POWER_MARKS = [45, 30, 15, 5, 0];
const GROUP_GAP_MS = 800;
const MAX_ANSWER_LENGTH = 120;
const MAX_CHAT_LENGTH = 300;
const SPEAKER_ALIASES = { 老許: 'RADIO' };
const NEEDS_YEAR = '日期要寫年月日，格式 YYYY-MM-DD。這次不算答錯。';
const STARTUP_SWITCHES = ['AUX', 'CORE', 'EMERGENCY'];
const LAOXU_NAMES = /老許|許先生|許大哥|許伯|許守仁|警衛先生|警衛大哥|保全大哥/;
// Talking about him rather than to him: 「老許說白色第一個」「去問老許」.
const ABOUT_LAOXU = /(?:跟|問|叫|聽|找|是)老許|老許(?:他|剛剛|剛才|剛|也|有)*(?:說|講|的)/;
const ASKING = /[?？嗎呢]|怎|什麼|誰|哪|覺得|幾|多久|多少|是不是|會不會|想不想|有沒有|要不要|好不好|可不可以/;
const PUNCTUATION = /[\s，,。.!！~～…、?？]/g;
// Talking to ECHO by name, rather than about it: 「ECHO，你在嗎」, 「謝謝你，ECHO」,
// but not 「ECHO 叫我標記你」 or 「ECHO：「照做就好」」.
const ECHO_ALONE = /^[\s@,，。.!！?？~～…]*echo[\s,，。.!！?？~～…]*$/i;
const TO_ECHO = new RegExp([
  '^[\\s@]*(?:(?:欸|喂|嘿|嗨|哈囉|那|好|所以|拜託|謝謝你?|謝啦|謝了|對不起|hey|hi|hello)[\\s,，。.!！~～…]*)?echo\\s*'
    + '(?:$|[,，。.!！?？~～…]+(?!\\s*它)|[:：](?!\\s*[「『"“])|你(?!那邊|那裡|那端|這邊)|妳|您|在嗎|在不在|還在嗎|謝謝|感謝|對不起|抱歉|閉嘴|安靜'
    + '|別[吵說講再鬧]|請[問說閉安回]|哈囉|嗨|早安|晚安'
    // A space where others type a comma: 「ECHO 答案是什麼」.
    + '|我|為什麼|為何|誰|怎麼|到底|不要|幫|回答|告訴|再見|掰掰|日期|答案|何以安|以安|能不能|可不可以|是不是|有沒有'
    + '|門為|這裡是|這是哪|發生|今天幾|今天星期|今天禮拜|選哪|如果|follow|verify|comply|resist|truth'
    + '|什麼(?!時候)|現在(?!又|在|正)|可以(?!相信|信))',
  '[,，。!！…]\\s*echo\\s*(?:[。.!！?？~～…]*$|[,，]\\s*你)',
  '(?:在嗎|謝謝你?|閉嘴|安靜|對不起|晚安)\\s*echo[\\s。.!！?？~～…]*$'
].join('|'), 'i');
const ASKED_BACK = /^[啦的了喔]*\s*[嗎吧?？]/;
const JUST_SPOKE_MS = 60000;
// How long a partner's answer still counts as just solved.
const JUST_SOLVED_MS = 60000;
// ECHO notices a player who has gone quiet, but it should feel like an
// observation rather than another hint timer.  The counters live in the room
// state so reconnects cannot reset the limit or make the private line repeat.
const ECHO_OBSERVATION_LINES = [
  '你那邊好一陣子沒動靜了。我沒有要催你。',
  '還在嗎？慢慢想，沒關係。你想了多久，我都有記。'
];
// From chapter 6 on it has stopped being patient.
const ECHO_OBSERVATION_LATE = [
  '你那邊好一陣子沒動靜了。……不用想了，交給我就好。',
  '還在嗎？你停了多久，我都有記。先把出口交給我。'
];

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
        const list = asList(rawLines)
          .filter((raw) => !raw.when || evaluate(raw.when, { state, role: raw.audience }))
          .map((raw, index) => toLine(raw, defaults, index));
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
      laoxuReply: { readyAt: 0, count: 0 },
      echoReply: {}, // per role: { readyAt, count, quietUntil }
      nudged: {},
      sides: {},
      opened: { A: [], B: [] },
      known: { A: [], B: [] },
      temptations: {},
      traps: { A: null, B: null },
      // A2's deletion is real, but the two-person B1 paper backup can restore
      // the pre-deletion snapshot. Pending requests survive reloads.
      mirrorRecovery: { nextRequestId: 1, pending: null, restored: false },
      authorizationAudit: {
        mode: null, status: 'none', sources: { A: false, B: false }, recoveredFromAuto: false
      },
      switchboard: {
        slot: 0,
        pending: { A: null, B: null },
        batch: { A: false, B: false },
        fault: null,
        reset: { A: false, B: false },
        faults: 0
      },
      final: { A: null, B: null },
      finalRoute: {
        pending: null,
        nextRequestId: 1,
        roles: { A: { blocked: false }, B: { blocked: false } },
        history: []
      },
      ending: null,
      offline: { A: false, B: false },
      firedReactions: [],
      echoObservation: {
        A: { lastMeaningfulAt: null, lastObservedAt: null, count: 0 },
        B: { lastMeaningfulAt: null, lastObservedAt: null, count: 0 }
      },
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
    ensureEchoObservation(state, at, true);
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
    out.lines(npc.finalOpen, { speaker: 'ORPHEUS' });
  }

  function expirePendingTemptations(state, at) {
    for (const record of Object.values(state.temptations)) {
      if (record.state === 'pending') Object.assign(record, { state: 'ignored', at });
    }
  }

  function solveStep(state, out, step, by, value) {
    out.milestone();
    state.solved[step.id] = { by, at: out.now, value };
    if (step.id === 'ch4.authorization') {
      const audit = state.authorizationAudit || (state.authorizationAudit = {
        mode: null, status: 'none', sources: { A: false, B: false }, recoveredFromAuto: false
      });
      audit.mode = value;
      audit.status = model.filesById.has('main.a.checksum') && model.filesById.has('main.b.current_version')
        ? 'pending' : 'none';
      audit.recoveredFromAuto = false;
      audit.sources = sourceAuditState(state);
    }
    if (step.id === 'ch5.proof' && requiresSourceAudit(state)) {
      const audit = state.authorizationAudit;
      audit.sources = sourceAuditState(state);
      audit.status = audit.sources.A && audit.sources.B ? 'manual' : 'auto';
      audit.recoveredFromAuto = false;
      if (audit.status === 'auto') {
        out.event({
          speaker: 'SYSTEM', kind: 'audit', audience: 'both', ref: step.id,
          text: '校驗日期是照 ECHO 講的填的，還沒有兩端都核對過。要補核：A 開 /private/checksum_paper.txt，B 開 /private/current_version_diff.txt。'
        });
      }
    }
    delete state.joint[step.id];
    out.event({ speaker: 'SYSTEM', kind: 'unlock', text: `已解開：${step.title}`, ref: step.id });
    const conditionalSolve = (step.onSolveWhen || []).find((variant) =>
      variant.when && evaluate(variant.when, { state, role: by }));
    out.lines(conditionalSolve?.lines || step.onSolve, { speaker: 'ECHO' });
    if (step.onSolveByChoice) out.lines(step.onSolveByChoice[value], { speaker: 'ECHO' });
    if (step.id === 'ch5.fragments' && state.solved['ch4.authorization']?.value === 'FOLLOW') {
      out.lines([{ text: '校驗簿跟版本差異，我都對過了。校驗日期是 2038-04-18，直接填就好。', delay: 2500 }], { speaker: 'ECHO', ref: step.id });
    }
    advance(state, out, step);
  }

  function advance(state, out, solvedStep = null) {
    const chapter = chapters[state.chapter - 1];
    if (solvedStep?.parallelGroup) {
      const group = chapter.steps.filter((candidate) => candidate.parallelGroup === solvedStep.parallelGroup);
      const complete = group.every((candidate) => state.solved[candidate.id]);
      if (!complete) {
        // Keep the cursor inside the group for legacy clients.  model.currentStep
        // will expose the first remaining investigation, while parallel clients
        // receive all of them through view.parallelSteps.
        state.stepIndex = chapter.steps.findIndex((candidate) =>
          candidate.parallelGroup === solvedStep.parallelGroup && !state.solved[candidate.id]);
        state.stepStartedAt = out.now;
        return;
      }
      state.stepIndex = Math.max(...group.map((candidate) => chapter.steps.indexOf(candidate))) + 1;
      state.stepStartedAt = out.now;
      if (state.stepIndex < chapter.steps.length) return;
    } else {
      state.stepIndex += 1;
      state.stepStartedAt = out.now;
      if (state.stepIndex < chapter.steps.length) return;
    }

    out.lines(chapter.onComplete, { speaker: 'ECHO' });
    state.chapter += 1;
    state.stepIndex = 0;
    if (state.chapter < finalChapter) startChapter(state, out);
    else openFinal(state, out);
  }

  function solveSide(state, out, side, by) {
    state.sides[side.id] = { solved: true, at: out.now, by };
    out.event({ speaker: 'SYSTEM', kind: 'evidence', text: `取得證據：${side.evidence.title}`, ref: side.id });
    out.event({ speaker: 'SYSTEM', kind: 'evidence', text: side.evidence.summary, ref: side.id });
    // The client never puts another reply between the lines of his apology.
    out.lines(side.onSolve, { speaker: 'RADIO', kind: npc.smallTalkPause?.side === side.id ? 'apology' : null });
    for (const heldRole of ROLES) {
      const trap = state.traps?.[heldRole];
      if (trap?.recoverWith !== side.id && !(trap?.requiresMirrorEvidence && side.id === 's3')) continue;
      releaseHold(state, out, heldRole, 'S3 證明 ECHO 會先把回答寫好。人工覆核接管，授權暫停已解除。');
    }
  }

  // The hold on the authorization ends; the mirror file B handed over does not
  // come back. echo_mirror_pause.log says the same (condition { held: 'B' }).
  function releaseHold(state, out, role, text) {
    const trap = state.traps[role];
    state.traps[role] = null;
    out.event({
      speaker: 'SYSTEM', kind: 'trap', audience: role, ref: trap.id,
      text: `${text}交給 ECHO 的 A 端鏡像沒有歸還。`
    });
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
      // Straight away, not behind the chapter's dialogue: the files are already
      // in the player's tree.
      pushEvent(state, { speaker: 'SYSTEM', kind: 'system', audience: role, text: `新檔案：${paths.join('、')}` }, out.now);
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
    if (phase === 'playing') observeIdlePlayers(state, out);
    settle(state, out);
  }

  // The store decides who is connected; the partner hears about it once per
  // change. Pushed directly so it never flushes story lines still waiting.
  function setPresence(state, role, online) {
    const offline = state.offline || (state.offline = { A: false, B: false });
    if (offline[role] === !online) return;
    offline[role] = !online;
    if (!['playing', 'final'].includes(model.phaseOf(state))) return;
    pushEvent(state, {
      speaker: 'SYSTEM', kind: 'presence', audience: otherRole(role),
      text: online ? '另一端重新連線。' : '另一端斷線了。進度還在，對方打開同一個網址就能繼續。'
    }, now());
  }

  // Older rooms can be loaded without this field.  Fill only missing pieces;
  // never reset a counter or timestamp during a reconnect or a normal tick.
  function ensureEchoObservation(state, at, initialize) {
    const records = state.echoObservation || (state.echoObservation = {});
    for (const role of ROLES) {
      const record = records[role] || (records[role] = {});
      if (!Number.isFinite(record.lastMeaningfulAt)) {
        record.lastMeaningfulAt = initialize && state.startedAt ? state.startedAt : at;
      }
      if (!Number.isFinite(record.lastObservedAt)) record.lastObservedAt = null;
      if (!Number.isInteger(record.count) || record.count < 0) record.count = 0;
    }
    return records;
  }

  function markMeaningfulAction(state, role, at) {
    if (!state.startedAt || model.phaseOf(state) === 'ending') return;
    ensureEchoObservation(state, at, false)[role].lastMeaningfulAt = at;
  }

  function observeIdlePlayers(state, out) {
    const records = ensureEchoObservation(state, out.now, false);
    const observationLimit = Math.min(config.echoObservationLimit, ECHO_OBSERVATION_LINES.length);
    for (const role of ROLES) {
      const record = records[role];
      if (record.count >= observationLimit) continue;
      if (out.now - record.lastMeaningfulAt < config.echoObservationAfterMs) continue;
      if (record.lastObservedAt != null
        && out.now - record.lastObservedAt < config.echoObservationCooldownMs) continue;
      record.count += 1;
      record.lastObservedAt = out.now;
      out.event({
        speaker: 'ECHO',
        text: (state.chapter >= 6 ? ECHO_OBSERVATION_LATE : ECHO_OBSERVATION_LINES)[record.count - 1],
        only: role,
        audience: role,
        kind: 'observation',
        ref: `echo-observation-${record.count}`
      });
    }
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
    const steps = model.activeSteps(state);
    if (steps.length === 0) return;
    const elapsed = out.now - state.stepStartedAt;

    // A parallel investigation has one shared idle clock, but its prompts
    // must not arrive as an unreadable burst. Emit at most one pending nudge
    // per tick, choosing the first unsent prompt in content order. The next
    // tick picks the other investigation (and later tiers) fairly.
    if (steps[0].parallelGroup) {
      const candidates = [];
      for (const step of steps) {
        const flags = state.nudged[step.id] || [false, false];
        const index = config.nudgeMs.findIndex((afterMs, tier) => !flags[tier] && elapsed >= afterMs);
        if (index >= 0) candidates.push({ step, index, count: flags.filter(Boolean).length });
      }
      if (candidates.length === 0) return;
      candidates.sort((a, b) => a.count - b.count
        || a.index - b.index
        || steps.indexOf(a.step) - steps.indexOf(b.step));
      const { step, index } = candidates[0];
      const flags = state.nudged[step.id] || (state.nudged[step.id] = [false, false]);
      flags[index] = true;
      out.lines(step.nudges?.[index], { speaker: 'RADIO' });
      return;
    }

    const step = steps[0];
    config.nudgeMs.forEach((afterMs, index) => {
      if (state.nudged[step.id]?.[index] || elapsed < afterMs) return;
      const flags = state.nudged[step.id] || (state.nudged[step.id] = [false, false]);
      flags[index] = true;
      // "The manual has two pages" is no use once they are at the switches.
      if (index === 0 && step.switchboard === true && switchboardTouched(state)) return;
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
    for (const step of model.activeSteps(state)) targets.push({ id: step.id, hints: step.hints });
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

  function startupSwitchboard(state) {
    return state.switchboard || (state.switchboard = {
      slot: 0,
      pending: { A: null, B: null },
      batch: { A: false, B: false },
      fault: null,
      reset: { A: false, B: false },
      faults: 0
    });
  }

  function switchboardTouched(state) {
    const board = startupSwitchboard(state);
    return Boolean(board.outcome || board.slot > 0 || board.pending.A || board.pending.B || board.batch.A || board.batch.B);
  }

  // How the last shared operation ended, for the player who was waiting on it.
  function boardOutcome(board, ok, text) {
    board.outcome = { id: (board.outcome?.id || 0) + 1, ok, text };
  }

  function startupTokens(value) {
    return normalizeAnswer(value).split(' ').filter(Boolean);
  }

  function startupFault(state, role, out) {
    const board = startupSwitchboard(state);
    board.fault = 'emergency-premature';
    board.faults += 1;
    board.pending = { A: null, B: null };
    board.batch = { A: false, B: false };
    board.reset = { A: false, B: false };
    boardOutcome(board, false, 'EMERGENCY 順序錯誤，配電盤斷開了。兩端都輸入 reset 才能重來。');
    out.event({
      speaker: 'SYSTEM',
      kind: 'switch-fault',
      audience: 'both',
      ref: 'ch1.startup',
      text: 'EMERGENCY 太早啟動，配電盤斷開。兩端都要輸入 reset。'
    });
    return result('fault', 'EMERGENCY 順序錯誤，配電盤斷開了。兩端都輸入 reset 才能重來。');
  }

  function submitStartupBatch(state, role, step, value, out) {
    const board = startupSwitchboard(state);
    if (board.fault) return result('blocked', '配電盤還斷著。兩端都要先輸入 reset。');
    if (board.reset.A || board.reset.B) return result('blocked', '配電盤重置中，等待兩端都輸入 reset。');
    const tokens = startupTokens(value);
    if (tokens.length !== STARTUP_SWITCHES.length || tokens.some((token, index) => token !== STARTUP_SWITCHES[index])) {
      if (tokens.length === STARTUP_SWITCHES.length) {
        const wrong = wrongAnswer(state, role, out, step);
        return { ...wrong, message: '順序不對。請在配電盤上一個一個按開關，兩端按同一個才算數。' };
      }
      return result('invalid', '請在配電盤上一個一個按開關，或輸入 switch 加開關名稱。');
    }
    if (board.slot !== 0 || board.pending.A || board.pending.B) {
      return result('blocked', '已經開始一個一個按了，請接著按下一個。要重來，兩端都輸入 reset。');
    }
    if (board.batch[role]) return result('waiting', '完整順序已送出，等對方也送出一樣的。');
    board.batch[role] = true;
    const joint = state.joint[step.id] || (state.joint[step.id] = { A: null, B: null });
    joint[role] = STARTUP_SWITCHES.join(' ');
    const partner = otherRole(role);
    if (!board.batch[partner]) {
      out.lines(npc.jointWaiting, { speaker: 'SYSTEM', only: partner, immediate: true });
      return result('waiting', '完整順序已送出，等對方也送出一樣的。');
    }
    joint[partner] = STARTUP_SWITCHES.join(' ');
    board.batch = { A: false, B: false };
    solveStep(state, out, step, 'both', STARTUP_SWITCHES.join(' '));
    return result('correct', '兩端確認，配電盤啟動。');
  }

  function submitSwitch(state, role, action, out) {
    requireStarted(state);
    const step = model.currentStep(state);
    if (!step || step.switchboard !== true) return result('stale', '現在用不到配電盤。');
    if (action.stepId && action.stepId !== step.id) return result('stale', '配電盤的進度變了，請重新打開封條。');
    const board = startupSwitchboard(state);
    if (board.fault) return result('blocked', '配電盤還斷著。兩端都要先輸入 reset。');
    if (board.reset.A || board.reset.B) return result('blocked', '配電盤重置中，等待兩端都輸入 reset。');
    if (board.batch.A || board.batch.B) {
      return result('blocked', `${board.batch[role] ? '你' : '另一端'}已送出完整順序。兩端都送完整順序，或都輸入 reset，再一個一個按。`);
    }
    const token = normalizeAnswer(action.value);
    if (!STARTUP_SWITCHES.includes(token)) return result('invalid', '開關只有 AUX、CORE、EMERGENCY。');
    if (board.slot >= STARTUP_SWITCHES.length) return result('stale', '配電盤已啟動。');
    if (board.pending[role] != null) {
      if (board.pending[role] === token) return result('waiting', '你已經送出了，等對方也按同一個開關。');
      return result('invalid', '這一格已送出，不能改。等待另一端；兩端不一樣就會重來。');
    }
    board.pending[role] = token;
    const partner = otherRole(role);
    if (board.pending[partner] == null) {
      out.lines(npc.jointWaiting, { speaker: 'SYSTEM', only: partner, immediate: true });
      return result('waiting', `已送出 ${token}，等對方也按同一個開關。`);
    }
    if (board.pending[partner] !== token) {
      board.pending = { A: null, B: null };
      boardOutcome(board, false, '兩端按的開關不一樣，這一格重來。');
      out.lines(npc.jointMismatch, { speaker: 'ECHO', immediate: true });
      return result('mismatch', '兩端按的開關不一樣，這一格重來。');
    }
    board.pending = { A: null, B: null };
    if (token === 'EMERGENCY' && board.slot !== 2) return startupFault(state, role, out);
    if (token !== STARTUP_SWITCHES[board.slot]) {
      boardOutcome(board, false, `${token} 不是這一格的開關，這一格重來。`);
      out.event({
        speaker: 'SYSTEM',
        kind: 'switch-error',
        audience: 'both',
        ref: `ch1.startup.${token.toLowerCase()}`,
        text: `${token} 的順序不對，這一格重來。請再看一次手冊。`
      });
      return result('wrong', `${token} 不是這一格的開關，這一格重來。`);
    }
    board.slot += 1;
    boardOutcome(board, true, `${token} 已由兩端確認（${board.slot}/3）。`);
    out.event({
      speaker: 'SYSTEM',
      kind: 'switch',
      audience: 'both',
      ref: `ch1.startup.${token.toLowerCase()}`,
      text: `${token} 開關已由兩端確認（${board.slot}/3）。`
    });
    if (board.slot < STARTUP_SWITCHES.length) return result('waiting', `${token} 已確認，接著按下一個開關。`);
    solveStep(state, out, step, 'both', STARTUP_SWITCHES.join(' '));
    return result('correct', '兩端確認，配電盤啟動。');
  }

  function resetSwitchboard(state, role, action, out) {
    requireStarted(state);
    const step = model.currentStep(state);
    if (!step || step.switchboard !== true) return result('stale', '目前沒有需要重置的配電盤。');
    const board = startupSwitchboard(state);
    const wasFault = Boolean(board.fault);
    const hasPending = board.fault || board.slot > 0 || board.batch.A || board.batch.B || board.pending.A || board.pending.B;
    if (!hasPending) return result('stale', '配電盤沒有故障，也沒有要取消的操作。');
    if (board.reset[role]) return result('waiting', board.reset[otherRole(role)]
      ? '另一端也送出 reset 了。' : '已送出 reset，等待另一端確認。');
    board.reset[role] = true;
    const partner = otherRole(role);
    if (!board.reset[partner]) {
      out.event({
        speaker: 'SYSTEM',
        kind: 'switch-reset-request',
        audience: partner,
        ref: 'ch1.startup',
        text: '另一端要重置配電盤。同意就輸入 reset。'
      });
      return result('waiting', wasFault
      ? '已送出 reset，等待另一端也輸入 reset。'
      : '已送出 reset，等待另一端也輸入，才會取消。');
    }
    board.slot = 0;
    board.pending = { A: null, B: null };
    board.batch = { A: false, B: false };
    board.fault = null;
    board.reset = { A: false, B: false };
    delete state.joint[step.id];
    boardOutcome(board, true, '兩端都確認了，配電盤已重置。請從 AUX 開始。');
    out.event({
      speaker: 'SYSTEM',
      kind: 'switch-reset',
      audience: 'both',
      ref: 'ch1.startup',
      text: wasFault
        ? '配電盤恢復了，從 AUX 重新開始。'
        : '剛才按的都取消了，從 AUX 重新開始。'
    });
    return result('reset', '配電盤已重置，請從 AUX 開始。');
  }

  function submitStep(state, role, action, out) {
    requireStarted(state);
    let step = model.stepForAction(state, action.stepId);
    if (!step) return result('stale', '這道封條已經不是目前的進度。');

    const text = cleanAnswer(action.value);
    const credential = state.solved['ch4.credential'];
    if (step.id === 'ch4.authorization' && credential?.value
      && matchesAnswer(text, [credential.value])) {
      return result('stale', '控制室憑證已確認。接下來兩端一起選 FOLLOW 或 VERIFY。');
    }

    const solvedAlready = solvedByPartner(state, role, step, text, out.now);
    if (solvedAlready) return result('stale', `「${solvedAlready.title}」對方已經解開了，這次不算答錯。`);
    const notAnAnswer = misplacedAnswer(state, role, step, text);
    if (notAnAnswer) return result('invalid', notAnAnswer);

    if (step.id === 'ch5.proof' && requiresSourceAudit(state)) {
      const audit = state.authorizationAudit;
      const sources = sourceAuditState(state);
      audit.sources = sources;
      if (audit.mode === 'VERIFY' && !(sources.A && sources.B)) {
        if (!audit.verifyNotified) {
          audit.verifyNotified = true;
          out.event({
            speaker: 'SYSTEM', kind: 'system', audience: 'both', ref: step.id,
            text: '授權模式是 VERIFY：A 要先看 /private/checksum_paper.txt，B 要先看 /private/current_version_diff.txt，才能送出校驗日期。'
          });
        }
        const paths = { A: '/private/checksum_paper.txt', B: '/private/current_version_diff.txt' };
        return result('blocked', sources[role]
          ? `你的看過了，對方還沒看 ${paths[otherRole(role)]}。請對方打開，你再送一次。這次不算答錯。`
          : `你還沒看 ${paths[role]}。打開看過，再送一次。這次不算答錯。`);
      }
    }

    const trap = model.activeTrap(state, role);
    if (trap && step.id === 'ch4.authorization') {
      const partner = otherRole(role);
      const entry = state.joint[step.id];
      // The first message is the same for both kinds of hold, so B cannot
      // infer A's private a2 choice from it. The paper route is named only
      // once the partner's answer has turned out not to be enough.
      if (entry?.[partner] != null && trap.requiresMirrorEvidence && !state.sides.s3?.solved
        && !state.mirrorRecovery?.restored) {
        if (!trap.evidenceNotified) {
          trap.partnerNotified = true;
          trap.evidenceNotified = true;
          out.event({
            speaker: 'SYSTEM', kind: 'system', audience: partner, ref: step.id,
            text: '另一端的授權還卡在來源核對。請一起查完支線 S3（按下方的「證據」打開），或由 A 端提出紙本核對（輸入 mirror 查看）。'
          });
        }
        out.event({
          speaker: 'SYSTEM', kind: 'trap', audience: role, ref: trap.id,
          text: '另一端選好了，可是這端的來源還對不上。請查完支線 S3（按下方的「證據」打開），或由 A 端提出紙本核對。'
        });
        return result('blocked', '來源還沒核對，不能授權。請查完支線 S3（按下方的「證據」打開），或由 A 端提出紙本核對。');
      }
      if (entry?.[partner] == null) {
        if (!trap.partnerNotified) {
          trap.partnerNotified = true;
          out.event({
            speaker: 'SYSTEM', kind: 'system', audience: partner, ref: step.id,
            text: '另一端的授權被擋住了。請你先送出選擇，再請對方試一次。還是不行，就一起查支線 S3（按下方的「證據」打開）。'
          });
        }
        out.event({
          speaker: 'SYSTEM',
          kind: 'trap',
          audience: role,
          ref: trap.id,
          text: 'ECHO 已暫停這端的授權。請對方先送出選擇，你再試一次。還是不行，就一起查支線 S3（按下方的「證據」打開）。'
        });
        return result('blocked', '這端被 ECHO 暫停了。請對方先送出選擇，你再試一次。');
      }
    }
    if (step.switchboard === true) return submitStartupBatch(state, role, step, text, out);

    if (step.kind === 'choice') {
      const choice = step.choices.find((option) => normalizeAnswer(option) === normalizeAnswer(text));
      if (!choice) return result('invalid', `請輸入 ${step.choices.join(' 或 ')}。`);
      if (step.mode !== 'joint') {
        solveStep(state, out, step, role, choice);
        return result('correct', '已記錄。');
      }
      return submitJoint(state, role, step, choice, out);
    }

    if (step.parallelGroup && !matchesAnswer(text, step.answers)) {
      // Parallel questions share one seal, so a right answer counts for
      // whichever open question it solves.
      // A wrong one belongs to the question it was written for, so a date can
      // never be tried for free against the drive names.
      const open = model.activeSteps(state);
      step = open.find((candidate) => matchesAnswer(text, candidate.answers))
        || [step, ...open].find((candidate) => fitsFormat(text, candidate.answers))
        || step;
    }
    if (!matchesAnswer(text, step.answers)) {
      if (needsYear(text, step.answers)) return result('invalid', NEEDS_YEAR);
      if (step.parallelGroup && !fitsFormat(text, step.answers)) {
        return result('invalid', `「${step.title}」要照格式填。${step.format}。這次不算答錯。`);
      }
      return wrongAnswer(state, role, out, step);
    }
    const value = normalizeAnswer(text);
    if (step.mode !== 'joint') {
      solveStep(state, out, step, role, value);
      return result('correct', step.id === 'ch5.fragments' && state.solved['ch4.authorization']?.value === 'FOLLOW'
        ? `答對了：${step.title}。校驗日期 ECHO 會在對講機報給你們，你們也可以自己核對來源。`
        : `答對了：${step.title}。`);
    }
    return submitJoint(state, role, step, value, out);
  }

  // A side case's answer, or a sentence meant for the partner, typed into the
  // seal. Neither is a try at the seal's question.
  function misplacedAnswer(state, role, step, text) {
    if (matchesAnswer(text, step.answers)) return null;
    // Not for a date: a wrong guess here would give the side case away.
    const side = content.sides.find((candidate) => !state.sides[candidate.id]?.solved
      && model.sideAvailable(candidate, state, role) && matchesAnswer(text, candidate.answers));
    if (side && !/^\d{4}-/.test(normalizeAnswer(text))) {
      return `這是支線 ${side.id.toUpperCase()} 的答案。請輸入 submit ${side.id} ${text}。這次不算答錯。`;
    }
    if (/\p{Script=Han}/u.test(text.replace(/[年月日號]/g, ''))) {
      return '這裡只收英文和數字的答案。要跟對方說話，請用 COMMS，或輸入 say 再加上要說的話。這次不算答錯。';
    }
    return null;
  }

  // Both players work on the same questions, so a right answer can arrive just
  // after the partner's. It is late, not wrong.
  function solvedByPartner(state, role, step, text, at) {
    if (matchesAnswer(text, step.answers)) return null;
    for (const [id, record] of Object.entries(state.solved)) {
      const solved = model.stepsById.get(id)?.step;
      if (!solved || solved.kind === 'choice' || record.by !== otherRole(role)) continue;
      const sameSeal = solved.parallelGroup && solved.parallelGroup === step.parallelGroup;
      if (!sameSeal && at - record.at > JUST_SOLVED_MS) continue;
      if (matchesAnswer(text, solved.answers)) return solved;
    }
    return null;
  }

  function submitJoint(state, role, step, value, out) {
    const partner = otherRole(role);
    const entry = state.joint[step.id] || (state.joint[step.id] = { A: null, B: null });
    const firstTime = entry[role] == null;
    entry[role] = value;

    if (entry[partner] == null) {
      if (firstTime) out.lines(npc.jointWaiting, { speaker: 'SYSTEM', only: partner, immediate: true });
      return result('waiting', `已送出 ${value}，等對方送出一樣的。`);
    }
    if (step.kind === 'choice' && entry[partner] !== value) {
      entry.A = null;
      entry.B = null;
      out.lines(npc.jointMismatch, { speaker: 'ECHO', immediate: true });
      return result('mismatch', '兩端選擇不一致。講好再送一次。');
    }
    const trap = model.activeTrap(state, role);
    if (trap?.source === 'b2' && !trap.requiresMirrorEvidence && step.id === 'ch4.authorization') {
      releaseHold(state, out, role, '兩端的選擇一致，這端的授權暫停已解除。');
    }
    solveStep(state, out, step, 'both', value);
    return result('correct', `雙方確認：${step.title}。`);
  }

  function submitSide(state, role, action, out) {
    requireStarted(state);
    const side = model.sidesById.get(action.sideId);
    if (!side || !model.sideAvailable(side, state, role)) {
      throw new GameError('SIDE_NOT_FOUND', '找不到這個調查。', 404);
    }
    if (model.phaseOf(state) === 'ending' || state.sides[side.id]?.solved) {
      return result('stale', `支線 ${side.id.toUpperCase()} 已經結案，這次不算答錯。主線封條請用 unlock <答案>。`);
    }
    const text = cleanAnswer(action.value);
    if (needsYear(text, side.answers)) return result('invalid', NEEDS_YEAR);
    if (!matchesAnswer(text, side.answers)) {
      const wrong = wrongAnswer(state, role, out, side);
      return { ...wrong, message: `支線 ${side.id.toUpperCase()} 的答案不符。主線封條要用 unlock <答案>。` };
    }
    solveSide(state, out, side, role);
    return result('correct', '證據已歸檔。');
  }

  function openFile(state, role, action, out) {
    const file = model.filesById.get(action.fileId);
    const status = file ? model.fileStatus(file, state, role) : 'absent';
    if (status === 'absent') throw new GameError('FILE_NOT_FOUND', '找不到這個檔案。', 404);
    if (status === 'locked') throw new GameError('FILE_LOCKED', '檔案還沒解鎖。', 403);
    if (state.opened[role].includes(file.id)) {
      if (requiresSourceAudit(state) && (file.id === 'main.a.checksum' || file.id === 'main.b.current_version')) {
        updateSourceAudit(state, out);
      }
      return result('opened');
    }
    state.opened[role].push(file.id);
    if (requiresSourceAudit(state) && (file.id === 'main.a.checksum' || file.id === 'main.b.current_version')) {
      updateSourceAudit(state, out);
    }
    // onOpen lines go to the opener unless the line explicitly says otherwise.
    out.lines(file.onOpen, { speaker: 'ECHO', audience: role, sender: role, immediate: true });
    return result('opened');
  }

  function sourceAuditState(state) {
    return {
      A: Boolean(state.opened?.A?.includes('main.a.checksum')),
      B: Boolean(state.opened?.B?.includes('main.b.current_version'))
    };
  }

  function requiresSourceAudit(state) {
    return Boolean(state.authorizationAudit?.mode && state.solved?.['ch4.authorization'])
      && model.filesById.has('main.a.checksum') && model.filesById.has('main.b.current_version');
  }

  function updateSourceAudit(state, out) {
    const audit = state.authorizationAudit;
    if (!audit || audit.status === 'manual' || model.phaseOf(state) === 'ending') return;
    const sources = sourceAuditState(state);
    audit.sources = sources;
    if (!(sources.A && sources.B) || !state.solved?.['ch5.proof']) return;
    const recovered = audit.status === 'auto';
    audit.status = 'manual';
    audit.recoveredFromAuto = recovered;
    out.event({
      speaker: 'SYSTEM', kind: 'audit', audience: 'both', ref: 'ch5.proof',
      text: recovered
        ? '紙本校驗簿跟版本差異，兩端都看過了。先前照 ECHO 講的填的日期，已補上人工核對。'
        : '紙本校驗簿跟版本差異，兩端都看過了。校驗來源已確認。'
    });
  }

  function chat(state, role, action, out) {
    const text = String(action.text ?? '').replace(/\s+/g, ' ').trim();
    if (text === '') throw new GameError('EMPTY_MESSAGE', '訊息是空的。');
    if (text.length > MAX_CHAT_LENGTH) throw new GameError('MESSAGE_TOO_LONG', `訊息最多 ${MAX_CHAT_LENGTH} 字。`);
    // Checked first: sending the message also delivers lines nobody has heard yet.
    const toLaoxu = addressesLaoxu(state, role, text, out.now);
    out.event({ speaker: role, kind: 'chat', from: role, text });
    if (state.startedAt) reactToChat(state, role, text, out, toLaoxu);
    return result('sent');
  }

  // Is this message meant for 老許? It names him, or he was the last one heard
  // on the channel. If the partner has said something else since, it is theirs.
  function addressesLaoxu(state, role, text, at) {
    if (LAOXU_NAMES.test(text)) return true;
    if (/echo/i.test(text) || Object.values(config.names).some((name) => text.includes(name))) return false;
    for (const event of [...state.events].reverse()) {
      if (at - event.at > JUST_SPOKE_MS) return false;
      if (event.kind === 'chat' && event.from !== role && !LAOXU_NAMES.test(event.text)) return false;
      // Answering a private line from ECHO, not him.
      if (['temptation', 'reply'].includes(event.kind) && event.audience === role) return false;
      if (event.speaker === 'RADIO' && audienceIncludes(event.audience, role)) return true;
    }
    return false;
  }

  // 老許 does not make small talk while his own case (S4) is open, nor over
  // his apology, which the client is still speaking for a while after the solve.
  // `apologyOnly` ignores the open case and only protects the apology.
  function smallTalkPaused(state, role, at, { apologyOnly = false } = {}) {
    const pause = npc.smallTalkPause;
    const side = pause && model.sidesById.get(pause.side);
    if (!side || !model.sideAvailable(side, state, role)) return false;
    const record = state.sides[side.id];
    if (!record?.solved) return !apologyOnly;
    return at - record.at < pause.afterMs;
  }

  // At most one reaction per speaker per message (ECHO and 老許 may both
  // answer). Public reactions fire once per room; sender-only reactions fire
  // once per role so a private prompt from A does not consume B's reply.
  // `again` lines answer every later match. A message that calls ECHO by name
  // is not for 老許 unless it names him too, and always gets an answer.
  function reactToChat(state, role, text, out, toLaoxu) {
    const lower = text.toLowerCase();
    const says = (phrases) => (phrases || []).some((phrase) => lower.includes(String(phrase).toLowerCase()));
    const named = LAOXU_NAMES.test(text) && !ABOUT_LAOXU.test(text);
    // 「沒關係」 is a statement, 「沒關係嗎？」 is not.
    const states = (phrases) => (phrases || []).some((phrase) => lower.split(phrase).slice(1).some((rest) => !ASKED_BACK.test(rest)));
    const whole = lower.replace(PUNCTUATION, '');
    // Asked about himself, he always knows; a plain greeting must not take it.
    const about = named && (npc.laoxuReplies?.about || []).find((entry) => says(entry.keywords)
      && (!entry.asking || ASKING.test(text))
      && (!entry.when || evaluate(entry.when, { state, role })));
    const answered = new Set();
    let laoxuTopic = null; // a topic of his that came up but cannot be told now: 'told' or 'held'
    const toEcho = TO_ECHO.test(text);
    const echoAlone = ECHO_ALONE.test(text);
    const echoReply = echoReplyOf(state, role);
    if (toEcho) echoReply.quietUntil = 0;
    for (const reaction of npc.chatReactions || []) {
      const speaker = SPEAKER_ALIASES[reaction.speaker] || reaction.speaker;
      const senderOnly = reaction.audience === 'sender';
      const firedKey = senderOnly ? `${reaction.id}:${role}` : reaction.id;
      const fired = state.firedReactions.includes(firedKey);
      const his = speaker === 'RADIO' && !reaction.greeting && says(reaction.keywords) && !says(reaction.unless)
        && (!reaction.when || evaluate(reaction.when, { state, role }));
      if (his && fired) laoxuTopic = 'told';
      if (answered.has(speaker) || (fired && !reaction.again)) continue;
      if (speaker === 'RADIO' && toEcho && !LAOXU_NAMES.test(text)) continue;
      // From chapter 6 he is running, then waiting at the door: no small talk.
      if (speaker === 'RADIO' && state.chapter >= 6 && !reaction.late) continue;
      if (speaker === 'ECHO' && out.now < echoReply.quietUntil) continue;
      if (reaction.toEcho && !toEcho) continue;
      if (reaction.overheard && toEcho && !echoAlone) continue;
      if (reaction.greeting && (about || (ASKING.test(text) && !reaction.keywords.includes(whole)))) continue;
      if (reaction.when && !evaluate(reaction.when, { state, role })) continue;
      if (reaction.role && reaction.role !== role) continue;
      if (!(reaction.stated ? states : says)(reaction.keywords) && !((speaker === 'ECHO' ? toEcho : named) && says(reaction.addressed))
        && !(named && !ASKING.test(text) && states(reaction.named)) && !reaction.whole?.includes(whole)) continue;
      if (says(reaction.unless)) continue;
      if (reaction.toLaoxu && !(reaction.toLaoxu === 'named' ? named : toLaoxu)) continue;
      if (reaction.asking && !ASKING.test(text)) continue;
      if (reaction.smallTalk && smallTalkPaused(state, role, out.now)) {
        if (his) laoxuTopic = laoxuTopic || 'held';
        continue;
      }
      if (reaction.afterApology && smallTalkPaused(state, role, out.now, { apologyOnly: true })) continue;
      if (!fired) state.firedReactions.push(firedKey);
      out.lines(fired ? reaction.again : reaction.lines, {
        speaker: reaction.speaker,
        kind: speaker === 'ECHO' && toEcho ? 'reply' : null,
        audience: reaction.audience === 'sender' ? role : 'both',
        sender: role,
        delay: 1200,
        stagger: 1800,
        immediate: true
      });
      answered.add(speaker);
      if (reaction.quietMs) {
        echoReply.quietUntil = out.now + reaction.quietMs;
        // The remarks about a quiet terminal wait as well.
        ensureEchoObservation(state, out.now, false)[role].lastObservedAt = echoReply.quietUntil - config.echoObservationCooldownMs;
      }
    }
    if (toEcho && !answered.has('ECHO')) answerAsEcho(state, role, out, echoReply, !echoAlone && ASKING.test(text));

    // Nothing above had an answer, but he was called by name.
    const replies = npc.laoxuReplies;
    if (!replies || !named || answered.has('RADIO')) return;
    if (state.sides.s4?.solved && states(replies.unless) && !/[?？嗎呢]/.test(text)) return;
    // Only his apology is not to be interrupted.
    if (smallTalkPaused(state, role, out.now, { apologyOnly: true })) return;
    const reply = state.laoxuReply || (state.laoxuReply = { readyAt: 0, count: 0 });
    if (out.now < reply.readyAt) return;
    const pool = about?.lines || ((state.chapter >= 6 || (!ASKING.test(text) && smallTalkPaused(state, role, out.now))) && busyLines(state))
      || (ASKING.test(text) ? replies[laoxuTopic] || replies.questions : replies.others);
    out.lines(pool[reply.count % pool.length], { speaker: 'RADIO', delay: 1200, immediate: true });
    reply.count += 1;
    reply.readyAt = out.now + replies.cooldownMs;
  }

  // What 老許 says when he has no time to chat, by where he is.
  function busyLines(state) {
    if (model.phaseOf(state) === 'final') return npc.radioFinal;
    return state.chapter >= 6 ? npc.radioRunning : npc.radioPaused;
  }

  function echoReplyOf(state, role) {
    const replies = state.echoReply || (state.echoReply = {});
    return replies[role] || (replies[role] = { readyAt: 0, count: 0, quietUntil: 0 });
  }

  // ECHO was called and has nothing specific to say. Called again right away,
  // it visibly chooses not to answer.
  function answerAsEcho(state, role, out, reply, asking) {
    const replies = npc.echoReplies;
    if (!replies) return;
    const waiting = out.now < reply.readyAt;
    const pool = state.chapter >= 6 ? replies.late : asking ? replies.questions : replies.others;
    if (waiting) {
      out.event({ speaker: 'SYSTEM', kind: 'system', audience: role, text: replies.silent });
      return;
    }
    out.lines(pool[reply.count % pool.length], {
      speaker: 'ECHO', kind: 'reply', only: role, delay: 1200, immediate: true
    });
    reply.count += 1;
    reply.readyAt = out.now + replies.cooldownMs;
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
    const lateCase = target && state.chapter >= 6 && !state.hintTier[target.id] && model.sidesById.get(target.id);
    if (lateCase && npc.radioLateCase) {
      out.lines(npc.radioLateCase.replace('{title}', lateCase.title), { speaker: 'RADIO', immediate: true });
    }
    if (target && giveHint(state, out, target.id, target.hints)) return result('hint', '已呼叫老許，回話會出現在 COMMS。');

    const apologizing = smallTalkPaused(state, role, out.now, { apologyOnly: true });
    const paused = apologizing || smallTalkPaused(state, role, out.now) || state.chapter >= 6;
    const idle = (apologizing ? npc.radioPaused : paused && busyLines(state)) || npc.radioIdle || [];
    if (idle.length === 0) return result('idle', '老許那邊沒有新消息。');
    out.lines(idle[state.counters.radioIdle % idle.length], { speaker: 'RADIO', immediate: true });
    state.counters.radioIdle += 1;
    return result('idle', '已呼叫老許，回話會出現在 COMMS。');
  }

  function answerTemptation(state, role, action, out) {
    if (model.phaseOf(state) === 'ending') return result('stale', '結局已經決定。');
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
    out.lines(temptation.options?.[action.choice]?.reply, { speaker: 'ECHO', kind: 'reply', only: role, immediate: true });
    // B2 is ECHO's most dangerous-looking offer: accepting it lets ECHO hold
    // B's authorization behind a unilateral mirror pause. When A also accepted
    // the mirror deletion, source evidence (S3 or the paper recovery) is
    // required; otherwise the existing two-person authorization remains the
    // recovery path.
    const mirrorDependency = state.temptations?.a2?.state === 'accepted'
      && !state.mirrorRecovery?.restored;
    if (record.state === 'accepted' && temptation.id === 'b2'
      && !state.sides.s3?.solved && !state.solved['ch4.authorization']) {
      // A pending B-side authorization must not bypass a pause that B
      // accepted while still waiting for the other terminal.
      const authorization = state.joint['ch4.authorization'];
      const hadPendingAuthorization = authorization?.B != null;
      if (hadPendingAuthorization) authorization.B = null;
      state.traps[role] = {
        id: 'echo-b2-authorization-hold',
        source: temptation.id,
        recoverWith: 's3',
        requiresMirrorEvidence: mirrorDependency,
        at: out.now
      };
      out.event({
        speaker: 'SYSTEM',
        kind: 'trap',
        audience: role,
        ref: 'echo-b2-authorization-hold',
        text: hadPendingAuthorization
          ? '鏡像接收已暫停。這端尚未完成的授權已撤回，來源核對排入佇列。'
          : '鏡像接收已暫停。來源核對排入佇列。'
      });
      if (hadPendingAuthorization) {
        out.event({
          speaker: 'SYSTEM', kind: 'system', audience: 'both', ref: 'ch4.authorization',
          text: '先前待覆核的授權已撤回，兩端講好再重新送出。'
        });
      }
    }
    if (record.state === 'accepted' && temptation.id === 'a2'
      && !state.sides.s3?.solved && !state.solved['ch4.authorization']
      && state.temptations?.b2?.state === 'accepted' && state.traps?.B?.source === 'b2'
      && !state.mirrorRecovery?.restored) {
      const trap = state.traps.B;
      trap.requiresMirrorEvidence = true;
      // If B already encountered the hold, update both terminals. Otherwise
      // let the consequence surface when B first tries the authorization.
      if (trap.partnerNotified) {
        out.event({
          speaker: 'SYSTEM', kind: 'trap', audience: 'both', ref: trap.id,
          text: '來源核對規則已更新。請查完支線 S3（按下方的「證據」打開），或由 A 端提出紙本核對。'
        });
      }
    }
    return result(record.state);
  }

  const MIRROR_CODE = 'F41-7C2';

  function restoreMirror(state, role, action, out) {
    requireStarted(state);
    if (model.phaseOf(state) === 'ending') return result('stale', '結局已經決定。');
    const recovery = state.mirrorRecovery || (state.mirrorRecovery = {
      nextRequestId: 1, pending: null, restored: false
    });
    const mode = action.mode || (role === 'A' ? 'request' : 'confirm');
    const normalizedCode = String(action.code ?? '').trim();

    if (recovery.restored) return result('restored', '本機鏡像已恢復。');

    if (role === 'A' && mode === 'cancel') {
      if (!recovery.pending || action.requestId !== recovery.pending.requestId) {
        return result('stale', '這筆鏡像復原請求已經失效。');
      }
      recovery.pending = null;
      out.event({
        speaker: 'SYSTEM', kind: 'mirror-recovery-cancelled', audience: 'both',
        ref: action.requestId, text: '紙本鏡像核對已取消，鏡像沒有恢復。'
      });
      return result('cancelled', '已取消鏡像復原請求。');
    }

    if (role === 'A' && mode === 'request') {
      // A's private decision is never exposed through B's pre-request errors.
      if (state.chapter < 4 || state.temptations?.a2?.state !== 'accepted') {
        return result('unavailable', '目前沒有鏡像可以復原。');
      }
      if (recovery.pending) return result('waiting', '核對請求已經送出了，等待另一端確認。');
      if (!matchesAnswer(normalizedCode, [MIRROR_CODE])) {
        return result('invalid', '核對碼不符。請兩端再對一次 A 聯和 B 聯。');
      }
      const requestId = `mirror-${recovery.nextRequestId++}`;
      recovery.pending = { requestId, initiator: 'A', at: out.now };
      out.event({
        speaker: 'SYSTEM', kind: 'mirror-recovery-request', audience: 'both', ref: requestId,
        text: 'A 端提出 B1 紙本鏡像核對。B 端請輸入 mirror，照說明確認。'
      });
      return result('waiting', '已送出核對請求，等待另一端確認。');
    }

    if (role === 'B' && mode === 'confirm') {
      const pending = recovery.pending;
      if (!pending || action.requestId !== pending.requestId) {
        return result('stale', '目前沒有等你確認的鏡像復原請求。');
      }
      if (!matchesAnswer(normalizedCode, [MIRROR_CODE])) {
        return result('invalid', '核對碼不符。請兩端再對一次 A 聯和 B 聯。');
      }
      recovery.pending = null;
      recovery.restored = true;
      const trap = state.traps?.B;
      if (trap?.source === 'b2' && trap.requiresMirrorEvidence && !state.solved['ch4.authorization']) {
        releaseHold(state, out, 'B', '紙本來源核對完成。這端的授權暫停已解除，可以重新送出選擇。');
      }
      out.event({
        speaker: 'SYSTEM', kind: 'mirror-recovered', audience: 'both', ref: pending.requestId,
        text: 'B1 紙本核對一致。A 端 02:17:41 的原始鏡像可以讀了。'
      });
      out.lines(npc.mirrorRecovered, { speaker: 'ECHO' });
      return result('restored', '核對完成，原始鏡像已恢復。');
    }

    if (role === 'B' && mode === 'decline') {
      const pending = recovery.pending;
      if (!pending || action.requestId !== pending.requestId) {
        return result('stale', '目前沒有等你確認的鏡像復原請求。');
      }
      recovery.pending = null;
      out.event({
        speaker: 'SYSTEM', kind: 'mirror-recovery-declined', audience: 'both',
        ref: pending.requestId, text: 'B 端拒絕了這次紙本核對，鏡像還是讀不到。A 端可以再提一次。'
      });
      return result('declined', '已拒絕這筆鏡像復原請求。');
    }

    throw new GameError('BAD_MIRROR_ACTION', '鏡像復原只能 request、confirm、decline 或 cancel。');
  }

  function chooseFinal(state, role, action, out) {
    requireStarted(state);
    const phase = model.phaseOf(state);
    if (phase === 'ending') return result('stale', '結局已經決定。');
    if (phase !== 'final') throw new GameError('NOT_FINAL', '出口協定還沒開啟。', 409);

    const pending = state.finalRoute?.pending;
    if (pending) {
      if (pending.initiator !== role) {
        return result('route_pending', '另一端的出口請求在等你回覆：輸入 route allow 或 route block。');
      }
      return result('route_pending', '你的出口請求還沒有回覆。要改選，先輸入 route withdraw 撤回。');
    }

    const choice = normalizeAnswer(action.choice);
    const option = model.finalOptions(state, role).find((candidate) => candidate.id === choice);
    if (!option) throw new GameError('BAD_CHOICE', '沒有這個出口選項。');
    if (!option.available) return result('unavailable', option.reason);

    if (choice === 'SOLO' || choice === 'BACKUP') {
      state.final[role] = choice;
      const requestId = `route-${state.finalRoute.nextRequestId++}`;
      state.finalRoute.pending = { requestId, initiator: role, kind: option.kind, at: out.now };
      out.event({
        speaker: 'SYSTEM',
        kind: 'route-request',
        audience: 'both',
        ref: requestId,
        text: role === 'A'
          ? 'A 端請 ECHO 開單人撤離路徑。B 端要回覆：允許或攔截。'
          : 'B 端請 ECHO 開備援出口。A 端要回覆：允許或攔截。'
      });
      return result('waiting', '出口請求已送出，等待另一端允許或攔截。');
    }

    const partner = otherRole(role);
    const firstTime = state.final[role] == null;
    state.final[role] = choice;
    if (state.final[partner] == null) {
      if (firstTime) {
        out.lines(npc.finalWaiting, { speaker: 'SYSTEM', only: role, immediate: true });
        out.event({ speaker: 'SYSTEM', kind: 'system', audience: partner, text: '另一端選好了。' });
      }
      return result('waiting', '已送出，等待另一端。');
    }

    const id = model.pickEnding(state.final.A, state.final.B, model.evidenceCount(state));
    out.milestone();
    expirePendingTemptations(state, out.now);
    state.ending = { id, at: out.now };
    out.event({ speaker: 'SYSTEM', kind: 'ending', text: content.endings[id].title, ref: id });
    return result('ending', content.endings[id].title);
  }

  function chooseFinalRoute(state, role, action, out) {
    requireStarted(state);
    if (model.phaseOf(state) === 'ending') return result('stale', '結局已經決定。');
    if (model.phaseOf(state) !== 'final') throw new GameError('NOT_FINAL', '出口協定還沒開啟。', 409);

    const pending = state.finalRoute?.pending;
    if (!pending) return result('stale', '目前沒有等人回覆的出口請求。');
    if (typeof action.requestId !== 'string' || action.requestId !== pending.requestId) {
      return result('stale', '這個出口請求已經失效，請看畫面上目前的請求。');
    }
    if (pending.initiator === role && action.decision !== 'withdraw') {
      return result('stale', '這是你提出的請求，要等另一端回覆。');
    }
    if (pending.initiator !== role && action.decision === 'withdraw') {
      return result('stale', '只有提出請求的人可以撤回。');
    }
    if (action.decision !== 'allow' && action.decision !== 'block' && action.decision !== 'withdraw') {
      throw new GameError('BAD_ROUTE_DECISION', '只能選擇 allow、block 或 withdraw。');
    }

    const initiator = pending.initiator;
    const history = state.finalRoute.history || (state.finalRoute.history = []);
    state.finalRoute.pending = null;
    if (action.decision === 'withdraw') {
      state.final[initiator] = null;
      history.push({ initiator, kind: pending.kind, status: 'withdrawn', at: out.now });
      out.event({
        speaker: 'SYSTEM',
        kind: 'route-withdrawn',
        audience: 'both',
        ref: pending.requestId,
        text: '出口請求已撤回。還沒選的人，請選一個出口。'
      });
      return result('route_withdrawn', '已撤回出口請求，請重新選擇。');
    }
    if (action.decision === 'allow') {
      state.final[role] = 'ALLOW';
      history.push({ initiator, kind: pending.kind, status: 'allowed', at: out.now });
      const id = 'split';
      expirePendingTemptations(state, out.now);
      out.milestone();
      state.ending = { id, at: out.now, route: { initiator, kind: pending.kind, status: 'allowed' } };
      out.event({ speaker: 'SYSTEM', kind: 'ending', text: content.endings[id].title, ref: id });
      return result('ending', content.endings[id].title);
    }

    state.finalRoute.roles[initiator].blocked = true;
    state.final[initiator] = null;
    history.push({ initiator, kind: pending.kind, status: 'blocked', at: out.now });
    out.event({
      speaker: 'SYSTEM',
      kind: 'route-blocked',
      audience: 'both',
      ref: pending.requestId,
      text: '出口請求被攔截了。還沒選的人，請選一個出口。'
    });
    return result('route_blocked', state.final[role]
      ? '已攔截出口請求。你原本選的還在，等對方選。' : '已攔截出口請求。換你選一個出口。');
  }

  const handlers = {
    submit: submitStep,
    switch: submitSwitch,
    resetSwitchboard,
    side: submitSide,
    open: openFile,
    chat,
    radio: callRadio,
    temptation: answerTemptation,
    restoreMirror,
    final: chooseFinal,
    finalRoute: chooseFinalRoute
  };

  function act(state, role, action) {
    if (!ROLES.includes(role)) throw new GameError('BAD_ROLE', '未知的終端。', 403);
    const handler = action && Object.hasOwn(handlers, action.type) ? handlers[action.type] : null;
    if (!handler) throw new GameError('BAD_ACTION', '未知的動作。');
    tick(state);
    const out = createEmitter(state, now());
    const outcome = handler(state, role, action, out);
    // Any player-issued command counts as activity, including a failed
    // attempt: ECHO is watching their decision to act, not only correct
    // answers.  `view()` and `tick()` never touch this timestamp.
    markMeaningfulAction(state, role, out.now);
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
        if (step.switchboard === true) {
          const board = startupSwitchboard(state);
          board.slot = STARTUP_SWITCHES.length;
          board.pending = { A: null, B: null };
          board.batch = { A: false, B: false };
          board.fault = null;
          board.reset = { A: false, B: false };
        }
        const value = step.kind === 'choice'
          ? (step.choices.includes(op.choice) ? op.choice : step.choices[0])
          : normalizeAnswer(step.answers[0]);
        if (step.id === 'ch5.proof' && requiresSourceAudit(state)) {
          // A debug jump represents a reviewer who has already performed the
          // source check; keep the generated room out of the auto-audit path.
          for (const [role, fileId] of [['A', 'main.a.checksum'], ['B', 'main.b.current_version']]) {
            if (!state.opened[role].includes(fileId) && model.filesById.has(fileId)) {
              openFile(state, role, { fileId }, out);
            }
          }
        }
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

  return { model, createGame, start, setPresence, tick, act, view, debug };
}

module.exports = { createEngine };
