import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../game/', import.meta.url);
const context = vm.createContext({ window: {} });
for (const name of ['puzzles.js', 'engine.js']) vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context);
const { FerryEngine: E, FerryPuzzles: puzzles } = context.window;

test('every authored crossing conserves letters on both shores', () => {
  assert.equal(puzzles.length, 25);
  assert.equal(new Set(puzzles.map(p => p.id)).size, puzzles.length);
  for (const puzzle of puzzles) {
    assert.ok(E.assertPuzzle(puzzle));
    assert.equal(puzzle.answers[0].length, puzzle.from.length - 1);
    assert.equal(puzzle.answers[1].length, puzzle.to.length + 1);
    assert.equal(E.letters(puzzle.from + puzzle.to), E.letters(puzzle.answers.join('')));
    assert.equal(puzzle.clues.length, 2);
  }
});
test('voyages are deterministic, distinct, and rise in difficulty for 300 seeds', () => {
  for (let seed = 0; seed < 300; seed++) {
    const a = E.makeVoyage(puzzles, String(seed), seed === 0);
    const b = E.makeVoyage(puzzles, String(seed), seed === 0);
    assert.deepEqual(a, b);
    assert.equal(a.length, 5);
    assert.equal(new Set(a.map(p => p.id)).size, 5);
    assert.equal(new Set(a.flatMap(p => p.answers)).size, 10, 'Every voyage should discover ten different words');
    assert.deepEqual(Array.from(a, p => p.tier), [1, 1, 2, 2, 3]);
    for (const p of a) assert.ok(E.checkCrossing(p, p.letter, ...p.answers).ok);
  }
});
test('first trip teaches with STONE and CAR', () => {
  assert.equal(E.makeVoyage(puzzles, 'anything', true)[0].id, 'first-note');
});
test('normalization accepts lower case and outer whitespace', () => {
  const p = puzzles[0];
  assert.ok(E.checkCrossing(p, 's', ' note ', ' scar ').ok);
});
test('empty answers, no cargo, and cargo outside the source are recoverable', () => {
  const p = puzzles[0];
  assert.equal(E.checkCrossing(p, '', '', '').field, 'cargo');
  assert.equal(E.checkCrossing(p, 'X', 'NOTE', 'SCAR').field, 'cargo');
  assert.equal(E.checkCrossing(p, 'SS', 'NOTE', 'SCAR').field, 'cargo');
  assert.equal(E.checkCrossing(p, 'S', '', 'SCAR').field, 'left');
  assert.equal(E.checkCrossing(p, 'S', 'NOTE', '').field, 'right');
});
test('one shore cannot borrow extra letters or lose duplicates', () => {
  const p = puzzles[0];
  assert.equal(E.checkCrossing(p, 'S', 'NOTES', 'SCAR').ok, false);
  assert.equal(E.checkCrossing(p, 'S', 'NOTE', 'CAR').ok, false);
  assert.equal(E.checkCrossing(p, 'S', 'NOTE', 'SCAAR').ok, false);
  assert.equal(E.withoutLetter('LETTER', 'T'), 'LETER');
  assert.equal(E.withoutLetter('LETTER', 'Z'), null);
});
test('a different anagram gets clue feedback rather than false success', () => {
  const verdict = E.checkCrossing(puzzles[0], 'S', 'TONE', 'CARS');
  assert.equal(verdict.ok, false);
  assert.match(verdict.message, /letters fit/);
});
test('punctuation, script text, and digits never become guesses', () => {
  for (const bad of ['N0TE', '<script>', 'NO TE', 'NÖTE', 'NOTE!']) assert.equal(E.checkCrossing(puzzles[0], 'S', bad, 'SCAR').ok, false);
});
test('hints have a floor, a maximum cost, and no timer multiplier', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 900].map(E.pointsFor), [100, 80, 60, 40, 40, 40]);
  assert.equal(E.pointsFor(-1), 100);
  assert.equal(E.titleFor(500), 'Master of the crossing');
});
test('all app JavaScript parses and HTML references only local or data files', () => {
  for (const name of readdirSync(root).filter(n => n.endsWith('.js'))) new vm.Script(readFileSync(new URL(name, root), 'utf8'), { filename: name });
  const html = readFileSync(new URL('index.html', root), 'utf8');
  for (const [, reference] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (reference.startsWith('data:') || reference.startsWith('#')) continue;
    assert.doesNotMatch(reference, /^(?:https?:|\/\/)/);
    assert.doesNotThrow(() => readFileSync(new URL(reference, root)));
  }
});
