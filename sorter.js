"use strict";
// Colour sorting screen: pour each bottle's top colour into the jar of the same colour.
// Drag a bottle onto a jar, or tap the bottle and then the jar. Uses index.html's helpers; load after cooking.js.
(() => {
  const COLOURS = { red:"#e8453c", blue:"#3f8fe0", yellow:"#ffd93b", green:"#5cc04f", purple:"#9b5de5" };
  // Each jar's colour is fixed, so there are no dead ends: every bottle can always be emptied.
  const ROUNDS = [
    { colours:2, bottles:2, layers:2 },
    { colours:3, bottles:2, layers:2 },
    { colours:3, bottles:3, layers:2 },
    { colours:3, bottles:3, layers:3 },
    { colours:4, bottles:3, layers:3 }
  ];

  const css = document.createElement("style");
  css.textContent = `
    #sorter { position:fixed; inset:0; z-index:5; display:none; flex-direction:column; justify-content:space-between;
              background:linear-gradient(#e8f6ff 0 80%, #d9a066 80%); overflow:hidden;
              padding:calc(env(safe-area-inset-top) + 96px) 6px calc(env(safe-area-inset-bottom) + 4vh); }
    #sorter.on { display:flex; }
    #bottles, #jars { display:flex; justify-content:space-evenly; align-items:flex-end; }
    #sorter .bottle, #sorter .jar { flex:none; max-width:none; aspect-ratio:auto; display:block; }
    #sorter .bottle { width:min(23vw, 13vh); height:min(52vw, 29vh); transition:translate .2s, opacity .4s; }
    #sorter .bottle.picked { translate:0 -26px; filter:drop-shadow(0 0 10px #ffb300); }
    #sorter .bottle.empty { opacity:0; pointer-events:none; }
    #sorter .bottle.dragging { z-index:3; }
    #sorter .neck { position:absolute; top:0; left:30%; width:40%; height:22%; border:5px solid #7d93a6; border-bottom:0;
                    border-radius:10px 10px 0 0; background:#fff; }
    #sorter .glass { position:absolute; left:0; right:0; bottom:0; display:flex; flex-direction:column-reverse; overflow:hidden; }
    #sorter .bottle .glass { top:20%; border:5px solid #7d93a6; border-radius:28px 28px 18px 18px; background:#fff; }
    #sorter .layer { flex:none; width:100%; transition:height .6s linear; }
    #sorter .jar { width:min(22vw, 15vh); height:min(36vw, 24vh); }
    #sorter .jar .glass { top:14px; border:6px solid var(--c); border-top-width:3px; border-radius:14px 14px 30px 30px;
                          background:color-mix(in srgb, var(--c) 18%, #fff); }
    #sorter .rim { position:absolute; top:0; left:6%; right:6%; height:16px; border-radius:8px; background:var(--c); }
    #sorter .jar svg { inset:auto; left:10%; top:32%; width:80%; height:40%; z-index:1; }
    #sorter .jar.near { scale:1.15; }
    #sorter .jar.yes { animation:hop .45s 2; }
    #sorter .jar.no { animation:shake .22s 4; }
    #sorter .jar.wanted { animation:hop .5s 3; filter:drop-shadow(0 0 14px var(--c)) drop-shadow(0 0 6px #fff); }
    #sorter .mark { position:absolute; top:-58px; left:0; right:0; font-size:46px; text-align:center; pointer-events:none; }
    #stream { position:absolute; width:14px; border-radius:7px; z-index:2; pointer-events:none; }
  `;
  document.head.append(css);

  const screen = document.createElement("div");
  screen.id = "sorter";
  screen.innerHTML = `<div id="bottles"></div><div id="jars"></div>`;
  const bottleRow = screen.querySelector("#bottles"), jarRow = screen.querySelector("#jars");

  // The same recorded colour words as the painting screen.
  const words = {};
  for (const name of Object.keys(COLOURS)) fetch(`sounds/colours/${name}.mp3`)
    .then(r => r.arrayBuffer())
    .then(data => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
    .then(buffer => words[name] = buffer)
    .catch(() => {});
  let speaking;
  function say(name) {
    if (speaking) speaking.stop();
    speaking = null;
    if (!words[name]) return pop();
    speaking = audio.createBufferSource();
    speaking.buffer = words[name];
    speaking.connect(audio.destination);
    speaking.start();
  }

  // run changes on leaving or starting a round, which abandons any animation still going.
  let round = 0, run = 0, busy = false, picked = null, drag = null, bottles = [], jars = [], idle;

  const top = bottle => bottle.layers[bottle.layers.length - 1];

  // Random bottles where neighbouring layers differ and every jar colour appears.
  function mix({ colours, bottles:count, layers }) {
    const chosen = shuffle(Object.keys(COLOURS)).slice(0, colours);
    let filled;
    do filled = Array.from({ length:count }, () => {
      const bottle = [];
      while (bottle.length < layers) bottle.push(shuffle(chosen.filter(n => n !== bottle[bottle.length - 1]))[0]);
      return bottle;
    });
    while (chosen.some(name => !filled.flat().includes(name)));
    return { chosen, filled };
  }

  const FACES = {
    calm: p("M30 30 Q50 42 70 30","none",INK,5),
    happy: p("M26 26 Q50 58 74 26 Z","#7a2233",INK,4),
    no: p("M32 40 Q50 24 68 40","none",INK,5)
  };
  const face2 = (jar, mood) => jar.face.innerHTML = c(32,12,6,INK) + c(68,12,6,INK) + FACES[mood];

  function makeBottle(colours, layers) {
    const button = document.createElement("button");
    button.className = "bottle";
    button.innerHTML = `<span class="neck"></span><span class="glass"></span>`;
    const bottle = { button, layers:colours, parts:colours.map(name => {
      const part = document.createElement("span");
      part.className = "layer";
      part.style.background = COLOURS[name];
      part.style.height = 100 / layers + "%";
      button.lastChild.append(part);
      return part;
    }) };
    label(bottle);
    button.addEventListener("pointerdown", ev => grab(bottle, ev));
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", drop);
    button.addEventListener("pointercancel", cancel);
    bottleRow.append(button);
    return bottle;
  }
  const label = bottle => bottle.button.setAttribute("aria-label", bottle.layers.length ? top(bottle) + " bottle" : "empty bottle");

  function makeJar(name, holds) {
    const button = document.createElement("button");
    button.className = "jar";
    button.style.setProperty("--c", COLOURS[name]);
    button.setAttribute("aria-label", name + " jar");
    button.innerHTML = `<span class="rim"></span><span class="glass"></span><svg viewBox="0 0 100 60"></svg><span class="mark"></span>`;
    const jar = { name, holds, got:0, button, glass:button.querySelector(".glass"),
                  face:button.querySelector("svg"), mark:button.querySelector(".mark") };
    face2(jar, "calm");
    button.addEventListener("pointerdown", () => {
      wake();
      if (busy || drag) return;
      if (picked) return pour(picked, jar);
      say(name);
      restart(button, "yes");
    });
    button.addEventListener("pointerup", wake);
    jarRow.append(button);
    return jar;
  }

  function restart(node, cls) {
    node.classList.remove("yes", "no", "wanted");
    node.getBoundingClientRect();
    node.classList.add(cls);
  }

  // If nothing happens for a while, lift a bottle and show where it goes.
  function nudge() {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (busy || drag) return nudge();
      const bottle = picked || bottles.find(b => b.layers.length);
      if (!bottle) return;
      bottle.button.animate([{ translate:"0 0" }, { translate:"0 -30px" }, { translate:"0 0" }], { duration:700, iterations:2 });
      restart(jars.find(j => j.name === top(bottle)).button, "wanted");
      nudge();
    }, 7000);
  }

  function pick(bottle) {
    picked = bottle;
    for (const b of bottles) b.button.classList.toggle("picked", b === bottle);
  }

  function grab(bottle, ev) {
    wake();
    if (busy || drag) return; // a second finger does nothing
    nudge();
    bottle.button.setPointerCapture(ev.pointerId);
    drag = { bottle, id:ev.pointerId, x:ev.clientX, y:ev.clientY, moved:false, jar:null };
  }
  // The nearest jar to the finger, if it is reasonably close.
  function jarAt(x, y) {
    let best = null, least = Infinity;
    for (const jar of jars) {
      const box = jar.button.getBoundingClientRect();
      const dx = Math.max(box.left - x, 0, x - box.right), dy = Math.max(box.top - y, 0, y - box.bottom);
      const far = Math.hypot(dx, dy) + Math.abs(x - (box.left + box.width / 2)) / 100;
      if (far < least) { least = far; best = jar; }
    }
    return least < 90 ? best : null;
  }
  function move(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 14) return; // a wobbly tap is still a tap
      drag.moved = true;
      pick(null);
      say(top(drag.bottle));
      drag.bottle.button.classList.add("dragging");
    }
    drag.bottle.button.style.transform = `translate(${dx}px,${dy}px)`;
    drag.jar = jarAt(ev.clientX, ev.clientY);
    for (const jar of jars) jar.button.classList.toggle("near", jar === drag.jar);
  }
  function drop(ev) {
    wake();
    if (!drag || ev.pointerId !== drag.id) return;
    const { bottle, moved } = drag;
    const jar = moved ? jarAt(ev.clientX, ev.clientY) : null;
    drag = null;
    for (const j of jars) j.button.classList.remove("near");
    if (!moved) { pick(bottle); return say(top(bottle)); }
    if (jar) return pour(bottle, jar);
    goBack(bottle);
  }
  function cancel(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const { bottle } = drag;
    drag = null;
    for (const j of jars) j.button.classList.remove("near");
    goBack(bottle);
  }
  function goBack(bottle) {
    const { button } = bottle;
    const from = button.style.transform || "none";
    button.style.transform = "";
    button.animate([{ transform:from }, { transform:"none" }], 300).finished
      .finally(() => button.classList.remove("dragging"));
  }

  async function pour(bottle, jar) {
    const mine = run;
    busy = true;
    pick(null);
    const { button } = bottle;
    const name = top(bottle), right = name === jar.name;

    // Carry the bottle so that its mouth is just above the jar, then tip it.
    const box = jar.button.getBoundingClientRect();
    // A wrong bottle stops higher up, so the jar's face and cross stay in view.
    const x = box.left + box.width / 2, y = box.top - (right ? 34 : Math.min(210, box.top - 100));
    const dx = x - (button.offsetLeft + button.offsetWidth / 2), dy = y - button.offsetTop;
    const tilt = x < innerWidth / 2 ? -1 : 1; // the bottle's body stays on screen
    const from = button.style.transform || "none";
    const above = `translate(${dx}px,${dy}px) rotate(${tilt * (right ? 108 : 50)}deg)`;
    button.classList.add("dragging");
    button.style.transformOrigin = "50% 0";
    button.style.transform = above;
    await button.animate([{ transform:from }, { transform:above }], 450).finished;
    if (mine !== run) return;

    if (right) {
      const stream = document.createElement("div");
      stream.id = "stream";
      const part = bottle.parts.pop();
      bottle.layers.pop();
      jar.got++;
      const filled = document.createElement("span");
      filled.className = "layer";
      filled.style.background = COLOURS[name];
      filled.style.height = "0";
      jar.glass.append(filled);
      const surface = box.bottom - 6 - (box.height - 23) * (jar.got - 1) / jar.holds;
      Object.assign(stream.style, { left:x - 7 + "px", top:y + "px", height:surface - y + "px", background:COLOURS[name] });
      screen.append(stream);
      filled.getBoundingClientRect();
      filled.style.height = 100 / jar.holds + "%";
      part.style.height = "0";
      noise(.6, 0); tone(350, 800, .6);
      await wait(650);
      stream.remove();
      if (mine !== run) return;
      part.remove();
      label(bottle);
      say(name);
      face2(jar, "happy");
      jar.mark.textContent = jar.got === jar.holds ? "⭐" : "✅";
      restart(jar.button, "yes");
      [784,1047].forEach((f,i) => tone(f,f,.18,.5 + i*.12,"triangle"));
    } else {
      // Not a match: this jar shakes its head and the matching one calls out. Nothing is lost.
      face2(jar, "no");
      jar.mark.textContent = "❌";
      restart(jar.button, "no");
      tone(280,180,.25);
      await wait(800);
      if (mine !== run) return;
      restart(jars.find(j => j.name === name).button, "wanted");
      say(name);
    }

    button.style.transform = "";
    await button.animate([{ transform:above }, { transform:"none" }], 350).finished;
    if (mine !== run) return;
    button.style.transformOrigin = "";
    button.classList.remove("dragging");
    if (!bottle.layers.length) button.classList.add("empty");
    busy = false;
    nudge();

    await wait(700);
    if (mine !== run) return;
    jar.mark.textContent = jar.got === jar.holds ? "⭐" : "";
    if (jar.got < jar.holds) face2(jar, "calm");
    if (right && jars.every(j => j.got === j.holds)) finish(mine);
  }

  async function finish(mine) {
    if (mine !== run) return;
    busy = true;
    clearTimeout(idle);
    yay(); burst("★", "#ffb300"); burst("♥", "#ff4f7b");
    for (const jar of jars) restart(jar.button, "yes");
    window.Evening?.roundEnd();
    await wait(2600);
    if (mine !== run) return;
    round = Math.min(round + 1, ROUNDS.length - 1);
    start();
  }

  function reset() {
    run++;
    clearTimeout(idle);
    busy = false; picked = null; drag = null;
    screen.querySelector("#stream")?.remove();
    bottleRow.textContent = ""; jarRow.textContent = "";
  }
  function start() {
    reset();
    const { chosen, filled } = mix(ROUNDS[round]);
    const all = filled.flat();
    bottles = filled.map(layers => makeBottle(layers, ROUNDS[round].layers));
    jars = chosen.map(name => makeJar(name, all.filter(n => n === name).length));
    nudge();
  }

  const home = document.createElement("button");
  home.className = "corner"; home.textContent = "🏠"; home.style.left = "10px";
  home.setAttribute("aria-label", "home from sorting");
  // Leaving needs two taps, so a stray tap does nothing.
  let leaving;
  home.addEventListener("pointerdown", () => {
    wake();
    if (home.classList.contains("armed")) {
      clearTimeout(leaving);
      home.classList.remove("armed");
      reset();
      screen.classList.remove("on");
      menu.classList.remove("off");
      return;
    }
    home.classList.add("armed"); pop();
    leaving = setTimeout(() => home.classList.remove("armed"), 2000);
  });
  screen.append(home);

  document.body.append(screen);
  const menu = document.getElementById("menu");
  const choice = document.createElement("button");
  choice.innerHTML = `<svg viewBox="0 0 100 100">${
    [[8,"#e8453c"],[38,"#ffd93b"],[68,"#3f8fe0"]].map(([x, colour]) =>
      p(`M${x} 38 h24 v38 q0 8 -8 8 h-8 q-8 0 -8 -8 Z`, colour, "#5d6673", 4) + p(`M${x+6} 38 V22 h12 v16`, "#fff", "#5d6673", 4)).join("")
  }</svg>`;
  choice.setAttribute("aria-label", "sort the colours");
  choice.addEventListener("pointerdown", () => { wake(); pop(); });
  choice.addEventListener("click", () => { menu.classList.add("off"); screen.classList.add("on"); round = 0; start(); });
  menu.append(choice);
})();
