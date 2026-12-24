// Guards against silently dropped NPC lines: list every authored line with
// the roles that should hear it, then play scripted games and collect what
// each role actually saw.

const { createTestGame, playToFinal } = require('./game');

const strip = (text) => String(text).replace(/^老許[：:]\s*/, '');

function rolesFor(line, fallback) {
  if (typeof line === 'object' && (line.audience === 'A' || line.audience === 'B')) return [line.audience];
  return fallback;
}

function collectAuthoredLines(content) {
  const out = [];
  const add = (lines, where, fallback = ['A', 'B']) => {
    const list = lines == null ? [] : (Array.isArray(lines) ? lines : [lines]);
    list.forEach((line, index) => {
      const text = typeof line === 'string' ? line : line.text;
      out.push({ where: `${where}[${index}]`, text: strip(text), roles: rolesFor(line, fallback) });
    });
  };

  add(content.npc.join, 'npc.join');
  for (const [mark, lines] of Object.entries(content.npc.power)) add(lines, `npc.power.${mark}`);
  add(content.npc.finalOpen, 'npc.finalOpen');
  add(content.npc.jointMismatch, 'npc.jointMismatch');
  for (const reaction of content.npc.chatReactions || []) {
    add(reaction.lines, `npc.chatReactions.${reaction.id}`, reaction.audience === 'sender' ? [reaction.role || 'A'] : ['A', 'B']);
  }
  for (const chapter of content.chapters) {
    add(chapter.onStart, `${chapter.id}.onStart`);
    add(chapter.onComplete, `${chapter.id}.onComplete`);
    for (const step of chapter.steps) {
      add(step.onSolve, `${step.id}.onSolve`);
      add(step.nudges, `${step.id}.nudges`);
      for (const [choice, lines] of Object.entries(step.onSolveByChoice || {})) add(lines, `${step.id}.onSolveByChoice.${choice}`);
    }
  }
  for (const side of content.sides) add(side.onSolve, `${side.id}.onSolve`);
  for (const temptation of content.temptations) {
    // Whispers are forced private, whatever the line says.
    const only = [temptation.role];
    const force = (lines) => (lines || []).map((line) => (typeof line === 'string' ? line : { ...line, audience: temptation.role }));
    add(force(temptation.message), `${temptation.id}.message`, only);
    add(force(temptation.options.accept.reply), `${temptation.id}.accept`, only);
    add(force(temptation.options.refuse.reply), `${temptation.id}.refuse`, only);
  }
  for (const file of content.files) {
    const opener = file.audience === 'A' || file.audience === 'B' ? [file.audience] : ['A', 'B'];
    (file.onOpen || []).forEach((line, index) => {
      const text = typeof line === 'string' ? line : line.text;
      const explicit = typeof line === 'object' && line.audience === 'both' ? ['A', 'B'] : rolesFor(line, opener);
      out.push({ where: `${file.id}.onOpen[${index}]`, text: strip(text), roles: explicit });
    });
  }
  return out;
}

// Some of 老許's reactions only answer messages meant for him.
function chatFor(reaction) {
  return `${reaction.toLaoxu ? '老許，' : ''}${reaction.toEcho ? 'ECHO，' : ''}${reaction.keywords[0]}${reaction.asking ? '嗎' : ''}`;
}

function collectSeen(game, seen) {
  game.advance(5 * 60000);
  for (const role of ['A', 'B']) {
    for (const event of game.view(role).events) seen[role].add(strip(event.text));
  }
}

// Run 1: slow (nudges + power marks), every temptation accepted, a choice
// mismatch, every chat reaction. Run 2: fast, every temptation refused, the
// other choice.
function runDeliveryScripts(content) {
  const seen = { A: new Set(), B: new Set() };
  const choiceStep = content.chapters.flatMap((chapter) => chapter.steps).find((step) => step.kind === 'choice');
  const choices = choiceStep ? choiceStep.choices : ['VERIFY'];

  const slow = createTestGame(content);
  for (const reaction of content.npc.chatReactions || []) {
    slow.act(reaction.role || 'A', { type: 'chat', text: chatFor(reaction) });
  }
  slow.advance(301000);
  let mismatched = false;
  playToFinal(slow, {
    evidence: 99,
    authorization: choices[0],
    stepDelayMs: 301000,
    temptations: Object.fromEntries(content.temptations.map((entry) => [entry.id, 'accept'])),
    onStep(step, game) {
      if (step.kind === 'choice' && step.mode === 'joint' && !mismatched && step.choices.length > 1) {
        mismatched = true;
        game.act('A', { type: 'submit', stepId: step.id, value: step.choices[0] });
        game.act('B', { type: 'submit', stepId: step.id, value: step.choices[1] });
      }
    }
  });
  // Conditional chat reactions may only become eligible after a side case is
  // solved (for example, ECHO changes its wording after LUCID is found).
  // Replay each keyword once after the slow run so delivery coverage includes
  // both sides of those authored branches.
  for (const reaction of content.npc.chatReactions || []) {
    slow.act(reaction.role || 'A', { type: 'chat', text: chatFor(reaction) });
  }
  const powerMs = (content.config.powerMinutes || 60) * 60000;
  slow.advance(Math.max(0, slow.state.startedAt + powerMs - slow.clock.now()) + 60000);
  collectSeen(slow, seen);

  // Side cases left for the exit: some lines are only said that late.
  const late = createTestGame(content);
  playToFinal(late, {
    evidence: 0,
    onStep(step, game) {
      if (!/^ch[56]\./.test(step.id)) return;
      for (const reaction of content.npc.chatReactions || []) {
        game.act(reaction.role || 'A', { type: 'chat', text: chatFor(reaction) });
      }
    }
  });
  for (const side of content.sides) late.act('A', { type: 'side', sideId: side.id, value: side.answers[0] });
  collectSeen(late, seen);

  const fast = createTestGame(content);
  playToFinal(fast, {
    evidence: 99,
    authorization: choices[choices.length - 1],
    temptations: Object.fromEntries(content.temptations.map((entry) => [entry.id, 'refuse']))
  });
  collectSeen(fast, seen);
  return seen;
}

module.exports = { collectAuthoredLines, runDeliveryScripts };
