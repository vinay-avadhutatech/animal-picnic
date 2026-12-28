const test = require("node:test");
const assert = require("node:assert");
const { mud, wash } = require("../squirt.js");

test("five patches, all on the animal and apart enough to see", () => {
  for (let n = 0; n < 200; n++) {
    const patches = mud(Math.random);
    assert.equal(patches.length, 5);
    for (const { x, y } of patches) assert.ok(x >= 70 && x <= 230 && y >= 100 && y <= 250);
    for (const a of patches) for (const b of patches)
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 30);
  }
});

test("water near a patch washes it off", () => {
  assert.deepEqual(wash([{ x:100, y:100 }], 140, 130), []);
});

test("a miss washes nothing", () => {
  assert.equal(wash([{ x:100, y:100 }], 100, 200).length, 1);
});
