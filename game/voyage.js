/* LETTERFERRY: one complete five-crossing voyage, keyboard and mouse alike. */
(function () {
  'use strict';
  const E = window.FerryEngine;
  const $ = id => document.getElementById(id);
  const store = {
    read(key, fallback) { try { const v = Number(localStorage.getItem('letterferry-' + key)); return Number.isFinite(v) && v >= 0 ? v : fallback; } catch { return fallback; } },
    write(key, value) { try { localStorage.setItem('letterferry-' + key, String(value)); } catch { /* Play works when storage is unavailable. */ } }
  };
  const ui = { form: $('crossing-form'), left: $('left-answer'), right: $('right-answer'), feedback: $('feedback'), cargo: $('cargo'), stage: $('sea-stage'), hint: $('hint-button'), sail: $('sail-button') };
  const state = { voyageNumber: store.read('voyage', 0), puzzles: [], index: 0, selected: -1, hints: 0, solved: false, score: 0, receipts: [], finished: false };
  const getPuzzle = () => state.puzzles[state.index];
  function tell(message, kind) {
    ui.feedback.textContent = message;
    ui.feedback.className = 'feedback' + (kind ? ' ' + kind : '');
  }
  function updateRoute() {
    $('route').replaceChildren();
    for (let i = 0; i < state.puzzles.length; i++) {
      const stop = document.createElement('div');
      const done = state.finished || i < state.index;
      stop.className = 'route-stop' + (done ? ' done' : i === state.index ? ' current' : '');
      const dot = document.createElement('span'); dot.className = 'route-dot'; dot.textContent = done ? '✓' : String(i + 1);
      stop.append(dot);
      if (i === state.index && !state.finished) {
        stop.setAttribute('aria-current', 'step');
        const label = document.createElement('span'); label.className = 'route-name'; label.textContent = i === 0 ? 'SET SAIL' : i === 4 ? 'FINAL CROSSING' : 'OPEN WATER'; stop.append(label);
      }
      stop.setAttribute('aria-label', `Crossing ${i + 1}${done ? ', complete' : i === state.index ? ', current' : ''}`);
      $('route').append(stop);
    }
  }
  function drawCargo() {
    const p = getPuzzle();
    const cargo = state.selected < 0 ? '' : p.from[state.selected];
    $('departure-letters').replaceChildren();
    [...p.from].forEach((letter, index) => {
      const tile = document.createElement('button'); tile.type = 'button'; tile.textContent = letter;
      tile.className = 'tile' + (index === state.selected ? ' selected ghost' : '');
      tile.disabled = state.solved; tile.setAttribute('aria-label', `Carry ${letter} from ${p.from}`);
      tile.setAttribute('aria-pressed', String(index === state.selected));
      tile.addEventListener('click', () => { selectCargo(index); });
      $('departure-letters').append(tile);
    });
    $('arrival-letters').replaceChildren();
    for (const letter of p.to) {
      const tile = document.createElement('span'); tile.className = 'tile'; tile.textContent = letter; $('arrival-letters').append(tile);
    }
    if (cargo) {
      const tile = document.createElement('span'); tile.className = 'tile delivered'; tile.textContent = cargo; tile.setAttribute('aria-label', 'Added cargo ' + cargo); $('arrival-letters').append(tile);
    }
    ui.cargo.textContent = cargo || '?';
    ui.cargo.setAttribute('aria-label', cargo ? 'Cargo letter ' + cargo : 'No cargo chosen');
  }
  function selectCargo(index, hinted) {
    if (state.solved) return;
    state.selected = index;
    drawCargo();
    if (!hinted) {
      tell(`${getPuzzle().from[index]} is aboard. Now rearrange the letters on each shore to match its clue.`);
      ui.left.focus();
    }
  }
  function renderCrossing() {
    const p = getPuzzle();
    state.selected = -1; state.hints = 0; state.solved = false;
    ui.form.reset(); ui.form.classList.remove('solved-form'); ui.stage.classList.remove('solved');
    ui.left.readOnly = false; ui.right.readOnly = false;
    ui.left.removeAttribute('aria-invalid'); ui.right.removeAttribute('aria-invalid');
    $('location').textContent = p.sea.toUpperCase();
    $('crossing-counter').textContent = `CROSSING ${String(state.index + 1).padStart(2, '0')} / 05`;
    $('left-clue').textContent = p.clues[0]; $('right-clue').textContent = p.clues[1];
    $('left-length').textContent = `${p.from.length - 1} LETTERS · NO EXTRAS`;
    $('right-length').textContent = `${p.to.length + 1} LETTERS · CARGO INCLUDED`;
    ui.left.placeholder = '·'.repeat(p.from.length - 1); ui.right.placeholder = '·'.repeat(p.to.length + 1);
    ui.left.maxLength = p.from.length + 4; ui.right.maxLength = p.to.length + 5;
    ui.sail.replaceChildren(document.createTextNode('Sail this crossing '));
    const arrow = document.createElement('span'); arrow.textContent = '→'; arrow.setAttribute('aria-hidden', 'true'); ui.sail.append(arrow);
    ui.hint.disabled = false; ui.hint.innerHTML = 'Ring for a hint <span>−20 pts</span>';
    $('hint-note').hidden = true; $('hint-note').textContent = '';
    $('crossing-value').textContent = '100 pts aboard';
    tell('Choose a letter to carry. Every letter must find a home.');
    updateRoute(); drawCargo();
  }
  function startVoyage(advance) {
    if (advance) { state.voyageNumber++; store.write('voyage', state.voyageNumber); }
    state.puzzles = E.makeVoyage(window.FerryPuzzles, 'voyage-' + state.voyageNumber, state.voyageNumber === 0);
    state.index = 0; state.score = 0; state.receipts = []; state.finished = false;
    $('score').textContent = '000'; $('crossing-view').hidden = false; $('arrival-view').hidden = true;
    $('restart-button').hidden = false;
    renderCrossing();
  }
  function ringForHint() {
    if (state.solved || state.hints >= 3) return;
    const p = getPuzzle(); state.hints++;
    selectCargo(p.from.indexOf(p.letter), true);
    $('hint-note').hidden = false;
    if (state.hints === 1) {
      selectCargo(p.from.indexOf(p.letter), true);
      $('hint-note').textContent = `A note from the ferryman: carry ${p.letter}. The left word is ${p.from.length - 1} letters; the right is ${p.to.length + 1}.`;
      ui.hint.innerHTML = 'Another little nudge <span>−20 pts</span>';
    } else if (state.hints === 2) {
      $('hint-note').textContent = `Look for ${p.answers[0][0]}${'·'.repeat(p.answers[0].length - 1)} on the left and ${p.answers[1][0]}${'·'.repeat(p.answers[1].length - 1)} on the right. Carry ${p.letter}.`;
      ui.hint.innerHTML = 'Show this crossing <span>−20 pts</span>';
    } else {
      ui.left.value = p.answers[0]; ui.right.value = p.answers[1];
      $('hint-note').textContent = `${p.answers[0]} and ${p.answers[1]}. The cargo is ${p.letter}. Press the sail button to see how it works, then try the next crossing.`;
      ui.hint.disabled = true; ui.hint.textContent = 'All hints used';
    }
    $('crossing-value').textContent = E.pointsFor(state.hints) + ' pts aboard';
    tell('A little help is part of the voyage. Take your time.');
    ui.left.focus();
  }
  function submitCrossing(event) {
    event.preventDefault();
    if (state.solved) {
      if (state.index === 4) finishVoyage();
      else { state.index++; renderCrossing(); $('departure-letters').querySelector('button').focus(); }
      return;
    }
    const p = getPuzzle();
    const verdict = E.checkCrossing(p, state.selected < 0 ? '' : p.from[state.selected], ui.left.value, ui.right.value);
    ui.left.removeAttribute('aria-invalid'); ui.right.removeAttribute('aria-invalid');
    if (!verdict.ok) {
      tell(verdict.message, 'error');
      if (verdict.field === 'cargo') $('departure-letters').querySelector('button').focus();
      else { const field = verdict.field === 'left' ? ui.left : ui.right; field.setAttribute('aria-invalid', 'true'); field.focus(); }
      return;
    }
    state.solved = true;
    const earned = E.pointsFor(state.hints); state.score += earned;
    state.receipts.push({ ...p, earned, hints: state.hints });
    $('score').textContent = String(state.score).padStart(3, '0');
    tell(`Safe crossing! +${earned} pts · ${verdict.message}`, 'success');
    ui.stage.classList.add('solved'); ui.form.classList.add('solved-form');
    ui.left.value = p.answers[0]; ui.right.value = p.answers[1];
    ui.left.readOnly = true; ui.right.readOnly = true; ui.hint.disabled = true;
    $('hint-note').hidden = true;
    ui.sail.textContent = state.index === 4 ? 'Arrive at the harbour →' : 'Next crossing →';
    $('crossing-value').textContent = earned + ' pts delivered';
    drawCargo(); ui.sail.focus();
  }
  function finishVoyage() {
    state.finished = true;
    $('crossing-view').hidden = true; $('arrival-view').hidden = false; $('restart-button').hidden = true;
    $('final-score').textContent = state.score;
    $('end-subtitle').textContent = E.titleFor(state.score) + '. Five letters carried, ten new words made.';
    $('receipts').replaceChildren();
    for (const receipt of state.receipts) {
      const item = document.createElement('div'); item.className = 'receipt';
      const cargo = document.createElement('b'); cargo.textContent = receipt.letter + ' →';
      const a = document.createElement('strong'); a.textContent = receipt.answers[0];
      const b = document.createElement('strong'); b.textContent = receipt.answers[1];
      const pts = document.createElement('small'); pts.textContent = receipt.earned + ' points';
      item.append(cargo, a, b, pts); $('receipts').append(item);
    }
    const oldBest = store.read('best', 0);
    const best = Math.max(oldBest, state.score); store.write('best', best);
    const clean = state.receipts.filter(r => r.hints === 0).length;
    $('personal-best').textContent = `${clean} crossings without a hint · Personal best: ${best}/500`;
    updateRoute(); $('again-button').focus();
  }
  ui.form.addEventListener('submit', submitCrossing);
  ui.hint.addEventListener('click', ringForHint);
  $('again-button').addEventListener('click', () => startVoyage(true));
  $('help-toggle').addEventListener('click', () => {
    const hidden = !$('field-guide').hidden; $('field-guide').hidden = hidden;
    $('help-toggle').setAttribute('aria-expanded', String(!hidden));
    document.querySelector('.workspace').classList.toggle('guide-hidden', hidden);
  });
  function requestRestart(event) {
    event.preventDefault();
    if (!state.score && !ui.left.value && !ui.right.value) { startVoyage(false); return; }
    $('restart-dialog').returnValue = '';
    $('restart-dialog').showModal();
  }
  $('home-link').addEventListener('click', requestRestart);
  $('restart-button').addEventListener('click', requestRestart);
  $('restart-dialog').addEventListener('close', () => { if ($('restart-dialog').returnValue === 'restart') startVoyage(false); });
  for (const input of [ui.left, ui.right]) {
    input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); if (!state.solved) tell('Use every letter once. Wrong turns cost nothing.'); });
  }
  window.FerryPuzzles.forEach(E.assertPuzzle);
  startVoyage(false);
})();
