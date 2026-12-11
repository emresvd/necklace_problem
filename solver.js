/**
 * Necklace Splitting Problem Solver
 *
 * Given an open necklace of beads (each bead has a color index 0..n-1)
 * and k thieves (where each color's total count is divisible by k),
 * finds a partition into segments with the minimum number of cuts
 * (guaranteed <= n * (k - 1) by Goldberg-West / Alon's theorem)
 * such that each thief receives exactly 1/k of each color.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NecklaceSolver = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Validates the necklace for k-thief splitting.
   * Returns { valid, numColors, counts, targets, error }.
   */
  function validateNecklace(beads, k = 2) {
    if (!Array.isArray(beads) || beads.length === 0) {
      return { valid: false, error: 'Necklace cannot be empty.' };
    }
    if (!Number.isInteger(k) || k < 2) {
      return { valid: false, error: 'Number of thieves k must be an integer >= 2.' };
    }

    const colorSet = new Set(beads);
    const maxColor = Math.max(...beads);
    const numColors = maxColor + 1;
    const counts = new Array(numColors).fill(0);

    for (const b of beads) {
      if (!Number.isInteger(b) || b < 0) {
        return { valid: false, error: 'Bead colors must be non-negative integers.' };
      }
      counts[b]++;
    }

    const targets = new Array(numColors).fill(0);
    for (let c = 0; c < numColors; c++) {
      if (counts[c] % k !== 0) {
        return {
          valid: false,
          numColors: colorSet.size,
          counts,
          error: `Color ${c} appears ${counts[c]} times, which is not divisible by ${k}.`
        };
      }
      targets[c] = counts[c] / k;
    }

    return {
      valid: true,
      numColors: colorSet.size,
      maxColorIndex: numColors,
      counts,
      targets
    };
  }

  /**
   * Finds the minimum-cut fair splitting of `beads` among `k` thieves.
   *
   * @param {number[]} beads - Array of color indices.
   * @param {number} k - Number of thieves (>= 2).
   * @returns {object} { solvable, cuts, segments, thieves, minCuts, theoreticalMaxCuts, error }
   *   - cuts: sorted array of cut indices (a cut at index i is between beads[i-1] and beads[i])
   *   - segments: array of { start, end, thief }
   */
  function solveNecklace(beads, k = 2) {
    const validation = validateNecklace(beads, k);
    if (!validation.valid) {
      return { solvable: false, error: validation.error };
    }

    const L = beads.length;
    const C = validation.maxColorIndex;
    const activeColors = validation.numColors;
    const targets = validation.targets;
    const theoreticalMaxCuts = activeColors * (k - 1);

    // Prefix sums: prefix[i][c] = count of color c in beads[0..i-1]
    const prefix = Array.from({ length: L + 1 }, () => new Int32Array(C));
    for (let i = 0; i < L; i++) {
      const prev = prefix[i];
      const curr = prefix[i + 1];
      for (let c = 0; c < C; c++) curr[c] = prev[c];
      curr[beads[i]]++;
    }

    // Remaining counts needed per thief
    const rem = Array.from({ length: k }, () => Int32Array.from(targets));
    const remTotal = new Int32Array(k);
    const targetSum = targets.reduce((a, b) => a + b, 0);
    remTotal.fill(targetSum);

    // Iterative deepening over number of cuts from 0 up to theoreticalMaxCuts
    for (let maxCuts = 0; maxCuts <= theoreticalMaxCuts; maxCuts++) {
      const failedMemo = new Map();
      const chosenSegments = [];

      function encodeState(pos, lastThief, usedThieves) {
        // For k=2, rem[0] uniquely determines rem[1] given pos.
        // For k>2, include rem[0..k-2].
        let key = `${pos}|${lastThief}|${usedThieves}`;
        for (let t = 0; t < k - 1; t++) {
          key += '|' + rem[t].join(',');
        }
        return key;
      }

      function dfs(pos, cutsLeft, lastThief, usedThieves) {
        if (pos === L) {
          for (let t = 0; t < k; t++) {
            if (remTotal[t] !== 0) return false;
          }
          return true;
        }

        // Count how many thieves still need at least 1 bead
        let needyThieves = 0;
        for (let t = 0; t < k; t++) {
          if (remTotal[t] > 0) needyThieves++;
        }
        // Each remaining segment can serve at most 1 thief
        if (needyThieves > cutsLeft + 1) {
          return false;
        }

        const stateKey = encodeState(pos, lastThief, usedThieves);
        const prevFailedCuts = failedMemo.get(stateKey);
        if (prevFailedCuts !== undefined && prevFailedCuts >= cutsLeft) {
          return false;
        }

        // Try assigning the next segment [pos, nextPos) to thief t
        // Symmetry breaking: only allow up to usedThieves (the next unused thief)
        const maxThief = Math.min(k - 1, usedThieves);
        for (let t = 0; t <= maxThief; t++) {
          if (t === lastThief) continue; // adjacent segments to same thief need no cut
          if (remTotal[t] === 0) continue; // thief t already has all beads

          const rt = rem[t];
          const pStart = prefix[pos];

          // Find max feasible nextPos where for all c: prefix[nextPos][c] - pStart[c] <= rt[c]
          let maxFeasible = pos;
          for (let nextPos = pos + 1; nextPos <= L; nextPos++) {
            const pEnd = prefix[nextPos];
            let ok = true;
            for (let c = 0; c < C; c++) {
              if (pEnd[c] - pStart[c] > rt[c]) {
                ok = false;
                break;
              }
            }
            if (!ok) break;
            maxFeasible = nextPos;
          }

          // Try longer segments first (or shorter; longer reaches L faster)
          for (let nextPos = maxFeasible; nextPos >= pos + 1; nextPos--) {
            // If nextPos < L and cutsLeft === 0, we cannot make another cut!
            if (nextPos < L && cutsLeft === 0) continue;

            const pEnd = prefix[nextPos];
            let segLen = nextPos - pos;
            for (let c = 0; c < C; c++) {
              rt[c] -= (pEnd[c] - pStart[c]);
            }
            remTotal[t] -= segLen;
            chosenSegments.push({ start: pos, end: nextPos, thief: t });

            const nextUsed = t === usedThieves ? usedThieves + 1 : usedThieves;
            const nextCutsLeft = nextPos === L ? cutsLeft : cutsLeft - 1;

            if (dfs(nextPos, nextCutsLeft, t, nextUsed)) {
              return true;
            }

            chosenSegments.pop();
            remTotal[t] += segLen;
            for (let c = 0; c < C; c++) {
              rt[c] += (pEnd[c] - pStart[c]);
            }
          }
        }

        failedMemo.set(stateKey, cutsLeft);
        return false;
      }

      if (dfs(0, maxCuts, -1, 0)) {
        const cuts = [];
        for (let i = 0; i < chosenSegments.length - 1; i++) {
          cuts.push(chosenSegments[i].end);
        }
        return {
          solvable: true,
          cuts,
          segments: chosenSegments,
          minCuts: cuts.length,
          theoreticalMaxCuts,
          targets
        };
      }
    }

    return {
      solvable: false,
      error: 'No solution found within theoretical bound (unexpected for valid input).'
    };
  }

  /**
   * Given user-specified cut indices, checks if there exists a valid assignment
   * of the resulting segments to k thieves.
   *
   * @param {number[]} beads
   * @param {number[]} cuts - sorted unique integers in [1, beads.length - 1]
   * @param {number} k
   * @returns {object} { valid, segments, error }
   */
  function findAssignmentForCuts(beads, cuts, k = 2) {
    const validation = validateNecklace(beads, k);
    if (!validation.valid) {
      return { valid: false, error: validation.error };
    }

    const L = beads.length;
    const C = validation.maxColorIndex;
    const targets = validation.targets;

    const cleanCuts = [...new Set(cuts)]
      .filter((c) => Number.isInteger(c) && c > 0 && c < L)
      .sort((a, b) => a - b);

    const boundaries = [0, ...cleanCuts, L];
    const segCounts = [];
    for (let i = 0; i < boundaries.length - 1; i++) {
      const counts = new Int32Array(C);
      for (let j = boundaries[i]; j < boundaries[i + 1]; j++) {
        counts[beads[j]]++;
      }
      segCounts.push({ start: boundaries[i], end: boundaries[i + 1], counts });
    }

    const rem = Array.from({ length: k }, () => Int32Array.from(targets));
    const assignment = new Array(segCounts.length).fill(0);

    function assign(idx) {
      if (idx === segCounts.length) {
        for (let t = 0; t < k; t++) {
          for (let c = 0; c < C; c++) {
            if (rem[t][c] !== 0) return false;
          }
        }
        return true;
      }

      const sc = segCounts[idx].counts;
      for (let t = 0; t < k; t++) {
        let fits = true;
        for (let c = 0; c < C; c++) {
          if (sc[c] > rem[t][c]) {
            fits = false;
            break;
          }
        }
        if (!fits) continue;

        for (let c = 0; c < C; c++) rem[t][c] -= sc[c];
        assignment[idx] = t;
        if (assign(idx + 1)) return true;
        for (let c = 0; c < C; c++) rem[t][c] += sc[c];
      }
      return false;
    }

    if (assign(0)) {
      const segments = segCounts.map((s, idx) => ({
        start: s.start,
        end: s.end,
        thief: assignment[idx]
      }));
      return { valid: true, segments };
    }

    return { valid: false, segments: null };
  }

  /**
   * Evaluates a specific list of segments with assigned thieves.
   */
  function evaluateSegments(beads, segments, k = 2) {
    const validation = validateNecklace(beads, k);
    if (!validation.valid) {
      return { valid: false, error: validation.error };
    }

    const C = validation.maxColorIndex;
    const targets = validation.targets;
    const thiefCounts = Array.from({ length: k }, () => new Array(C).fill(0));

    for (const seg of segments) {
      for (let i = seg.start; i < seg.end; i++) {
        thiefCounts[seg.thief][beads[i]]++;
      }
    }

    let isFair = true;
    for (let t = 0; t < k; t++) {
      for (let c = 0; c < C; c++) {
        if (thiefCounts[t][c] !== targets[c]) {
          isFair = false;
          break;
        }
      }
      if (!isFair) break;
    }

    return {
      valid: true,
      isFair,
      thiefCounts,
      targets,
      counts: validation.counts,
      numColors: validation.numColors
    };
  }

  return {
    validateNecklace,
    solveNecklace,
    findAssignmentForCuts,
    evaluateSegments
  };
}));
