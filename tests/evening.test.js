const test = require("node:test");
const assert = require("node:assert");
const { advance, roundEnded, phase, duskAmount } = require("../evening.js");

const MIN = 60000, T = 1e12;
// Play for some minutes, one tick a second.
function play(state, minutes, from) {
  let now = from;
  for (let i = 0; i < minutes * 60; i++) state = advance(state, now += 1000);
  return [state, now];
}
const fresh = () => advance(null, T);

test("day, then dusk from 12 minutes, deepening to 15", () => {
  let [s, now] = play(fresh(), 11.9, T);
  assert.equal(phase(s), "day");
  assert.equal(duskAmount(s), 0);
  [s, now] = play(s, 1.6, now);
  assert.equal(phase(s), "dusk");
  assert.ok(duskAmount(s) > 0.4 && duskAmount(s) < 0.6);
});

test("a round end before 15 minutes changes nothing", () => {
  let [s, now] = play(fresh(), 14, T);
  assert.equal(roundEnded(s, now).night, 0);
});

test("after 15 minutes, bedtime waits for the round to end", () => {
  let [s, now] = play(fresh(), 16, T);
  assert.equal(phase(s), "dusk");
  assert.equal(phase(roundEnded(s, now)), "night");
});

test("bedtime starts at 18 minutes without a round end", () => {
  const [s] = play(fresh(), 18, T);
  assert.equal(phase(s), "night");
});

test("night lasts 60 minutes, then a fresh session", () => {
  const [s, now] = play(fresh(), 18, T);
  assert.equal(phase(advance(s, s.night + 59 * MIN)), "night");
  const morning = advance(s, s.night + 60 * MIN);
  assert.equal(phase(morning), "day");
  assert.equal(morning.played, 0);
});

test("a 60 minute break resets the count", () => {
  const [s, now] = play(fresh(), 10, T);
  assert.equal(advance(s, now + 60 * MIN).played, 0);
});

test("time away is not counted as play", () => {
  const [s, now] = play(fresh(), 10, T);
  assert.ok(advance(s, now + 30 * MIN).played <= s.played + 2000);
});

test("corrupted saved state starts fresh", () => {
  for (const bad of [undefined, "junk", 5, {}, { played: "x", seen: T, night: 0, tucked: [] }])
    assert.equal(advance(bad, T).played, 0);
});

test("a clock moved backwards never lengthens the night past 60 minutes", () => {
  const [s] = play(fresh(), 18, T);
  const back = advance(s, T - 24 * 60 * MIN);
  assert.equal(phase(advance(back, T - 24 * 60 * MIN + 60 * MIN)), "day");
});
