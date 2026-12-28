# Water squirt and forest runner

## Why
Two new kinds of play for a 3 year old: aiming (squirt) and running with steering and jumping (runner).

## Goals and limits
- Goals: each game is understood without reading; every tap does something.
- Non-goals: scores, unlocks, streaks, sharp corner turns, a side-view runner.
- Anti-goals: losing, restarting or waiting after a mistake; anything that looks like a gun; copies of Chrome's dino game or Temple Run (name, art, sound).
- Constraints: the rules in CLAUDE.md (static, no build step, no libraries, works offline, public repo, cache version raised).

## Approaches
- One runner, seen from behind: tilt or tap to steer, tap to jump. **Picked**: one thing to learn.
- Two runners (also a side-view hopper): easier first step, but largely the same play twice.
- Shooting: a water squirt that washes muddy animals, instead of a gun. Balloons or targets were the fallback if real shooting was wanted.

## Start screen
Eight choices must fit a small iPhone held upright without scrolling: two columns, four rows, smaller buttons.

## 1. Water squirt (build first)
- A screen inside the main page, like the colour sorter, using the existing animal drawings and recordings.
- An animal appears with 5 mud patches. A tap anywhere sends an arc of water from a hose at the bottom to that spot.
- A patch near the spot washes off (generous radius). A miss just splashes; a tap on the animal makes it giggle.
- All clean: the animal celebrates with its sound, then the next one arrives.
- After 7 seconds without a tap, one patch wiggles to show where to aim.
- Tap only. Home takes two taps, as elsewhere. A finished animal counts as a finished round for bedtime.

## 2. Forest runner
- Its own page, like the taxi, held **upright**.
- An animal runs away from the viewer down a three-lane forest path that bends left and right.
- **Steer:** tilt the phone, or tap an arrow button in either bottom corner.
- **Jump:** tap anywhere else.
- **Things on the path:** fruit to run into, and logs and puddles, each in one lane, to jump or go round.
- **Bump:** tumble, giggle, up again within a second. Nothing is lost.
- **Jump timing:** generous; a tap a little early or late still clears it.
- **Bends:** they drift the runner gently towards the outside; steering brings it back. Ignoring them does no harm.
- **Round:** 5 fruit reaches a picnic, a short celebration, then another animal runs. That counts as a finished round for bedtime.
- At bedtime the runner stops, and dusk quietens the celebration, as in the taxi.
- Tilt permission on iPhone is asked at the first tap, as in the taxi. If refused or silent, the arrows still work.

## Details settled on review
- Both games use the existing animals, in shuffled order, never the same one twice in a row.
- Tilting can make the phone rotate its screen. The runner keeps drawing upright relative to the phone, as the taxi does for landscape.
- Fruit counts when the runner passes through it, running or jumping.
- The runner's home button is at the top and takes two taps, returning to the start screen.

## Left to the builder
Art for path, obstacles and hose; speeds, spacing and hit sizes; sounds (generated or existing); file layout.

## How we check it
Logic that can be tested without a screen (washing, jump clearing, round end) gets tests like the bedtime ones. Both games are played in a browser at iPhone size. Tilt is checked by a grown-up on the real phone.
