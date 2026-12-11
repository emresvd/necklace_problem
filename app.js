(function () {
  'use strict';

  const BEAD_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const BEAD_NAMES = ['Ruby (A)', 'Sapphire (B)', 'Emerald (C)', 'Amber (D)', 'Amethyst (E)', 'Turquoise (F)'];

  const state = {
    k: 2,
    numColors: 3,
    targetTotalBeads: 12,
    beads: [],
    cuts: [], // sorted unique indices in [1, beads.length - 1]
    segmentThieves: [0], // length === cuts.length + 1
    lastSolvedOptimal: false
  };

  // DOM Elements
  const segBtns = document.querySelectorAll('.seg-btn[data-k]');
  const numColorsSelect = document.getElementById('num-colors-select');
  const totalBeadsInput = document.getElementById('total-beads-input');
  const totalBeadsHint = document.getElementById('total-beads-hint');
  const presetRandomBtn = document.getElementById('preset-random-btn');
  const presetHardestBtn = document.getElementById('preset-hardest-btn');
  const presetPalindromicBtn = document.getElementById('preset-palindromic-btn');
  const shuffleBtn = document.getElementById('shuffle-btn');
  const toggleBuilderBtn = document.getElementById('toggle-builder-btn');
  const builderPanel = document.getElementById('builder-panel');
  const builderPalette = document.getElementById('builder-palette');
  const builderKLabel = document.getElementById('builder-k-label');
  const builderKLabel2 = document.getElementById('builder-k-label-2');
  const clearBeadsBtn = document.getElementById('clear-beads-btn');

  const toggleTheoryBtn = document.getElementById('toggle-theory-btn');
  const theoryPanel = document.getElementById('theory-panel');

  const necklaceStrand = document.getElementById('necklace-strand');
  const clearCutsBtn = document.getElementById('clear-cuts-btn');
  const autoAssignBtn = document.getElementById('auto-assign-btn');
  const solveBtn = document.getElementById('solve-btn');

  const statusBanner = document.getElementById('status-banner');
  const statusMessage = document.getElementById('status-message');
  const metricCuts = document.getElementById('metric-cuts');
  const metricBound = document.getElementById('metric-bound');
  const metricBeads = document.getElementById('metric-beads');

  const targetSummary = document.getElementById('target-summary');
  const thievesGrid = document.getElementById('thieves-grid');

  // Helpers
  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getSegmentsFromCuts() {
    const boundaries = [0, ...state.cuts, state.beads.length];
    const segments = [];
    for (let i = 0; i < boundaries.length - 1; i++) {
      segments.push({
        start: boundaries[i],
        end: boundaries[i + 1],
        thief: state.segmentThieves[i] !== undefined ? state.segmentThieves[i] : (i % state.k)
      });
    }
    return segments;
  }

  function resetCuts() {
    state.cuts = [];
    state.segmentThieves = [0];
    state.lastSolvedOptimal = false;
  }

  function normalizeTotalBeads(rawValue) {
    const minTotal = state.numColors * state.k;
    const maxTotal = 60;
    let val = parseInt(rawValue, 10);
    if (Number.isNaN(val)) val = state.targetTotalBeads;
    val = Math.max(minTotal, Math.min(maxTotal, val));
    // Round to nearest multiple of k
    val = Math.round(val / state.k) * state.k;
    if (val < minTotal) val = minTotal;
    if (val > maxTotal) val = Math.floor(maxTotal / state.k) * state.k;
    return val;
  }

  function syncTotalBeadsControls() {
    const minTotal = state.numColors * state.k;
    totalBeadsInput.min = String(minTotal);
    totalBeadsInput.step = String(state.k);
    totalBeadsInput.value = String(state.targetTotalBeads);
    totalBeadsHint.textContent = `min ${minTotal}, step ${state.k}`;
  }

  function distributeSetsAcrossColors(totalBeads, randomize) {
    const totalSets = Math.floor(totalBeads / state.k);
    const setsPerColor = new Array(state.numColors).fill(1);
    const remainingSets = Math.max(0, totalSets - state.numColors);

    for (let i = 0; i < remainingSets; i++) {
      const c = randomize
        ? Math.floor(Math.random() * state.numColors)
        : (i % state.numColors);
      setsPerColor[c]++;
    }
    return setsPerColor;
  }

  function generateRandomNecklace() {
    state.targetTotalBeads = normalizeTotalBeads(state.targetTotalBeads);
    syncTotalBeadsControls();
    const setsPerColor = distributeSetsAcrossColors(state.targetTotalBeads, true);
    const beads = [];
    for (let c = 0; c < state.numColors; c++) {
      for (let i = 0; i < setsPerColor[c] * state.k; i++) {
        beads.push(c);
      }
    }
    state.beads = shuffleArray(beads);
    resetCuts();
    render();
  }

  function generateHardestNecklace() {
    state.targetTotalBeads = normalizeTotalBeads(state.targetTotalBeads);
    syncTotalBeadsControls();
    const setsPerColor = distributeSetsAcrossColors(state.targetTotalBeads, false);
    const beads = [];
    for (let c = 0; c < state.numColors; c++) {
      for (let i = 0; i < setsPerColor[c] * state.k; i++) {
        beads.push(c);
      }
    }
    state.beads = beads;
    resetCuts();
    render();
  }

  function generateSymmetricNecklace() {
    state.targetTotalBeads = normalizeTotalBeads(state.targetTotalBeads);
    syncTotalBeadsControls();
    const setsPerColor = distributeSetsAcrossColors(state.targetTotalBeads, false);
    const chunk = [];
    for (let c = 0; c < state.numColors; c++) {
      for (let i = 0; i < setsPerColor[c]; i++) {
        chunk.push(c);
      }
    }
    const shuffledChunk = shuffleArray(chunk);
    const beads = [];
    for (let t = 0; t < state.k; t++) {
      const part = t % 2 === 1 ? shuffledChunk.slice().reverse() : shuffledChunk;
      beads.push(...part);
    }
    state.beads = beads;
    resetCuts();
    render();
  }

  function toggleCut(cutIndex) {
    state.lastSolvedOptimal = false;
    const idx = state.cuts.indexOf(cutIndex);
    if (idx !== -1) {
      state.cuts.splice(idx, 1);
    } else {
      state.cuts.push(cutIndex);
      state.cuts.sort((a, b) => a - b);
    }
    // Re-initialize segmentThieves with alternating pattern
    state.segmentThieves = Array.from({ length: state.cuts.length + 1 }, (_, i) => i % state.k);
    render();
  }

  function cycleSegmentThief(segIndex) {
    state.lastSolvedOptimal = false;
    state.segmentThieves[segIndex] = (state.segmentThieves[segIndex] + 1) % state.k;
    render();
  }

  function solveOptimal() {
    const res = NecklaceSolver.solveNecklace(state.beads, state.k);
    if (!res.solvable) {
      statusBanner.className = 'status-banner status-warning';
      statusMessage.textContent = res.error || 'Could not solve this necklace.';
      return;
    }
    state.cuts = res.cuts.slice();
    state.segmentThieves = res.segments.map((s) => s.thief);
    state.lastSolvedOptimal = true;
    render();
  }

  function autoAssignSegments() {
    const res = NecklaceSolver.findAssignmentForCuts(state.beads, state.cuts, state.k);
    if (res.valid) {
      state.segmentThieves = res.segments.map((s) => s.thief);
      state.lastSolvedOptimal = false;
      render();
    }
  }

  function getColorCounts() {
    const counts = new Array(state.numColors).fill(0);
    for (const b of state.beads) {
      if (b < state.numColors) counts[b]++;
    }
    return counts;
  }

  function addColorSet(color) {
    for (let i = 0; i < state.k; i++) {
      state.beads.push(color);
    }
    state.targetTotalBeads = state.beads.length;
    syncTotalBeadsControls();
    resetCuts();
    render();
  }

  function removeColorSet(color) {
    const counts = getColorCounts();
    if (counts[color] <= state.k) return; // keep at least 1 set of each active color
    let removed = 0;
    for (let i = state.beads.length - 1; i >= 0 && removed < state.k; i--) {
      if (state.beads[i] === color) {
        state.beads.splice(i, 1);
        removed++;
      }
    }
    state.targetTotalBeads = state.beads.length;
    syncTotalBeadsControls();
    resetCuts();
    render();
  }

  // Rendering
  function renderBuilder() {
    builderKLabel.textContent = state.k;
    builderKLabel2.textContent = state.k;
    const counts = getColorCounts();
    builderPalette.innerHTML = '';

    for (let c = 0; c < state.numColors; c++) {
      const item = document.createElement('div');
      item.className = 'palette-item';

      const bead = document.createElement('span');
      bead.className = `bead bead-sm bead-c${c}`;
      bead.textContent = BEAD_LABELS[c];
      bead.title = BEAD_NAMES[c];

      const minusBtn = document.createElement('button');
      minusBtn.className = 'icon-btn';
      minusBtn.textContent = '−';
      minusBtn.title = `Remove ${state.k} ${BEAD_LABELS[c]} beads`;
      minusBtn.disabled = counts[c] <= state.k;
      minusBtn.addEventListener('click', () => removeColorSet(c));

      const countSpan = document.createElement('span');
      countSpan.className = 'palette-count';
      countSpan.textContent = counts[c];

      const plusBtn = document.createElement('button');
      plusBtn.className = 'icon-btn';
      plusBtn.textContent = '+';
      plusBtn.title = `Add ${state.k} ${BEAD_LABELS[c]} beads`;
      plusBtn.disabled = state.beads.length + state.k > 60;
      plusBtn.addEventListener('click', () => addColorSet(c));

      item.append(bead, minusBtn, countSpan, plusBtn);
      builderPalette.appendChild(item);
    }
  }

  function renderNecklace(segments) {
    necklaceStrand.innerHTML = '';
    const cutSet = new Set(state.cuts);

    segments.forEach((seg, segIdx) => {
      const group = document.createElement('div');
      group.className = `segment-group thief-${seg.thief}`;

      for (let i = seg.start; i < seg.end; i++) {
        const beadColor = state.beads[i];
        const beadEl = document.createElement('div');
        beadEl.className = `bead bead-c${beadColor}`;
        beadEl.textContent = BEAD_LABELS[beadColor];
        beadEl.title = `${BEAD_NAMES[beadColor]} (position ${i + 1})`;
        group.appendChild(beadEl);

        // Internal gap inside segment (no cut here)
        if (i < seg.end - 1) {
          const gap = createGapElement(i + 1, false);
          group.appendChild(gap);
        }
      }

      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = `segment-badge thief-${seg.thief}`;
      badge.textContent = `Thief ${seg.thief + 1}`;
      badge.title = 'Click to reassign this segment to the next thief';
      badge.addEventListener('click', () => cycleSegmentThief(segIdx));
      group.appendChild(badge);

      necklaceStrand.appendChild(group);

      // Cut gap between segments
      if (segIdx < segments.length - 1) {
        const cutIndex = seg.end;
        const gap = createGapElement(cutIndex, cutSet.has(cutIndex));
        necklaceStrand.appendChild(gap);
      }
    });
  }

  function createGapElement(cutIndex, isActive) {
    const gap = document.createElement('div');
    gap.className = `bead-gap${isActive ? ' cut-slot-active' : ''}`;
    gap.title = isActive ? `Remove cut at position ${cutIndex}` : `Place cut at position ${cutIndex}`;

    const scissor = document.createElement('span');
    scissor.className = 'cut-scissor';
    scissor.textContent = '✂';

    const line = document.createElement('div');
    line.className = 'cut-line';

    gap.append(scissor, line);
    gap.addEventListener('click', () => toggleCut(cutIndex));
    return gap;
  }

  function renderStatusAndLoot(segments) {
    const evalRes = NecklaceSolver.evaluateSegments(state.beads, segments, state.k);
    const activeColors = new Set(state.beads).size;
    const bound = activeColors * (state.k - 1);
    const cutsUsed = state.cuts.length;

    metricCuts.textContent = cutsUsed;
    metricBound.textContent = `≤ ${bound}`;
    metricBeads.textContent = state.beads.length;

    if (!evalRes.valid) {
      statusBanner.className = 'status-banner status-warning';
      statusMessage.textContent = evalRes.error;
      autoAssignBtn.disabled = true;
      return;
    }

    const assignable = !evalRes.isFair
      ? NecklaceSolver.findAssignmentForCuts(state.beads, state.cuts, state.k).valid
      : false;
    autoAssignBtn.disabled = evalRes.isFair || !assignable;

    if (evalRes.isFair) {
      statusBanner.className = 'status-banner status-success';
      const optNote = state.lastSolvedOptimal
        ? ' (minimum possible cuts!)'
        : cutsUsed <= bound
          ? ` (within the ≤ ${bound} theorem bound!)`
          : ` (fair split, though ≤ ${bound} cuts is guaranteed possible)`;
      statusMessage.innerHTML = `<strong>Fair Split Achieved!</strong> Each of the ${state.k} thieves gets the exact same share using <strong>${cutsUsed}</strong> ${cutsUsed === 1 ? 'cut' : 'cuts'}${optNote}`;
    } else if (assignable) {
      statusBanner.className = 'status-banner status-warning';
      statusMessage.innerHTML = `These <strong>${cutsUsed}</strong> ${cutsUsed === 1 ? 'cut' : 'cuts'} <em>can</em> split the necklace fairly! Click <strong>Auto-Assign Segments</strong> or click segment badges to balance.`;
    } else {
      statusBanner.className = 'status-banner status-pending';
      statusMessage.innerHTML = `Place cuts between beads (at most <strong>${bound}</strong> needed) or click <strong>Solve Optimal</strong>.`;
    }

    // Target summary
    const targetParts = [];
    for (let c = 0; c < state.numColors; c++) {
      if (evalRes.counts[c] > 0) {
        targetParts.push(`${BEAD_LABELS[c]}: ${evalRes.targets[c]}`);
      }
    }
    targetSummary.textContent = `Target per thief: ${targetParts.join(' · ')}`;

    // Render thief cards
    thievesGrid.innerHTML = '';
    for (let t = 0; t < state.k; t++) {
      const card = document.createElement('div');
      card.className = `thief-card thief-${t}`;

      const header = document.createElement('div');
      header.className = 'thief-card-header';

      const name = document.createElement('span');
      name.className = `thief-name thief-${t}`;
      name.textContent = `Thief ${t + 1}`;

      const totalBeads = evalRes.thiefCounts[t].reduce((a, b) => a + b, 0);
      const targetTotal = evalRes.targets.reduce((a, b) => a + b, 0);
      const totalEl = document.createElement('span');
      totalEl.className = 'thief-total';
      totalEl.textContent = `${totalBeads} / ${targetTotal} beads`;

      header.append(name, totalEl);

      const countsRow = document.createElement('div');
      countsRow.className = 'thief-counts';
      for (let c = 0; c < state.numColors; c++) {
        if (!evalRes.counts[c]) continue;
        const got = evalRes.thiefCounts[t][c];
        const target = evalRes.targets[c];
        const pill = document.createElement('span');
        pill.className = `color-count-pill ${got === target ? 'match' : 'mismatch'}`;
        pill.textContent = `${BEAD_LABELS[c]}: ${got}/${target}`;
        countsRow.appendChild(pill);
      }

      const preview = document.createElement('div');
      preview.className = 'thief-beads-preview';
      let hasAny = false;
      for (const seg of segments) {
        if (seg.thief !== t) continue;
        for (let i = seg.start; i < seg.end; i++) {
          hasAny = true;
          const b = document.createElement('span');
          b.className = `bead bead-sm bead-c${state.beads[i]}`;
          b.textContent = BEAD_LABELS[state.beads[i]];
          preview.appendChild(b);
        }
      }
      if (!hasAny) {
        const empty = document.createElement('span');
        empty.className = 'empty-loot';
        empty.textContent = 'No beads assigned yet';
        preview.appendChild(empty);
      }

      card.append(header, countsRow, preview);
      thievesGrid.appendChild(card);
    }
  }

  function render() {
    const segments = getSegmentsFromCuts();
    renderBuilder();
    renderNecklace(segments);
    renderStatusAndLoot(segments);
  }

  // Event Listeners
  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const newK = parseInt(btn.dataset.k, 10);
      if (newK === state.k) return;
      state.k = newK;
      segBtns.forEach((b) => b.classList.toggle('active', b === btn));
      generateRandomNecklace();
    });
  });

  numColorsSelect.addEventListener('change', () => {
    state.numColors = parseInt(numColorsSelect.value, 10);
    generateRandomNecklace();
  });

  totalBeadsInput.addEventListener('change', () => {
    state.targetTotalBeads = normalizeTotalBeads(totalBeadsInput.value);
    generateRandomNecklace();
  });

  totalBeadsInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      state.targetTotalBeads = normalizeTotalBeads(totalBeadsInput.value);
      generateRandomNecklace();
    }
  });

  presetRandomBtn.addEventListener('click', generateRandomNecklace);
  presetHardestBtn.addEventListener('click', generateHardestNecklace);
  presetPalindromicBtn.addEventListener('click', generateSymmetricNecklace);

  shuffleBtn.addEventListener('click', () => {
    state.beads = shuffleArray(state.beads);
    resetCuts();
    render();
  });

  toggleBuilderBtn.addEventListener('click', () => {
    const isHidden = builderPanel.classList.toggle('hidden');
    builderPanel.setAttribute('aria-hidden', String(isHidden));
  });

  clearBeadsBtn.addEventListener('click', () => {
    const beads = [];
    for (let c = 0; c < state.numColors; c++) {
      for (let i = 0; i < state.k; i++) beads.push(c);
    }
    state.beads = beads;
    state.targetTotalBeads = beads.length;
    syncTotalBeadsControls();
    resetCuts();
    render();
  });

  toggleTheoryBtn.addEventListener('click', () => {
    const isHidden = theoryPanel.classList.toggle('hidden');
    theoryPanel.setAttribute('aria-hidden', String(isHidden));
    toggleTheoryBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  clearCutsBtn.addEventListener('click', () => {
    resetCuts();
    render();
  });

  autoAssignBtn.addEventListener('click', autoAssignSegments);
  solveBtn.addEventListener('click', solveOptimal);

  // Initialize
  generateRandomNecklace();
})();
