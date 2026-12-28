const test = require("node:test");
const assert = require("node:assert");
const { score, want, pattern, restore } = require("../think.js");

const run = (progress, ...results) => results.reduce((p, r) => score(p, r, 2), progress);
const start = () => restore(null);

test("three right in a row is a step harder", () => {
  assert.equal(run(start(), "right", "right").level, 0);
  assert.equal(run(start(), "right", "right", "right").level, 1);
});

test("two misses are a step easier, never below the first", () => {
  assert.equal(run({ ...start(), level:2 }, "miss", "miss").level, 1);
  assert.equal(run(start(), "miss", "miss").level, 0);
});

test("the top level is the limit", () => {
  assert.equal(run({ ...start(), level:2 }, "right", "right", "right").level, 2);
});

test("a hinted round counts neither way", () => {
  assert.equal(run(start(), "right", "right", "hinted", "right").level, 1);
});

test("junk in storage starts at the first level", () => {
  for (const bad of [null, "x", 5, {}, { level:"9" }, { level:99, right:0, miss:0 }, { level:-1, right:0, miss:0 }])
    assert.equal(restore(bad).level, 0);
  assert.equal(restore({ level:2, right:1, miss:0 }).level, 2);
});

test("how many is asked for, by level", () => {
  for (const [level, low, high] of [[0,1,3], [1,1,3], [2,2,5]]) {
    assert.equal(want(level, () => 0), low);
    assert.equal(want(level, () => .999), high);
  }
});

test("patterns repeat and the answer is always offered once", () => {
  const shapes = [[1,0,1,0], [1,1,0,0], [1,2,0]];
  for (let level = 0; level < 3; level++) for (let n = 0; n < 200; n++) {
    const { row, answer, choices } = pattern(level, Math.random);
    const full = [...row, answer], period = level === 0 ? 2 : level === 1 ? 4 : 3;
    for (let i = period; i < full.length; i++) assert.equal(full[i], full[i - period]);
    assert.equal(new Set(full).size, level === 2 ? 3 : 2);
    assert.equal(choices.length, level === 2 ? 3 : 2);
    assert.equal(choices.filter(x => x === answer).length, 1);
    assert.ok(full.length >= period + 2 && full.length <= 7);
  }
});
