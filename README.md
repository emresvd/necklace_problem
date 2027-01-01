# The Stolen Necklace Problem — Interactive Solver

An interactive web application and JavaScript solver for the **Stolen Necklace Problem** (Necklace Splitting Problem).

## Overview

Given an open necklace of beads with **n** distinct bead types (colors), where the count of each bead type is divisible by **k** thieves, the **Alon / Goldberg–West theorem** guarantees that the necklace can always be divided fairly among all **k** thieves using at most **n(k − 1)** cuts so that every thief receives the exact same count of every bead type.

This project provides:
- An **interactive browser playground** (`index.html`, `app.js`, `styles.css`) to experiment with cuts, thief assignments, presets, and custom necklaces.
- A **standalone UMD solver** (`solver.js`) that finds the minimum-cut fair partition using iterative deepening depth-first search with memoization.
- A **Node.js test suite** (`solver.test.js`) verifying correctness and theoretical bounds.

## Features

- **Configurable parameters**:
  - **Thieves (`k`)**: 2 or 3 thieves.
  - **Bead Types (`n`)**: 2 to 6 bead types (A–F: Ruby, Sapphire, Emerald, Amber, Amethyst, Turquoise).
  - **Total Beads**: Adjustable in multiples of `k` (up to 60 beads).
- **Presets**:
  - **Random Fair**: Shuffled necklace with valid counts divisible by `k`.
  - **Hardest Case**: Grouped color blocks (`AAA...BBB...CCC...`) that require the full `n(k − 1)` cuts.
  - **Symmetric (1 Cut)**: Structured necklace solvable in `k − 1` cuts (1 cut for `k = 2`).
- **Custom Necklace Builder**: Add or remove sets of `k` beads per color while preserving divisibility by `k`, or shuffle existing beads.
- **Interactive Mode & Optimal Solver**:
  - Click between any two beads to place or remove a cut.
  - Click a segment's thief badge to cycle its assigned thief.
  - **Auto-Assign Segments**: Automatically assigns your current segments to thieves if a fair assignment exists.
  - **Solve Optimal**: Computes and displays a fair split using the minimum possible number of cuts.
- **Live Loot Breakdown**: Displays each thief's current bead counts against the fair target and tracks cuts used vs. the `n(k − 1)` theorem bound.
- **Theory Panel**: Expandable **How the Theorem Works** section summarizing the Alon / Goldberg–West guarantee, worst-case construction, and Borsuk–Ulam / Ham Sandwich topological intuition.

## Getting Started

No build step or external dependencies are required.

### Run the Web App

Open `index.html` directly in a modern web browser, or serve the directory with any static file server (for example, `npx serve .` or `python -m http.server`).

### Run the Tests

Requires [Node.js](https://nodejs.org/):

```bash
node solver.test.js
```

## Project Structure

- `index.html` — Page layout, controls, interactive strand stage, theory panel, and loot breakdown.
- `styles.css` — Application styling and bead/thief visual themes.
- `app.js` — UI state management, presets, custom builder, and DOM rendering.
- `solver.js` — Core algorithm (`NecklaceSolver` in browsers, CommonJS export in Node.js):
  - `validateNecklace(beads, k)` — Validates input and computes per-color targets.
  - `solveNecklace(beads, k)` — Finds a minimum-cut fair partition within `n(k − 1)` cuts.
  - `findAssignmentForCuts(beads, cuts, k)` — Checks if user-placed cuts admit a fair assignment to `k` thieves.
  - `evaluateSegments(beads, segments, k)` — Evaluates bead counts and fairness for a given segmentation.
- `solver.test.js` — Unit and randomized stress tests for `solver.js`.
