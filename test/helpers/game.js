// Drives the engine directly with a fake clock. Shared by the fixture tests
// and the real-content test, so the "player" here only reads what a real
// player could learn: the answers come from the content (as if the puzzle was
// solved), and everything else from the view.

const { createEngine } = require('../../game/engine');
const { createClock } = require('./testServer');

function createTestGame(content, { clock = createClock(), autoStart = true } = {}) {
  const engine = createEngine(content, { now: clock.now });
  const state = engine.createGame('123456');
  state.players.A = { token: 'token-a' };
  const game = {
    content,
    engine,
    state,
    clock,
    onView: null, // (role, view) => void, called for every view we look at
    start() {
      state.players.B = { token: 'token-b' };
      engine.start(state);
    },
    act(role, action) {
      const result = engine.act(state, role, action);
      game.view(role);
      return result;
    },
    view(role) {
      engine.tick(state);
      const view = engine.view(state, role);
      if (game.onView) game.onView(role, view);
      return view;
    },
    // Moves time in steps of at most 5 s, ticking like the live server does.
    advance(ms) {
      let left = ms;
      while (left > 0) {
        const stepMs = Math.min(left, 5000);
        clock.advance(stepMs);
        engine.tick(state);
        left -= stepMs;
      }
    }
  };
  if (autoStart) game.start();
  return game;
}

// Opens every readable file for both players (what curious players do).
function openEverything(game) {
  for (const role of ['A', 'B']) {
    for (const file of game.view(role).files) {
      if (!file.locked && !file.opened) game.act(role, { type: 'open', fileId: file.id });
    }
  }
}

// Solves whatever sides are available, up to `limit` total evidence.
function solveSides(game, limit) {
  for (const side of game.content.sides) {
    if (game.view('A').evidence.count >= limit) return;
    const available = game.view('A').sides.find((entry) => entry.id === side.id && !entry.solved);
    if (available) game.act('A', { type: 'side', sideId: side.id, value: side.answers[0] });
  }
}

// Plays the mainline with player actions only until the final choice opens.
// options: { evidence: n, authorization: 'VERIFY', temptations: { a1: 'accept' }, stepDelayMs, onStep }
function playToFinal(game, options = {}) {
  const { evidence = 0, authorization = 'VERIFY', temptations = {}, stepDelayMs = 2000, onStep } = options;
  let guard = 0;
  while (game.view('A').phase === 'playing') {
    guard += 1;
    if (guard > 200) throw new Error('playToFinal did not finish');
    openEverything(game);
    answerTemptations(game, temptations);
    solveSides(game, evidence);

    const step = game.view('A').step;
    if (onStep) onStep(step, game);
    const value = step.kind === 'choice' ? authorization : findStep(game.content, step.id).answers[0];
    game.act('A', { type: 'submit', stepId: step.id, value });
    if (step.mode === 'joint') game.act('B', { type: 'submit', stepId: step.id, value });
    game.advance(stepDelayMs);
  }
  openEverything(game);
  answerTemptations(game, temptations);
  solveSides(game, evidence);
}

function answerTemptations(game, choices) {
  for (const role of ['A', 'B']) {
    // A player answers after reading the whisper, so wait until its options show.
    const waiting = game.content.temptations.some((entry) => entry.role === role
      && choices[entry.id] && game.state.temptations[entry.id]?.state === 'pending');
    for (let waited = 0; waiting && !game.view(role).temptation && waited < 60000; waited += 1000) game.advance(1000);
    const pending = game.view(role).temptation;
    if (pending && choices[pending.id]) {
      game.act(role, { type: 'temptation', id: pending.id, choice: choices[pending.id] });
    }
  }
}

function findStep(content, stepId) {
  for (const chapter of content.chapters) {
    const step = chapter.steps.find((candidate) => candidate.id === stepId);
    if (step) return step;
  }
  throw new Error(`unknown step ${stepId}`);
}

// Final choices → the whole run, ending with both views.
const ENDING_PLANS = {
  comply: { evidence: 0, A: 'COMPLY', B: 'COMPLY' },
  // The split replay accepts every ECHO offer. With the A2+B2 combination,
  // that route now requires the S3 source check before authorization can
  // continue, so the scripted driver must collect it as well.
  split: { evidence: 3, A: 'COMPLY', B: 'RESIST' },
  truth: { evidence: 99, A: 'TRUTH', B: 'TRUTH' },
  resist: { evidence: 2, A: 'RESIST', B: 'RESIST' },
  containment: { evidence: 0, A: 'RESIST', B: 'RESIST' }
};

function playEnding(game, endingId, options = {}) {
  const plan = ENDING_PLANS[endingId];
  playToFinal(game, { ...options, evidence: plan.evidence });
  game.act('A', { type: 'final', choice: plan.A });
  game.act('B', { type: 'final', choice: plan.B });
  game.advance(60000);
  return { A: game.view('A'), B: game.view('B') };
}

module.exports = { createTestGame, playToFinal, playEnding, openEverything, solveSides, findStep, ENDING_PLANS };
