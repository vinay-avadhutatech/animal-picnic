"use strict";
// Painting screen. Uses the animals, sounds and effects from index.html.
(() => {
  const PAINTS = { red:"#e8453c", orange:"#f79a3c", yellow:"#ffd93b", green:"#5cc04f", blue:"#3f8fe0", purple:"#9b5de5",
                   pink:"#ff9ec1", brown:"#9a6236", peach:"#f6cfa6", grey:"#c9c5d1", white:"#ffffff" };
  // Which paint pulses for each colour used in the animal drawings.
  const USUAL = {
    red:["#e8453c"], orange:["#f79a3c","#e3a857","#c9732f","#ff9f1c"], green:["#5cc04f","#b8e89a"], blue:["#2f3b52"],
    pink:["#ffb3c6","#ffc2cf","#ffb3c8","#f48fae","#ffb3c0"], brown:["#8a5a3b","#8c5a2b","#a9713f","#4a3a34","#a95a28"],
    peach:["#f2c9a0","#fbe6c4","#e8c093","#fff3d6","#e8c98a"], grey:["#e9e2ee", INK], white:["#fff"]
  };
  const KEEP = ["none", "#7a2233", "#ff7b8e"]; // eyes and mouth stay as drawn

  const css = document.createElement("style");
  css.textContent = `
    .corner { position:fixed; top:calc(env(safe-area-inset-top) + 10px); width:66px; height:66px; flex:none; z-index:4;
              border-radius:50%; background:#fff; box-shadow:0 4px 0 rgba(0,0,0,.18); font-size:34px; line-height:66px; }
    .corner.armed { animation:hop .45s infinite; background:#ffe27a; }
    #menu { position:fixed; inset:0; z-index:10; display:flex; flex-direction:column; align-items:center; justify-content:center;
            gap:4vh; background:linear-gradient(#aee2ff 0 76%, #8fd16a 76%); }
    #menu.off { display:none; }
    #menu button { flex:none; max-width:none; width:min(58vw, 24vh); height:min(58vw, 24vh); border-radius:36px; background:#fff;
                   font-size:min(30vw, 13vh); box-shadow:0 8px 0 rgba(0,0,0,.18); }
    #painting { position:fixed; inset:0; z-index:3; display:none; flex-direction:column; background:#fff7e8;
                padding:calc(env(safe-area-inset-top) + 84px) 8px calc(env(safe-area-inset-bottom) + 12px); }
    #painting.on { display:flex; }
    #canvas { flex:1; min-height:0; width:100%; }
    #canvas .part { stroke:${INK}; stroke-width:3; }
    #canvas .hint { animation:pulse .7s ease-in-out infinite alternate; }
    #canvas .deco { pointer-events:none; }
    @keyframes pulse { to { fill:var(--paint); stroke-width:8; } }
    #palette { display:grid; grid-template-columns:repeat(6,1fr); gap:8px; justify-items:center; }
    #palette button { flex:none; width:100%; max-width:64px; border-radius:50%; border:4px solid #fff;
                      box-shadow:0 3px 0 rgba(0,0,0,.2); }
    #palette button.chosen { border-color:${INK}; transform:scale(1.14); }
  `;
  document.head.append(css);

  function corner(label, symbol, side) {
    const b = document.createElement("button");
    b.className = "corner"; b.textContent = symbol; b.style[side] = "10px";
    b.setAttribute("aria-label", label);
    return b;
  }
  const home = corner("home", "🏠", "left");
  const screen = document.createElement("div");
  screen.id = "painting";
  screen.innerHTML = `<svg id="canvas" viewBox="0 0 300 300"></svg><div id="palette"></div>`;
  const back = corner("home from painting", "🏠", "left");
  const next = corner("next animal", "➡️", "right");
  screen.append(back, next);
  const menu = document.createElement("div");
  menu.id = "menu";
  document.body.append(home, screen, menu);
  const canvas = screen.querySelector("#canvas");
  const palette = screen.querySelector("#palette");
  let chosen = "pink", done = false;

  // A short spoken name for each paint (see sounds/CREDITS.md).
  const words = {};
  for (const name of Object.keys(PAINTS)) fetch(`sounds/colours/${name}.mp3`)
    .then(r => r.arrayBuffer())
    .then(data => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
    .then(buffer => words[name] = buffer)
    .catch(() => {});
  let speaking;
  function say(name) {
    if (speaking) speaking.stop(); // a new colour cuts off the last word
    speaking = null;
    if (!words[name]) return pop();
    speaking = audio.createBufferSource();
    speaking.buffer = words[name];
    speaking.connect(audio.destination);
    speaking.start();
  }

  // The two buttons that change screens need two taps, so a stray tap does nothing.
  function twice(button, action) {
    let timer;
    button.addEventListener("pointerdown", () => {
      wake();
      if (button.classList.contains("armed")) {
        clearTimeout(timer);
        button.classList.remove("armed");
        return action();
      }
      button.classList.add("armed");
      pop();
      timer = setTimeout(() => button.classList.remove("armed"), 2000);
    });
  }

  function hint() {
    canvas.style.setProperty("--paint", PAINTS[chosen]);
    for (const part of canvas.querySelectorAll(".part")) {
      part.classList.remove("hint");
      part.getBoundingClientRect(); // restart the wave
      if (part.dataset.usual === chosen && !part.dataset.painted) part.classList.add("hint");
    }
  }

  function draw() {
    face = "smile";
    done = false;
    next.classList.remove("armed");
    canvas.innerHTML = ANIMALS[index].draw();
    for (const shape of canvas.children) {
      const fill = shape.getAttribute("fill"), box = shape.getBBox();
      const tiny = Math.max(box.width, box.height) < 30 || (fill === "#fff" && box.width <= 40);
      if (KEEP.includes(fill) || tiny || fill === INK && Math.max(box.width, box.height) < 60) { shape.classList.add("deco"); continue; }
      shape.classList.add("part");
      shape.dataset.usual = Object.keys(USUAL).find(k => USUAL[k].includes(fill)) || "";
      shape.setAttribute("fill", "#fff");
      shape.removeAttribute("stroke");
      shape.removeAttribute("stroke-width");
    }
    hint();
  }

  function paint(x, y) {
    const part = document.elementFromPoint(x, y);
    if (!part || !part.classList.contains("part") || part.getAttribute("fill") === PAINTS[chosen] && part.dataset.painted) return;
    part.setAttribute("fill", PAINTS[chosen]);
    part.dataset.painted = "yes";
    part.classList.remove("hint");
    pop();
    if (!done && [...canvas.querySelectorAll(".part")].every(p => p.dataset.painted)) {
      done = true;
      window.Evening?.roundEnd();
      yay(); burst("★", "#ffb300");
      setTimeout(play, 700);
      next.classList.add("armed"); // invite her to the next one
    }
  }
  canvas.addEventListener("pointerdown", ev => {
    wake();
    if (ev.target.hasPointerCapture?.(ev.pointerId)) ev.target.releasePointerCapture(ev.pointerId);
    paint(ev.clientX, ev.clientY);
  });
  canvas.addEventListener("pointermove", ev => { if (ev.buttons) paint(ev.clientX, ev.clientY); });
  canvas.addEventListener("pointerup", wake);

  for (const [name, colour] of Object.entries(PAINTS)) {
    const b = document.createElement("button");
    b.style.background = colour;
    b.setAttribute("aria-label", name);
    if (name === chosen) b.className = "chosen";
    b.addEventListener("pointerdown", () => {
      wake(); say(name);
      chosen = name;
      for (const other of palette.children) other.classList.toggle("chosen", other === b);
      hint();
    });
    b.addEventListener("pointerup", wake);
    palette.append(b);
  }

  // Start screen: one tap picks what to do.
  function choice(label, symbol, action) {
    const button = document.createElement("button");
    button.textContent = symbol;
    button.setAttribute("aria-label", label);
    button.addEventListener("pointerdown", () => { wake(); pop(); });
    button.addEventListener("click", action);
    menu.append(button);
  }
  choice("feed the animals", "🐰", () => { menu.classList.add("off"); show(); hide(); });
  choice("paint the animals", "🎨", () => { menu.classList.add("off"); screen.classList.add("on"); draw(); });
  // iPhone only asks for motion access from a tap, so ask on the way in and tilt is on when the game opens.
  function tiltGame(page) {
    Promise.resolve(window.DeviceMotionEvent?.requestPermission?.()).catch(() => {}).finally(() => { location.href = page; });
  }
  choice("drive the car", "🚗", () => tiltGame("road.html"));
  choice("run in the forest", "🏃", () => tiltGame("runner.html"));

  twice(home, () => { if (busy) return; screen.classList.remove("on"); menu.classList.remove("off"); });
  twice(back, () => { screen.classList.remove("on"); menu.classList.remove("off"); });
  twice(next, () => { index = nextAnimal(); draw(); play(); });
})();
