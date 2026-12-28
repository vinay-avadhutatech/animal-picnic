# Thinking Games Implementation Plan

**Goal:** Counting and pattern games behind one start-screen button.
**Architecture:** `think.js` holds the rules (tested with Node) and the screen, loaded by `index.html`.
**Tech Stack:** Plain browser JavaScript, `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-28-thinking-games-design.md`

## Global Constraints
Tap or drag, no failing, no reading, no build step. Raise the cache in `sw.js`. Push only when asked.

## Review Focus
- Blocked or corrupted storage: play starts at the first level.
- Fast repeated taps after a round is won: one win.
- Leaving mid-round: nothing fires later.
- A dropped item that misses the target goes back.
- Nine start-screen buttons fit a small phone.

### Task 1: Rules and screen
**Files:** Create `think.js`, `tests/think.test.js`; modify `index.html`, `sw.js`, `README.md`, `CLAUDE.md`
**Produces:** `score(progress, "right"|"miss"|"hinted", top)`, `want(level, random)`, `pattern(level, random) -> {row, answer, choices}`.
- [ ] Tests first, see them fail, implement, see them pass.
- [ ] Screen; start screen three by three; `picnic-v15`.
- [ ] Play both in a browser at small-iPhone size.
