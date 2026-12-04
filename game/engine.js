/* LETTERFERRY: pure rules, seeded voyage selection, and letter-conservation feedback. */
(function () {
  'use strict';
  function word(value) { return String(value || '').trim().toUpperCase(); }
  function letters(value) { return [...word(value)].sort().join(''); }
  function withoutLetter(source, letter) {
    const at = source.indexOf(letter);
    return at < 0 ? null : source.slice(0, at) + source.slice(at + 1);
  }
  function hashSeed(text) {
    let h = 2166136261;
    for (const char of String(text)) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function shuffled(items, seed) {
    const result = items.slice();
    let state = hashSeed(seed) || 1;
    for (let i = result.length - 1; i > 0; i--) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      const j = (state >>> 0) % (i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function makeVoyage(puzzles, seed, first) {
    const warm = shuffled(puzzles.filter(p => p.tier === 1 && p.id !== 'first-note'), seed + ':warm');
    const middle = shuffled(puzzles.filter(p => p.tier === 2), seed + ':middle');
    const deep = shuffled(puzzles.filter(p => p.tier === 3), seed + ':deep');
    const voyage = [first ? puzzles.find(p => p.id === 'first-note') : warm.shift(), warm[0]];
    const usedAnswers = new Set(voyage.flatMap(p => p.answers));
    for (const choices of [middle, middle, deep]) {
      const next = choices.find(p => !voyage.includes(p) && p.answers.every(answer => !usedAnswers.has(answer)));
      voyage.push(next);
      next.answers.forEach(answer => usedAnswers.add(answer));
    }
    return voyage;
  }
  function checkCrossing(puzzle, cargo, left, right) {
    left = word(left); right = word(right); cargo = word(cargo);
    if (!cargo) return { ok: false, field: 'cargo', message: 'First, choose one letter from the departure word to put on the ferry.' };
    if (!/^[A-Z]$/.test(cargo) || !puzzle.from.includes(cargo)) return { ok: false, field: 'cargo', message: 'Your cargo must be one letter from the departure word.' };
    if (!left || !right) return { ok: false, field: !left ? 'left' : 'right', message: 'Two new words need to arrive. Fill in both clue answers.' };
    if (!/^[A-Z]+$/.test(left + right)) return { ok: false, field: 'left', message: 'Use letters A–Z only. Each answer is one word.' };
    const remaining = withoutLetter(puzzle.from, cargo);
    if (letters(left) !== letters(remaining)) return { ok: false, field: 'left', message: `The left shore has ${remaining.length} letters: ${[...remaining].join(' · ')}. Rearrange all of them once.` };
    if (letters(right) !== letters(puzzle.to + cargo)) return { ok: false, field: 'right', message: `The right shore has ${puzzle.to.length + 1} letters: ${[...puzzle.to, cargo].join(' · ')}. Use the cargo too.` };
    if (left !== puzzle.answers[0] || right !== puzzle.answers[1]) {
      const field = left !== puzzle.answers[0] ? 'left' : 'right';
      return { ok: false, field, message: 'The letters fit! Now find the words that match both clues. Another anagram is close, but not this delivery.' };
    }
    return { ok: true, field: null, message: `${puzzle.from} − ${cargo} → ${left}. ${puzzle.to} + ${cargo} → ${right}. One letter, two new meanings.` };
  }
  function pointsFor(hints) { return Math.max(40, 100 - Math.max(0, Math.min(3, hints)) * 20); }
  function titleFor(score) {
    return score === 500 ? 'Master of the crossing' : score >= 420 ? 'First-class wordsmith' : score >= 320 ? 'A fine ferry captain' : 'Every letter found a home';
  }
  function assertPuzzle(p) {
    if (!p || !/^[A-Z]+$/.test(p.from || '') || !/^[A-Z]+$/.test(p.to || '')) throw new Error('Bad departure words');
    const verdict = checkCrossing(p, p.letter, p.answers[0], p.answers[1]);
    if (!verdict.ok) throw new Error(p.id + ': ' + verdict.message);
    return true;
  }
  window.FerryEngine = Object.freeze({ word, letters, withoutLetter, hashSeed, shuffled, makeVoyage, checkCrossing, pointsFor, titleFor, assertPuzzle });
})();
