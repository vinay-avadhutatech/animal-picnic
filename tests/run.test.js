const test = require("node:test");
const assert = require("node:assert");
const Run = require("../run.js");

// A run with one thing just ahead of the runner and no new ones arriving.
const facing = (kind, lane = 1) => ({ ...Run.fresh(), spawnIn: 1e9, things: [{ z: .25, lane, kind }] });
const REACH = (.25 - Run.RUNNER) / Run.SPEED; // seconds until it arrives
function play(state, seconds, jumps = []) {
  const events = [];
  for (let t = 0; t < seconds; t += .01) {
    if (jumps.length && t >= jumps[0]) { jumps.shift(); Run.jump(state); }
    events.push(...Run.tick(state, .01));
  }
  return events;
}

test("fruit counts in the runner's lane only", () => {
  const mine = facing("fruit"), other = facing("fruit", 0);
  assert.deepEqual(play(mine, 2), ["fruit"]);
  assert.equal(mine.fruit, 1);
  assert.deepEqual(play(other, 2), []);
});

test("running into a log bumps, and nothing is lost", () => {
  const s = facing("log"); s.fruit = 3;
  assert.deepEqual(play(s, 2), ["bump"]);
  assert.equal(s.fruit, 3);
});

test("jumping as it arrives clears it", () => {
  assert.deepEqual(play(facing("log"), 3, [REACH - .3]), ["clear"]);
});

test("a tap a little early or late still clears it", () => {
  assert.deepEqual(play(facing("puddle"), 3, [REACH - Run.JUMP - .2]), ["clear"]);
  assert.deepEqual(play(facing("puddle"), 3, [REACH + .2]), ["clear"]);
});

test("a tap far too early does not", () => {
  const s = facing("log"); s.things[0].z = .45; // arrives a second later
  assert.deepEqual(play(s, 4, [REACH + 1 - Run.JUMP - .5]), ["bump"]);
});

test("steering round an obstacle avoids it", () => {
  const s = facing("log"); Run.steer(s, -1);
  assert.deepEqual(play(s, 2), []);
});

test("steering stays on the path", () => {
  const s = Run.fresh();
  Run.steer(s, -1); Run.steer(s, -1); Run.steer(s, -1);
  assert.equal(s.lane, 0);
  Run.steer(s, 1); Run.steer(s, 1); Run.steer(s, 1);
  assert.equal(s.lane, 2);
});

test("the fifth fruit reaches a picnic, then a new run starts", () => {
  const s = facing("fruit"); s.fruit = 4;
  assert.deepEqual(play(s, REACH + .1), ["fruit", "picnic"]);
  assert.deepEqual(play(s, Run.PARTY + .1), ["again"]);
  assert.equal(s.fruit, 0);
});

test("left alone, the path always offers fruit enough for a picnic", () => {
  const s = Run.fresh(), kinds = [];
  for (let t = 0; t < 20; t += .05) {
    Run.tick(s, .05);
    for (const thing of s.things) if (!thing.seen) { thing.seen = true; kinds.push(thing.kind); }
  }
  assert.ok(kinds.filter(k => k === "fruit").length >= 5);
  assert.ok(kinds.some(k => k !== "fruit"));
});

test("tilting changes lane, small wobbles do not", () => {
  assert.equal(Run.laneFromTilt(-15, 1), 0);
  assert.equal(Run.laneFromTilt(15, 1), 2);
  assert.equal(Run.laneFromTilt(3, 2), 1);
  assert.equal(Run.laneFromTilt(8, 2), 2);
});
