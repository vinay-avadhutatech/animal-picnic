// Winds a long session down: dusk falls, then the animals are tucked in for the night.
"use strict";
(() => {
  const MIN = 60000, DUSK = 12 * MIN, BEDTIME = 15 * MIN, LATEST = 18 * MIN, REST = 60 * MIN;

  const fresh = now => ({ played:0, seen:now, night:0, tucked:[] });
  const valid = s => !!s && [s.played, s.seen, s.night].every(Number.isFinite) && Array.isArray(s.tucked);

  // Called about once a second while the game is on screen.
  function advance(state, now) {
    if (!valid(state)) return fresh(now);
    // a clock set backwards must not stretch the night
    const night = Math.min(state.night, now), gap = Math.max(0, now - state.seen);
    if (night ? now - night >= REST : gap >= REST) return fresh(now);
    const played = state.played + Math.min(gap, 2000); // a longer gap was not play
    return { ...state, played, seen:now, night: night || (played >= LATEST ? now : 0) };
  }
  const roundEnded = (state, now) => !state.night && state.played >= BEDTIME ? { ...state, night:now } : state;
  const phase = state => state.night ? "night" : state.played >= DUSK ? "dusk" : "day";
  const duskAmount = state => state.night ? 1 : Math.min(1, Math.max(0, (state.played - DUSK) / (BEDTIME - DUSK)));

  if (typeof document === "undefined") { // the tests
    module.exports = { advance, roundEnded, phase, duskAmount };
    return;
  }

  const KEY = "picnic-evening";
  const load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); return valid(s) ? s : null; }
    catch { return null; }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  let state = advance(load(), Date.now()), showAt = 0, corners = [];

  const css = document.createElement("style");
  css.textContent = `
    #dusk { position:fixed; inset:0; z-index:50; pointer-events:none; opacity:0; transition:opacity 1s;
            background:linear-gradient(#5b4a9e, #e8884a); mix-blend-mode:multiply; }
    #bedtime { position:fixed; inset:0; z-index:100; display:flex; flex-direction:column; align-items:center;
               justify-content:center; gap:8vh; touch-action:none;
               background:linear-gradient(#0f1840, #34306b); }
    #bedtime .moon { font-size:min(28vw, 22vh); animation:breathe 6s ease-in-out infinite; }
    #bedtime .beds { display:flex; gap:4vw; }
    #bedtime .bed { position:relative; width:28vw; max-width:150px; aspect-ratio:1; border:0; background:none;
                    font-size:min(20vw, 100px); line-height:1; touch-action:none; }
    #bedtime .bed::after { content:""; position:absolute; left:4%; right:4%; bottom:0; height:38%;
                    border-radius:40% 40% 18% 18%; background:#7f8fe0; border-top:8px solid #fff;
                    transform:translateY(90%); opacity:0; transition:transform 1.2s, opacity .6s; }
    #bedtime .bed.tucked { animation:breathe 4s ease-in-out infinite; }
    #bedtime .bed.tucked::after { transform:none; opacity:1; }
    #bedtime .bed.tucked::before { content:"💤"; position:absolute; right:0; top:-30%; font-size:.4em; }
    @keyframes breathe { 50% { transform:scale(1.05); } }`;
  document.head.append(css);

  const tint = document.createElement("div");
  tint.id = "dusk";
  document.body.append(tint);
  let bedtime = null;

  // A quiet two-note hush, used in place of cheering. wake() and audio belong to the page.
  function soft() {
    if (typeof audio === "undefined" || !audio) return;
    [392, 330].forEach((f, i) => {
      const t = audio.currentTime + i * .35, o = audio.createOscillator(), v = audio.createGain();
      o.frequency.value = f;
      v.gain.setValueAtTime(.0001, t);
      v.gain.exponentialRampToValueAtTime(.08, t + .1);
      v.gain.exponentialRampToValueAtTime(.0001, t + .6);
      o.connect(v).connect(audio.destination);
      o.start(t); o.stop(t + .65);
    });
  }

  function tuck(bed, i) {
    if (state.tucked.includes(i)) return;
    state.tucked.push(i);
    bed.classList.add("tucked");
    soft(); save();
  }

  // For a grown-up: the four corners, clockwise from top left, within 5 seconds.
  function corner(ev) {
    const near = 90, left = ev.clientX < near, right = ev.clientX > innerWidth - near;
    const top = ev.clientY < near, bottom = ev.clientY > innerHeight - near;
    const at = top && left ? 0 : top && right ? 1 : bottom && right ? 2 : bottom && left ? 3 : -1;
    if (at < 0) return;
    corners = corners.filter(c => ev.timeStamp - c.time < 5000);
    if (at !== corners.length) corners = [];
    if (at === corners.length) corners.push({ time:ev.timeStamp });
    if (corners.length < 4) return;
    corners = [];
    state = fresh(Date.now());
    save(); render();
  }

  function openBedtime() {
    window.speechSynthesis?.cancel();
    bedtime = document.createElement("div");
    bedtime.id = "bedtime";
    bedtime.innerHTML = `<div class="moon">🌙</div><div class="beds"></div>`;
    ["🐰", "🐶", "🐸"].forEach((face, i) => {
      const bed = document.createElement("button");
      bed.className = state.tucked.includes(i) ? "bed tucked" : "bed";
      bed.setAttribute("aria-label", "tuck in");
      bed.textContent = face;
      bed.addEventListener("pointerdown", () => tuck(bed, i));
      bedtime.lastChild.append(bed);
    });
    bedtime.addEventListener("pointerdown", ev => { wake(); corner(ev); });
    bedtime.addEventListener("pointerup", () => wake());
    document.body.append(bedtime);
  }

  function render() {
    tint.style.opacity = duskAmount(state) * .4;
    if (!state.night) { bedtime?.remove(); bedtime = null; }
    else if (!bedtime && Date.now() >= showAt) openBedtime();
  }

  function tick() {
    if (document.visibilityState !== "visible") return;
    state = advance(load() || state, Date.now());
    save(); render();
  }
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", tick);
  save(); render();

  window.Evening = {
    dusk: () => phase(state) !== "day",
    asleep: () => !!bedtime,
    soft,
    roundEnd() {
      const next = roundEnded(state, Date.now());
      if (next === state) return;
      state = next;
      showAt = Date.now() + 3000; // let the finished round be seen
      save();
    }
  };
})();
