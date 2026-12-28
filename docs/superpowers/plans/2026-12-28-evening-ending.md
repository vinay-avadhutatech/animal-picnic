# Evening Ending Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A long session winds down into a bedtime screen in every game.

**Architecture:** `evening.js` holds a pure clock (tested with Node) and the DOM layer (tint, bedtime overlay). Games only call `Evening.roundEnd()` and ask `Evening.dusk()`.

**Tech Stack:** Plain browser JavaScript, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-28-evening-ending-design.md`

## Global Constraints
- Dusk 12 min, bedtime 15 min at a round end, 18 min at the latest; night 60 min; a 60 min break resets.
- Tap only, no failing, no reading. No build step. Raise the cache in `sw.js`.
- Commit and push only when the user asks.

## Review Focus
- Blocked or corrupted storage: the game still plays.
- Phone clock moved backwards: the night is never longer than 60 minutes from then.
- App suspended for a long time: the gap is not counted as play.
- Reload during bedtime: bedtime is still there.
- Moving between `index.html` and `road.html`: one shared count.

### Task 1: Clock
**Files:** Create `evening.js`, `tests/evening.test.js`
**Produces:** `advance(state|null, now) -> state`, `roundEnded(state, now) -> state`, `phase(state) -> "day"|"dusk"|"night"`, `duskAmount(state) -> 0..1`. State: `{ played, seen, night, tucked }` (ms; `night` is the bedtime start, 0 if none).
- [ ] Write tests for the constraint values and the first three Review Focus lines; see them fail.
- [ ] Implement; `node --test tests/` passes.

### Task 2: Screen
**Files:** Modify `evening.js`
**Produces:** global `Evening = { dusk(), asleep(), roundEnd(), soft() }`
- [ ] Ticks once a second while visible, saves to `localStorage` key `picnic-evening`.
- [ ] Tint with `pointer-events:none`; overlay with three tuck-in buttons, then moon; corners TL, TR, BR, BL within 5 s wake it.

### Task 3: Games
**Files:** Modify `index.html`, `paint.js`, `makeover.js`, `cooking.js`, `sorter.js`, `road.html`, `sw.js`, `README.md`
- [ ] `yay`, `burst`, `sparkle`, road cheer and stars go soft in dusk.
- [ ] `roundEnd()`: animal fed, picture finished, next girl and mirror, dish eaten, jars sorted, road party end.
- [ ] Road pauses while asleep. `sw.js` to `picnic-v12` with `evening.js`.
- [ ] Verify in a browser: dusk, bedtime from a round end, tuck-in, reload, wake, road, no console errors.
