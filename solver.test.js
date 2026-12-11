const assert = require('assert');
const {
  validateNecklace,
  solveNecklace,
  findAssignmentForCuts,
  evaluateSegments
} = require('./solver.js');

function verifySolution(beads, k, res) {
  assert.strictEqual(res.solvable, true, 'Expected solvable=true');
  assert.ok(res.minCuts <= res.theoreticalMaxCuts, `minCuts ${res.minCuts} > max ${res.theoreticalMaxCuts}`);
  assert.strictEqual(res.cuts.length, res.minCuts);

  const evalRes = evaluateSegments(beads, res.segments, k);
  assert.strictEqual(evalRes.valid, true);
  assert.strictEqual(evalRes.isFair, true, 'Solution is not fair');

  // Verify segments cover [0, beads.length) contiguously
  let cursor = 0;
  for (const seg of res.segments) {
    assert.strictEqual(seg.start, cursor);
    assert.ok(seg.end > seg.start);
    cursor = seg.end;
  }
  assert.strictEqual(cursor, beads.length);
}

// 1. Classic hardest case for k=2, n=3: AABBCC -> requires 3 cuts
{
  const beads = [0, 0, 1, 1, 2, 2];
  const res = solveNecklace(beads, 2);
  verifySolution(beads, 2, res);
  assert.strictEqual(res.minCuts, 3);
}

// 2. Palindromic case requiring only 1 cut: ABBA
{
  const beads = [0, 1, 1, 0];
  const res = solveNecklace(beads, 2);
  verifySolution(beads, 2, res);
  assert.strictEqual(res.minCuts, 1);
}

// 3. Hardest case for k=3, n=3: AAABBBCCC -> requires n*(k-1) = 6 cuts
{
  const beads = [0, 0, 0, 1, 1, 1, 2, 2, 2];
  const res = solveNecklace(beads, 3);
  verifySolution(beads, 3, res);
  assert.strictEqual(res.minCuts, 6);
}

// 4. Random stress test for k=2 (n up to 5, length up to 30)
for (let trial = 0; trial < 30; trial++) {
  const n = 2 + (trial % 4); // 2..5 colors
  const beads = [];
  for (let c = 0; c < n; c++) {
    const pairs = 1 + (trial % 3);
    for (let j = 0; j < pairs * 2; j++) beads.push(c);
  }
  // Deterministic shuffle
  for (let i = beads.length - 1; i > 0; i--) {
    const j = (i * 7 + trial * 13) % (i + 1);
    [beads[i], beads[j]] = [beads[j], beads[i]];
  }
  const res = solveNecklace(beads, 2);
  verifySolution(beads, 2, res);
}

// 5. Random stress test for k=3 (n up to 4, length up to 24)
for (let trial = 0; trial < 20; trial++) {
  const n = 2 + (trial % 3); // 2..4 colors
  const beads = [];
  for (let c = 0; c < n; c++) {
    const triples = 1 + (trial % 2);
    for (let j = 0; j < triples * 3; j++) beads.push(c);
  }
  for (let i = beads.length - 1; i > 0; i--) {
    const j = (i * 11 + trial * 17) % (i + 1);
    [beads[i], beads[j]] = [beads[j], beads[i]];
  }
  const res = solveNecklace(beads, 3);
  verifySolution(beads, 3, res);
}

// 6. Invalid input check
{
  const v = validateNecklace([0, 0, 1], 2);
  assert.strictEqual(v.valid, false);
}

// 7. Manual cut assignment check
{
  const beads = [0, 0, 1, 1];
  const a1 = findAssignmentForCuts(beads, [1, 3], 2);
  assert.strictEqual(a1.valid, true);
  const a2 = findAssignmentForCuts(beads, [2], 2);
  assert.strictEqual(a2.valid, false);
}

console.log('All NecklaceSolver tests passed!');
