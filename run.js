// The forest run's rules, with no drawing, so they can be tested. z runs from 1 (far away) to 0.
"use strict";
(() => {
  const RUNNER = .05, SPEED = .2, JUMP = .9, GRACE = .25, PARTY = 4, FRUIT = 5;
  const fresh = () => ({ time:0, lane:1, drift:0, jumpedAt:-9, fruit:0, party:0, spawnIn:.5, spawned:0, things:[] });
  const airborne = s => s.time < s.jumpedAt + JUMP;
  const bend = time => Math.sin(time * .35); // the path curves left and right

  function steer(s, by) {
    s.lane = Math.max(0, Math.min(2, s.lane + by));
    s.drift = 0;
  }
  function jump(s) {
    if (airborne(s)) return false;
    s.jumpedAt = s.time;
    return true;
  }

  function tick(s, dt) {
    s.time += dt;
    if (s.party > 0) {
      if ((s.party -= dt) > 0) return [];
      s.party = 0; s.fruit = 0; s.spawnIn = .5;
      return ["again"];
    }
    // a bend nudges the runner outwards until it steers again
    s.drift = Math.max(-.3, Math.min(.3, s.drift - bend(s.time) * dt * .08));
    if ((s.spawnIn -= dt) <= 0) {
      // two fruit, then something to jump
      const kind = ++s.spawned % 3 ? "fruit" : Math.random() < .5 ? "log" : "puddle";
      s.things.push({ z:1, kind, lane:Math.random() * 3 | 0 });
      s.spawnIn = 1.8;
    }
    const events = [];
    for (const t of s.things) {
      t.z -= SPEED * dt;
      if (t.crossed === undefined && t.z <= RUNNER) { t.crossed = s.time; t.hit = t.lane === s.lane; }
      if (t.crossed === undefined || !t.hit || t.done) continue;
      if (t.kind === "fruit") { t.done = true; s.fruit++; events.push("fruit"); continue; }
      if (s.time < t.crossed + GRACE) continue; // a slightly late tap still counts
      t.done = true;
      events.push(s.jumpedAt + JUMP >= t.crossed - GRACE && s.jumpedAt <= t.crossed + GRACE ? "clear" : "bump");
    }
    s.things = s.things.filter(t => t.z > -.1 && !(t.done && t.kind === "fruit"));
    if (s.fruit >= FRUIT) { s.party = PARTY; s.things = []; events.push("picnic"); }
    return events;
  }

  // A lane changes only when the lean moves to a new zone, as in the taxi.
  const laneFromTilt = (lean, zone) => lean < -10 ? 0 : lean > 10 ? 2 : Math.abs(lean) < 6 ? 1 : zone;

  const api = { RUNNER, SPEED, JUMP, PARTY, FRUIT, fresh, steer, jump, tick, airborne, bend, laneFromTilt };
  if (typeof module !== "undefined") module.exports = api; else window.Run = api;
})();
