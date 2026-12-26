/** Focused regression checks for fair turns, hidden answers and factual decks. */
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const modules = new Map();
const storage = { getItem: async () => null, setItem: async () => {}, multiRemove: async () => {} };
function load(file) {
  if (modules.has(file)) return modules.get(file).exports;
  const module = { exports: {} };
  modules.set(file, module);
  const localRequire = (id) => {
    if (id === '@react-native-async-storage/async-storage') return storage;
    if (!id.startsWith('.')) return require(id);
    const base = resolve(dirname(file), id);
    const target = [base, `${base}.ts`, `${base}.tsx`, `${base}.json`].find((p) => existsSync(p) && statSync(p).isFile());
    assert.ok(target, `Resolve ${id}`);
    return target.endsWith('.json') ? JSON.parse(readFileSync(target, 'utf8')) : load(target);
  };
  const compiled = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  vm.runInThisContext(`(function(require,module,exports){${compiled}\n})`, { filename: file })(localRequire, module, module.exports);
  return module.exports;
}
const domain = (name) => load(resolve(root, `src/domain/${name}/machine.ts`));
const players = (count) => Array.from({ length: count }, (_, i) => ({ id: `p${i}`, displayName: `Player ${i + 1}` }));
const base = { players: players(2), categoryIds: ['animals'], contentLevels: ['family'], spicyAcknowledged: false };

// Result explanations must match distinct endings, especially draws and give-up.
const reasons = load(resolve(root, 'src/domain/shared/resultReasons.ts'));
const resultBase = { setup: { players: players(4) }, accusedPlayerId: null };
assert.match(reasons.impostorResultReason({ ...resultBase, winner: 'crew' }), /caught every Impostor/);
assert.match(reasons.impostorResultReason({ ...resultBase, winner: 'impostor' }), /could not agree/);
assert.match(reasons.impostorResultReason({ ...resultBase, winner: 'impostor', accusedPlayerId: 'p1', accusedIsImpostor: false }), /Player 2 was innocent/);
assert.match(reasons.impostorResultReason({ ...resultBase, winner: 'impostor', accusedPlayerId: 'p1', accusedIsImpostor: true }), /correctly guessed/);
assert.match(reasons.liarResultReason({ ...resultBase, winner: 'group' }), /different question/);
assert.match(reasons.liarResultReason({ ...resultBase, winner: 'liar' }), /could not agree/);
assert.match(reasons.liarResultReason({ ...resultBase, winner: 'liar', accusedPlayerId: 'p1' }), /Player 2 had the common question/);
const unsolved = reasons.insiderResult({ ...resultBase, winner: 'nobody' });
assert.equal(unsolved.title, 'Word not found');
assert.doesNotMatch(unsolved.detail, /time ran out|timer expired/i, 'Give-up and timeout share one machine outcome');
assert.match(reasons.insiderResult({ ...resultBase, winner: 'commons' }).detail, /Master and the Commons win/);
assert.match(reasons.insiderResult({ ...resultBase, winner: 'insider', accusedPlayerId: 'p1' }).detail, /Player 2 was innocent/);
assert.match(reasons.winkResultReason({ winner: 'citizens' }), /Every Killer/);
assert.match(reasons.winkResultReason({ winner: 'killers', setup: { detective: true }, detectiveGuessesLeft: 0 }), /every guess/);
assert.match(reasons.winkResultReason({ winner: 'killers', setup: { detective: true }, detectiveGuessesLeft: 2 }), /No Citizens remained/);
assert.match(reasons.winkResultReason({ winner: 'killers', setup: { detective: false } }), /one Citizen left/);
const draw = { winner: 'tie', scores: { a: 9, b: 4 }, turnsCompleted: { a: 2, b: 1 } };
assert.match(reasons.tabooResultReason(draw), /before both teams could finish equal turns/);
assert.match(reasons.tabooResultReason({ ...draw, scores: { a: 9, b: 9 }, turnsCompleted: { a: 2, b: 2 } }), /Both teams finished on 9/);
console.log('PASS Results: accurate caught, escaped, give-up, detective and draw explanations');

const mn = domain('manNegn');
let man = mn.createManNegnSession(base);
assert.ok(!('error' in man));
for (let i = 0; i < 2; i += 1) { man = mn.revealOthers(man); man = mn.hideAndContinue(man); }
const first = man.activePlayerId;
const identity = man.assignments[first].id;
man = mn.answerYes(man);
assert.equal(man.turnQuestions, 1);
man = mn.startReview(man);
assert.equal(man.phase, 'review_pick');
man = mn.chooseReviewer(man, first);
man = mn.revealReview(man);
assert.equal(man.reviewerId, first);
assert.equal(man.turnQuestions, 1);
man = mn.finishReview(man);
assert.equal(man.turnQuestions, 1);
assert.equal(man.activePlayerId, first);
assert.equal(man.reviewerId, null);
man = mn.startGuess(man); man = mn.resolveGuess(man, false);
assert.equal(man.phase, 'guess_result');
assert.equal(man.statuses[first], 'playing');
assert.equal(man.lives[first], 1);
assert.deepEqual(mn.resolveGuess(man, true), man, 'Verdicts cannot be applied twice');
man = mn.continueAfterGuess(man); man = mn.answerNo(man);
assert.equal(man.activePlayerId, first);
assert.equal(man.assignments[first].id, identity);
man = mn.startGuess(man); man = mn.resolveGuess(man, false);
assert.equal(man.statuses[first], 'out');
man = mn.continueAfterGuess(man);
assert.notEqual(man.activePlayerId, first);
man = mn.startGuess(man); man = mn.resolveGuess(man, true); man = mn.continueAfterGuess(man);
assert.equal(man.phase, 'result');
assert.equal(man.finishOrder.length, 1);
console.log('PASS Man Negn: chances, review, terminal reveal stages and elimination');

let reviewGame = mn.createManNegnSession({ ...base, categoryIds: ['animals'], contentLevels: ['family'] });
assert.ok(!('error' in reviewGame));
for (let i = 0; i < 2; i += 1) { reviewGame = mn.revealOthers(reviewGame); reviewGame = mn.hideAndContinue(reviewGame); }
const solver = reviewGame.activePlayerId;
const other = reviewGame.setup.players.find((player) => player.id !== solver).id;
reviewGame = mn.startGuess(reviewGame);
reviewGame = mn.resolveGuess(reviewGame, true);
reviewGame = mn.continueAfterGuess(reviewGame);
assert.equal(reviewGame.activePlayerId, other);
assert.equal(reviewGame.statuses[solver], 'solved');
const snapshot = {
  activePlayerId: reviewGame.activePlayerId,
  lives: { ...reviewGame.lives },
  statuses: { ...reviewGame.statuses },
  turnQuestions: reviewGame.turnQuestions,
};
reviewGame = mn.startReview(reviewGame);
reviewGame = mn.chooseReviewer(reviewGame, solver);
reviewGame = mn.revealReview(reviewGame);
assert.equal(reviewGame.reviewerId, solver);
assert.equal(reviewGame.activePlayerId, snapshot.activePlayerId);
assert.deepEqual(reviewGame.lives, snapshot.lives);
assert.deepEqual(reviewGame.statuses, snapshot.statuses);
assert.equal(reviewGame.turnQuestions, snapshot.turnQuestions);
const shownToSolved = reviewGame.setup.players.filter((player) => player.id !== reviewGame.reviewerId).map((player) => player.id);
assert.deepEqual(shownToSolved, [other]);
assert.ok(!shownToSolved.includes(solver));
reviewGame = mn.finishReview(reviewGame);
reviewGame = mn.startReview(reviewGame);
reviewGame = mn.chooseReviewer(reviewGame, other);
reviewGame = mn.revealReview(reviewGame);
const shownToActive = reviewGame.setup.players.filter((player) => player.id !== reviewGame.reviewerId).map((player) => player.id);
assert.deepEqual(shownToActive, [solver]);
assert.ok(!shownToActive.includes(other), 'Active reviewer must not see their own identity');
reviewGame = mn.finishReview(reviewGame);
assert.equal(reviewGame.phase, 'play');
assert.equal(reviewGame.activePlayerId, other);
console.log('PASS Man Negn: solved and active players can review without seeing their own identity');

const quiz = domain('quiz');
const quizCategories = JSON.parse(readFileSync(resolve(root, 'content/categories/quiz.json'), 'utf8')).filter((c) => c.active).map((c) => c.id);
for (const count of [2, 3, 5, 12]) {
  let session = quiz.createQuizSession({ ...base, players: players(count), categoryIds: quizCategories, playMode: 'compete', questionCount: 10, roundsPerPlayer: 3, difficulty: 'mixed' });
  assert.ok(!('error' in session));
  assert.equal(session.questions.length, count * 3);
  for (let round = 0; round < 3; round += 1) assert.equal(new Set(session.questions.slice(round * count, (round + 1) * count).map((q) => q.difficulty)).size, 1);
  const turns = Object.fromEntries(players(count).map((p) => [p.id, 0]));
  session = quiz.beginQuiz(session);
  while (session.phase !== 'result') {
    turns[quiz.currentQuizPlayer(session).id] += 1;
    session = quiz.selectQuizAnswer(session, session.currentAnswers.find((a) => a.correct).id);
    session = quiz.continueAfterReveal(session);
  }
  assert.ok(Object.values(turns).every((turns) => turns === 3));
  assert.ok(Object.values(session.scores).every((score) => score === 3));
  assert.equal(quiz.rematchQuiz(session).openingPlayerIndex, 1);
}
console.log('PASS Quiz: equal opportunities, matched difficulty, scoring and rotating starter');

const ewContent = load(resolve(root, 'src/content/ewnetWeysSaks.ts'));
const ew = domain('ewnetWeysSaks');
for (const category of ewContent.getEwnetCategories()) {
  const query = { categoryIds: [category.id], contentLevels: ['family', 'friends'], contentLanguage: 'en' };
  const deck = ewContent.buildEwnetDeck(query, 10);
  assert.equal(deck.length, Math.min(10, ewContent.countEwnetQuestions(query)));
  assert.equal(new Set(deck.map((q) => q.id)).size, deck.length);
}
let ewnet = ew.createEwnetSession({ ...base, players: players(3), categoryIds: ['science_technology'], roundCount: 3 });
ewnet = ew.startBluffs(ewnet);
let knownPlayer;
for (let index = 0; index < 3; index += 1) {
  ewnet = ew.readyForPrivateStep(ewnet);
  if (!index) knownPlayer = ew.currentBlufferId(ewnet);
  ewnet = ew.submitBluff(ewnet, index === 0 ? ew.currentQuestion(ewnet).answer_en : `Original bluff ${index}`);
}
assert.equal(ewnet.answers.filter((a) => a.isTruth).length, 1);
assert.deepEqual(ewnet.knownTruthIds, [knownPlayer]);
for (let index = 0; index < 3; index += 1) {
  ewnet = ew.readyForPrivateStep(ewnet);
  assert.ok(ew.voteOptions(ewnet).every((a) => a.authorId !== ew.currentVoterId(ewnet)));
  ewnet = ew.castVote(ewnet, ewnet.answers.find((a) => a.isTruth).id);
}
assert.ok(Object.values(ewnet.scores).every((score) => score === 2), 'Known truth is awarded once, never twice');
assert.equal(ewnet.phase, 'round_result');
console.log('PASS Ewnet: unique facts, merged truth, no self-votes and no double scoring');

const history = load(resolve(root, 'src/storage/contentHistory.ts'));
const manContent = load(resolve(root, 'src/content/manNegn.ts'));
const hiddenQuestion = ewnet.deck[0].id;
history.reportCard('ewnet_weys_saks', hiddenQuestion);
assert.ok(!ewContent.buildEwnetDeck({ categoryIds: ['science_technology'], contentLevels: ['family'], contentLanguage: 'en' }, 100).some((q) => q.id === hiddenQuestion));
const hiddenIdentity = man.assignments[first].id;
history.reportCard('man_negn', hiddenIdentity);
assert.ok(!manContent.getManNegnIdentities({ ...base, contentLanguage: 'en' }).some((q) => q.id === hiddenIdentity));
console.log('PASS Content: reported facts and identities stay hidden');

const impostorCats = JSON.parse(readFileSync(resolve(root, 'content/categories/impostor.json'), 'utf8')).filter((c) => c.active).map((c) => c.id);
const tabooCats = JSON.parse(readFileSync(resolve(root, 'content/categories/taboo.json'), 'utf8')).filter((c) => c.active).map((c) => c.id);
const gimbarCats = JSON.parse(readFileSync(resolve(root, 'content/categories/gimbar.json'), 'utf8')).filter((c) => c.active).map((c) => c.id);
const manCats = JSON.parse(readFileSync(resolve(root, 'content/categories/man_negn.json'), 'utf8')).filter((c) => c.active).map((c) => c.id);

function revealAllImpostor(session, machine) {
  let next = session;
  while (next.phase === 'handoff' || next.phase === 'reveal') {
    if (next.phase === 'handoff') next = machine.readyToReveal(next);
    else next = machine.hideRevealAndContinue(next);
  }
  return next;
}

const impostor = domain('impostor');
const { defaultImpostorSetup } = load(resolve(root, 'src/domain/impostor/types.ts'));

function startImpostor(count, extras = {}) {
  const setup = {
    ...defaultImpostorSetup(players(count)),
    categoryIds: impostorCats,
    ...extras,
  };
  const session = impostor.createImpostorSession(setup, [], 'en');
  assert.ok(!('error' in session), session.error);
  return session;
}

for (const [count, impostorCount] of [[3, 1], [4, 1], [4, 2], [8, 1], [8, 2], [15, 2]]) {
  const session = startImpostor(count, { impostorCount, showCategoryToImpostor: true });
  const crew = session.roles.find((role) => role.role === 'crew');
  const spies = session.roles.filter((role) => role.role === 'impostor');
  assert.equal(spies.length, impostorCount);
  const crewReveal = impostor.privateReveal(session, crew.playerId);
  assert.deepEqual(crewReveal, { role: 'crew', showWord: true, showCategory: true, showHint: false });
  for (const spy of spies) {
    assert.deepEqual(impostor.privateReveal(session, spy.playerId), {
      role: 'impostor',
      showWord: false,
      showCategory: true,
      showHint: false,
    });
  }
  const hidden = startImpostor(count, { impostorCount, showCategoryToImpostor: false });
  const hiddenSpy = hidden.roles.find((role) => role.role === 'impostor');
  assert.deepEqual(impostor.privateReveal(hidden, hiddenSpy.playerId), {
    role: 'impostor',
    showWord: false,
    showCategory: false,
    showHint: false,
  });
  assert.equal(impostor.privateReveal(hidden, hidden.roles.find((role) => role.role === 'crew').playerId).showCategory, true);
}
const tooSmall = startImpostor(3, { impostorCount: 2 });
assert.equal(tooSmall.setup.impostorCount, 1);
assert.equal(tooSmall.roles.filter((role) => role.role === 'impostor').length, 1);
console.log('PASS Impostor: crew sees category and word; Impostor category setting hides word and hint');

let oneSpy = revealAllImpostor(startImpostor(5, { votingMode: 'group' }), impostor);
assert.equal(oneSpy.phase, 'clues');
oneSpy = impostor.nextClueOrDiscuss(oneSpy);
oneSpy = impostor.startVoting(oneSpy);
const innocent = oneSpy.setup.players.find((player) => !impostor.isImpostor(oneSpy, player.id));
oneSpy = impostor.accusePlayer(oneSpy, innocent.id);
assert.equal(oneSpy.winner, 'impostor');
oneSpy = impostor.continueAfterAccusation(oneSpy);
assert.equal(oneSpy.phase, 'result');

let caught = revealAllImpostor(startImpostor(5, { votingMode: 'group' }), impostor);
caught = impostor.nextClueOrDiscuss(caught);
caught = impostor.startVoting(caught);
const spyId = caught.roles.find((role) => role.role === 'impostor').playerId;
caught = impostor.accusePlayer(caught, spyId);
caught = impostor.continueAfterAccusation(caught);
assert.equal(caught.phase, 'final_guess');
const stolen = impostor.resolveFinalGuess(caught, true);
assert.equal(stolen.winner, 'impostor');
const crewWin = impostor.resolveFinalGuess(caught, false);
assert.equal(crewWin.winner, 'crew');
const rematch = impostor.rematchSession(crewWin);
assert.ok(!('error' in rematch));
assert.equal(rematch.sessionId, crewWin.sessionId);
assert.equal(rematch.phase, 'handoff');
assert.notEqual(rematch.word.id, crewWin.word.id);
assert.equal(rematch.setup.players.length, 5);
console.log('PASS Impostor: one-Impostor accusation, final guess and rematch');

for (let i = 0; i < 40; i += 1) {
  const firstGame = startImpostor(5, { randomStartPlayer: true });
  const nextGame = impostor.rematchSession({ ...firstGame, phase: 'result', winner: 'crew' });
  assert.ok(!('error' in nextGame));
  assert.notEqual(nextGame.clueOrder[0], firstGame.openingStarterId);
  assert.equal(nextGame.openingStarterId, nextGame.clueOrder[0]);
}
const fixedStart = startImpostor(4, { randomStartPlayer: false });
assert.equal(fixedStart.clueOrder[0], fixedStart.setup.players[0].id);
const fixedRematch = impostor.rematchSession({ ...fixedStart, phase: 'result', winner: 'crew' });
assert.equal(fixedRematch.clueOrder[0], fixedRematch.setup.players[0].id);
console.log('PASS Impostor: random rematch avoids the previous starter; fixed start stays Player 1');

let two = revealAllImpostor(startImpostor(4, { impostorCount: 2, votingMode: 'group' }), impostor);
assert.equal(two.setup.impostorCount, 2);
two = impostor.nextClueOrDiscuss(two);
two = impostor.startVoting(two);
const firstSpy = two.roles.find((role) => role.role === 'impostor').playerId;
two = impostor.accusePlayer(two, firstSpy);
two = impostor.continueAfterAccusation(two);
two = impostor.resolveFinalGuess(two, false);
assert.equal(two.phase, 'clues');
assert.deepEqual(two.eliminatedImpostorIds, [firstSpy]);
assert.ok(!two.clueOrder.includes(firstSpy));
assert.equal(two.clueOrder.length, 3);
assert.ok(two.clueOrder.includes(two.clueOrder[0]));
assert.equal(new Set(two.clueOrder).size, 3);
two = impostor.nextClueOrDiscuss(two);
two = impostor.startVoting(two);
assert.equal(impostor.accusePlayer(two, firstSpy).accusedPlayerId, null);
const secondSpy = two.roles.find((role) => role.role === 'impostor' && role.playerId !== firstSpy).playerId;
two = impostor.accusePlayer(two, secondSpy);
two = impostor.continueAfterAccusation(two);
two = impostor.resolveFinalGuess(two, false);
assert.equal(two.winner, 'crew');
assert.equal(two.eliminatedImpostorIds.length, 2);
console.log('PASS Impostor: two-Impostor second cycle excludes the caught player');

let voteRound = revealAllImpostor(startImpostor(4, { votingMode: 'private' }), impostor);
voteRound = impostor.nextClueOrDiscuss(voteRound);
voteRound = impostor.startVoting(voteRound);
const [targetA, targetB, extra] = voteRound.setup.players.map((player) => player.id);
const votesFor = { [targetA]: targetB, [targetB]: targetA, [extra]: targetA, [voteRound.setup.players[3].id]: targetB };
for (let i = 0; i < 4; i += 1) {
  voteRound = impostor.readyToReveal(voteRound);
  const voterId = voteRound.voteOrder[voteRound.voteIndex];
  voteRound = impostor.castVote(voteRound, votesFor[voterId]);
}
assert.equal(voteRound.runoffRound, 1);
assert.equal(voteRound.phase, 'voting_handoff');
assert.deepEqual([...voteRound.eligibleSuspectIds].sort(), [targetA, targetB].sort());
console.log('PASS Impostor: private vote tie opens a runoff');

const wink = domain('winkKiller');
function startWink(count, extras = {}) {
  const session = wink.createWinkKillerSession({
    players: players(count),
    killerCount: extras.killerCount ?? 1,
    detective: extras.detective ?? false,
  });
  assert.ok(!('error' in session), session.error);
  let next = session;
  while (next.phase === 'handoff' || next.phase === 'reveal') {
    next = next.phase === 'handoff' ? wink.readyToReveal(next) : wink.hideRevealAndContinue(next);
  }
  if (next.phase === 'detective_announce') next = wink.startPlay(next);
  assert.equal(next.phase, 'play');
  return next;
}

function idsByRole(session, role) {
  return session.setup.players.map((player) => player.id).filter((id) => wink.roleOf(session, id) === role);
}

let oneKiller = startWink(4);
const killer = idsByRole(oneKiller, 'killer')[0];
const citizens = idsByRole(oneKiller, 'citizen');
assert.ok(wink.winkablePlayers(oneKiller).some((player) => player.id === killer), 'Killers stay winkable');
oneKiller = wink.markWinked(wink.openMarkOut(oneKiller), killer);
assert.equal(oneKiller.phase, 'play');
assert.equal(oneKiller.winner, null);
assert.equal(oneKiller.outReasons[killer], 'winked');
oneKiller = wink.openAccusation(oneKiller);
oneKiller = wink.chooseAccuser(oneKiller, citizens[0]);
assert.ok(wink.accuseTargets(oneKiller).some((player) => player.id === killer), 'Winked Killer stays accusable');
oneKiller = wink.accuse(oneKiller, killer);
assert.equal(oneKiller.lastAccusation.correct, true);
assert.equal(oneKiller.winner, 'citizens');
assert.equal(oneKiller.outReasons[killer], 'caught');

let restoreGame = startWink(5);
const restoreKiller = idsByRole(restoreGame, 'killer')[0];
restoreGame = wink.markWinked(wink.openMarkOut(restoreGame), restoreKiller);
restoreGame = wink.restoreWinked(restoreGame, restoreKiller);
assert.ok(!restoreGame.outIds.includes(restoreKiller));
assert.equal(restoreGame.phase, 'play');

let wrong = startWink(5);
const wrongKiller = idsByRole(wrong, 'killer')[0];
const wrongCitizens = idsByRole(wrong, 'citizen');
wrong = wink.openAccusation(wrong);
wrong = wink.chooseAccuser(wrong, wrongCitizens[0]);
wrong = wink.accuse(wrong, wrongCitizens[1]);
assert.equal(wrong.lastAccusation.correct, false);
assert.equal(wrong.outReasons[wrongCitizens[0]], 'wrong_accusation');
assert.equal(wrong.winner, null);
wrong = wink.startPlay(wrong);
assert.equal(wrong.phase, 'play');
assert.notEqual(wrongKiller, wrongCitizens[0]);
console.log('PASS Wink Killer: one Killer wink-out, restore, accusation and wrong guess');

let twoKillers = startWink(8, { killerCount: 2 });
assert.equal(idsByRole(twoKillers, 'killer').length, 2);
const [k1, k2] = idsByRole(twoKillers, 'killer');
const twoCitizens = idsByRole(twoKillers, 'citizen');
twoKillers = wink.markWinked(wink.openMarkOut(twoKillers), k1);
assert.equal(twoKillers.winner, null);
twoKillers = wink.openAccusation(twoKillers);
twoKillers = wink.chooseAccuser(twoKillers, twoCitizens[0]);
twoKillers = wink.accuse(twoKillers, k1);
assert.equal(twoKillers.winner, null);
twoKillers = wink.startPlay(twoKillers);
twoKillers = wink.openAccusation(twoKillers);
twoKillers = wink.chooseAccuser(twoKillers, twoCitizens[1]);
twoKillers = wink.accuse(twoKillers, k2);
assert.equal(twoKillers.winner, 'citizens');
console.log('PASS Wink Killer: two Killers remain catchable after a mistaken wink-out');

let detectiveGame = startWink(6, { detective: true });
assert.equal(idsByRole(detectiveGame, 'detective').length, 1);
const detective = idsByRole(detectiveGame, 'detective')[0];
const dKiller = idsByRole(detectiveGame, 'killer')[0];
const dCitizen = idsByRole(detectiveGame, 'citizen')[0];
assert.ok(!wink.winkablePlayers(detectiveGame).some((player) => player.id === detective));
detectiveGame = wink.markWinked(wink.openMarkOut(detectiveGame), dKiller);
detectiveGame = wink.openAccusation(detectiveGame);
assert.equal(detectiveGame.accuserId, detective);
assert.ok(wink.accuseTargets(detectiveGame).some((player) => player.id === dKiller));
detectiveGame = wink.accuse(detectiveGame, dCitizen);
assert.equal(detectiveGame.detectiveGuessesLeft, 2);
detectiveGame = wink.startPlay(detectiveGame);
detectiveGame = wink.openAccusation(detectiveGame);
detectiveGame = wink.accuse(detectiveGame, dKiller);
assert.equal(detectiveGame.winner, 'citizens');
console.log('PASS Wink Killer: Detective cannot be winked; mistaken Killer wink-out stays catchable');

const taboo = domain('taboo');
const { defaultTabooSetup } = load(resolve(root, 'src/domain/taboo/types.ts'));
let tabooSession = taboo.createTabooSession({
  ...defaultTabooSetup(players(4)),
  categoryIds: tabooCats,
});
assert.ok(!('error' in tabooSession), tabooSession.error);
assert.equal(taboo.beginPlaying({ ...tabooSession, phase: 'paused' }).phase, 'paused');
tabooSession = taboo.beginPlaying(tabooSession);
assert.equal(tabooSession.phase, 'playing');
const firstCard = tabooSession.currentCard.id;
tabooSession = taboo.markCorrect(tabooSession);
assert.equal(tabooSession.turnCorrect, 1);
assert.equal(tabooSession.turnScore, 1);
const midCard = tabooSession.currentCard.id;
const midExcluded = [...tabooSession.excludedCardIds];
tabooSession = taboo.pauseTurn(tabooSession);
assert.equal(tabooSession.phase, 'paused');
assert.equal(taboo.beginPlaying(tabooSession).currentCard.id, midCard);
assert.equal(taboo.beginPlaying(tabooSession).turnCorrect, 1);
tabooSession = taboo.resumeTurn(tabooSession);
assert.equal(tabooSession.phase, 'playing');
assert.equal(tabooSession.currentCard.id, midCard);
assert.equal(tabooSession.turnCorrect, 1);
assert.deepEqual(tabooSession.excludedCardIds, midExcluded);
assert.notEqual(firstCard, midCard);
tabooSession = taboo.expireTurn(tabooSession);
assert.equal(tabooSession.phase, 'turn_summary');
assert.equal(tabooSession.turnScore, 1);
console.log('PASS Taboo: beginPlaying starts only from round_ready; pause/resume keeps card and score');

const gimbar = domain('gimbar');
let gimSession = gimbar.createGimbarSession({
  players: players(2),
  categoryIds: gimbarCats,
  contentLevels: ['family'],
  spicyAcknowledged: false,
  turnSeconds: 60,
  roundsPerPlayer: 1,
  control: 'tap',
});
assert.ok(!('error' in gimSession), gimSession.error);
gimSession = gimbar.beginTurn(gimSession);
gimSession = gimbar.markCard(gimSession, 'correct');
gimSession = gimbar.markCard(gimSession, 'pass');
gimSession = gimbar.expireTurn(gimSession);
assert.equal(gimbar.turnCorrectCount(gimSession), 1);
gimSession = gimbar.togglePlay(gimSession, 0);
assert.equal(gimbar.turnCorrectCount(gimSession), 0);
gimSession = gimbar.togglePlay(gimSession, 1);
assert.equal(gimbar.turnCorrectCount(gimSession), 1);
gimSession = gimbar.confirmSummary(gimSession);
assert.equal(Object.values(gimSession.scores).reduce((sum, score) => sum + score, 0), 1);
console.log('PASS Gimbar: summary corrections update the scored total');

const identities = JSON.parse(readFileSync(resolve(root, 'content/man_negn/identities.en.json'), 'utf8'));
assert.ok(identities.filter((item) => item.category_id === 'ethiopian_icons').length >= 10);
assert.ok(identities.filter((item) => item.category_id === 'ethiopian_music').length >= 10);
assert.ok(identities.filter((item) => item.category_id === 'ethiopian_movies_tv').length >= 10);
assert.ok(identities.filter((item) => item.category_id === 'world_famous').length >= 30);
assert.ok(identities.filter((item) => item.category_id === 'characters').length >= 30);
assert.equal(new Set(identities.map((item) => item.name_en.toLowerCase())).size, identities.length);
assert.ok(identities.every((item) => item.facts_en.length >= 3 && item.facts_en.length <= 4));
const manSession = mn.createManNegnSession({ ...base, categoryIds: manCats, contentLevels: ['family'] });
assert.ok(!('error' in manSession));
assert.equal(new Set(Object.values(manSession.assignments).map((item) => item.id)).size, 2);

const gimbarOwn = JSON.parse(readFileSync(resolve(root, 'content/gimbar/cards.en.json'), 'utf8'));
const tabooCards = JSON.parse(readFileSync(resolve(root, 'content/taboo/cards.en.json'), 'utf8'));
const impostorWords = JSON.parse(readFileSync(resolve(root, 'content/impostor/words.en.json'), 'utf8'));
const gimbarContent = load(resolve(root, 'src/content/gimbar.ts'));
const gimbarCategories = JSON.parse(readFileSync(resolve(root, 'content/categories/gimbar.json'), 'utf8'));
assert.ok(!gimbarCategories.some((category) => category.id === 'places_and_travel'));
assert.equal(gimbarCategories.find((category) => category.id === 'random')?.name_en, 'Actions & Funny Moments');
assert.equal(new Set(gimbarOwn.map((card) => card.text_en.toLowerCase())).size, gimbarOwn.length);
assert.ok(gimbarOwn.some((card) => card.text_en === 'Drinking buna'));
assert.ok(gimbarOwn.some((card) => card.text_en === 'Doctor'));
assert.ok(gimbarOwn.some((card) => card.text_en === 'Siuuu celebration'));
assert.ok(!gimbarOwn.some((card) => ['WhatsApp', 'Eskista', 'Meskel', 'Injera', 'Football', 'Jebena'].includes(card.text_en)));
assert.equal(gimbarOwn.find((card) => card.text_en === 'Penalty kick')?.category_id, 'football');
const excludedCelebs = ['Liya Kebede', 'Ruth Negga', 'Haile Selassie', 'Kalu Putic', 'Anna Bella', 'Nahom Fonti', 'Teddy Afro'];
const gimbarPlayable = gimbarContent.getGimbarCards({
  categoryIds: gimbarCats,
  contentLevels: ['family', 'friends', 'spicy'],
  contentLanguage: 'en',
});
assert.equal(gimbarPlayable.length, gimbarOwn.filter((card) => card.active).length);
assert.ok(excludedCelebs.every((name) => !gimbarPlayable.some((card) => card.text_en === name)));
assert.ok(excludedCelebs.every((name) => impostorWords.some((word) => word.word_en === name)));
assert.ok(['Haile Selassie', 'Teddy Afro', 'Liya Kebede', 'Ruth Negga'].every((name) => tabooCards.some((card) => card.target_en === name)));
assert.ok(impostorWords.some((word) => word.word_en === 'Thierry Henry' && word.active));
assert.ok(tabooCards.some((card) => card.target_en === 'Thierry Henry' && card.forbidden_en.length === 5));
assert.ok(!gimbarPlayable.some((card) => card.text_en === 'Thierry Henry'));
assert.ok(!gimbarPlayable.some((card) => card.text_en === 'Addis Ababa'));
assert.ok(!gimbarPlayable.some((card) => card.text_en === 'Nostalgia'));
assert.ok(!gimbarPlayable.some((card) => card.id.startsWith('taboo:') || card.id.startsWith('impostor:')));
const mesob = domain('mesob');
let mesobSession = mesob.createMesobSession({
  players: players(4),
  categoryIds: gimbarCats,
  contentLevels: ['family', 'friends'],
  spicyAcknowledged: false,
  turnSeconds: 45,
  wordsPerPlayer: 1,
  deckTopUp: true,
});
assert.ok(!('error' in mesobSession), mesobSession.error);
for (let i = 0; i < 4; i += 1) {
  mesobSession = mesob.beginEntry(mesobSession);
  mesobSession = mesob.submitSlips(mesobSession, [`Custom slip ${i + 1}`]);
}
assert.equal(mesobSession.slips.length, 12);
const mesobTopUp = mesobSession.slips.filter((slip) => slip.authorId === null);
assert.equal(mesobTopUp.length, 8);
const gimbarTexts = new Set(gimbarPlayable.map((card) => card.text_en.trim().toLowerCase()));
assert.ok(mesobTopUp.every((slip) => gimbarTexts.has(slip.text.trim().toLowerCase())));
assert.ok(mesobSession.slips.every((slip) => slip.text.trim().length > 0));
console.log('PASS Content: curated Gembar library, no inherited ids, and Mesob deck top-up');

const migration = load(resolve(root, 'src/content/categoryMigration.ts'));
const quizContent = load(resolve(root, 'src/content/quiz.ts'));
const impostorContent = load(resolve(root, 'src/content/impostor.ts'));
const manNegnContent = load(resolve(root, 'src/content/manNegn.ts'));
const visibleQuiz = quizContent.getQuizCategories().map((category) => category.id);
assert.ok(!visibleQuiz.includes('music'));
assert.ok(visibleQuiz.includes('ethiopian_celebrities'));
assert.ok(visibleQuiz.includes('global_celebrities'));
assert.ok(quizContent.countQuizQuestions({ categoryIds: ['global_celebrities'], difficulty: 'mixed', contentLanguage: 'en' }) >= 25);
assert.deepEqual(
  migration.migrateCategoryIds('quiz', ['music'], visibleQuiz).sort(),
  ['ethiopian_music', 'global_music'],
);
assert.deepEqual(
  migration.migrateCategoryIds('quiz', ['movies_entertainment'], visibleQuiz),
  ['movies_entertainment'],
);
assert.ok(quizContent.countQuizQuestions({ categoryIds: ['music'], difficulty: 'mixed', contentLanguage: 'en' }) > 50);
assert.ok(quizContent.countQuizQuestions({ categoryIds: ['movies_entertainment'], difficulty: 'mixed', contentLanguage: 'en' }) >= 50);
const visibleImpostor = impostorContent.getImpostorCategories().map((category) => category.id);
assert.equal(visibleImpostor[0], 'ethiopia_and_culture');
assert.ok(visibleImpostor.includes('ethiopian_celebrities'));
assert.ok(visibleImpostor.includes('ethiopian_movies_tv'));
assert.ok(visibleImpostor.includes('global_music'));
assert.ok(impostorContent.countImpostorWords({ categoryIds: ['global_music'], contentLevels: ['family', 'friends'], contentLanguage: 'en' }) >= 80);
assert.ok(impostorContent.countImpostorWords({ categoryIds: ['ethiopian_movies_tv'], contentLevels: ['family', 'friends'], contentLanguage: 'en' }) >= 30);
assert.deepEqual(
  migration.migrateCategoryIds(
    'impostor',
    ['everyday_life', 'food_and_drink', 'places_and_travel', 'entertainment_pop_culture', 'school_and_work', 'people_and_relationships', 'football', 'sports', 'ethiopia_and_culture'],
    visibleImpostor,
  ).sort(),
  [...visibleImpostor].sort(),
);
assert.deepEqual(
  migration.migrateCategoryIds('impostor', ['entertainment_pop_culture'], visibleImpostor),
  ['entertainment_pop_culture'],
);
assert.ok(impostorContent.countImpostorWords({ categoryIds: ['entertainment_pop_culture'], contentLevels: ['family', 'friends'], contentLanguage: 'en' }) >= 20);
const visibleManNegn = manNegnContent.getManNegnCategories().map((category) => category.id);
assert.deepEqual(visibleManNegn.slice(0, 3), ['ethiopian_icons', 'ethiopian_music', 'ethiopian_movies_tv']);
assert.ok(visibleManNegn.includes('ethiopian_celebrities'));
assert.ok(manNegnContent.countManNegnIdentities({ categoryIds: ['ethiopian_icons'], contentLevels: ['family'], contentLanguage: 'en' }) >= 5);
console.log('PASS Content: entertainment category split, hidden thin decks, and saved-selection migration');
