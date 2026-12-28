# Water Squirt and Forest Runner Implementation Plan

**Goal:** Two no-fail games for the start screen.

**Architecture:** Each game has a pure core tested with Node. The squirt is an overlay script in `index.html` like the sorter; the runner is its own page like the taxi.

**Tech Stack:** Plain browser JavaScript, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-28-squirt-and-runner-design.md`

## Global Constraints
- Tap only (tilt optional), no failing, no reading, no libraries, no build step, works offline, no personal details.
- Raise the cache in `sw.js`. Push only when the user asks.

## Review Focus
- Double or rapid taps while an animal is finishing: one finish, one next animal.
- Leaving mid-animation: nothing from the old game fires later.
- Tilt refused or silent: arrows still steer.
- Phone auto-rotates while tilting: the runner stays upright to the phone.
- Small phone: all eight start-screen buttons fit.

### Task 1: Water squirt
**Files:** Create `squirt.js`, `tests/squirt.test.js`; modify `index.html`
**Produces:** `mud(random) -> [{x,y}] x5` in a 300x300 box; `wash(patches, x, y) -> patches left` (reach 55).
- [ ] Tests: five patches on the animal; a tap on a patch removes it; a far tap removes nothing. See them fail, implement.
- [ ] Screen: hose, water arc, giggle, all-clean finish, 7 s wiggle, two-tap home, `Evening.roundEnd()`.
- [ ] Start screen: two columns, four rows.

### Task 2: Forest runner
**Files:** Create `run.js`, `runner.html`, `tests/run.test.js`; modify `paint.js`
**Produces:** `fresh()`, `steer(s, -1|1)`, `jump(s)`, `tick(s, dt) -> events` (`fruit`, `bump`, `clear`, `picnic`, `again`), `laneFromTilt(lean, zone) -> 0|1|2`.
- [ ] Tests: fruit counts in its lane only, 5 reach a picnic; obstacle bumps, jump clears it up to 0.25 s early or late; nothing lost on a bump; steer stays in lanes; tilt zones. See them fail, implement.
- [ ] Page: path with bends, back view of the animal, arrows, two-tap home, tilt permission at first tap, pause at bedtime, soft cheer at dusk.

### Task 3: Offline and check
**Files:** Modify `sw.js`, `README.md`
- [ ] `picnic-v13` with `squirt.js`, `run.js`, `runner.html`. `node --test tests/` passes.
- [ ] Play both in a browser at iPhone size; no console errors.
