// Squirting screen: tap to spray water and wash the mud off an animal. Uses index.html's helpers; load after sorter.js.
"use strict";
(() => {
  const PATCHES = 5, REACH = 55;

  // Mud lands on the animal's face and tummy, spread out.
  function mud(random) {
    const patches = [];
    while (patches.length < PATCHES) {
      const x = 75 + random() * 150, y = 105 + random() * 140;
      if (patches.every(p => Math.hypot(p.x - x, p.y - y) >= 40)) patches.push({ x, y });
    }
    return patches;
  }
  const wash = (patches, x, y) => patches.filter(p => Math.hypot(p.x - x, p.y - y) > REACH);

  if (typeof document === "undefined") { // the tests
    module.exports = { mud, wash };
    return;
  }

  const css = document.createElement("style");
  css.textContent = `
    #menu { gap:2vh 4vw; }
    #menu button { width:min(40vw, 19vh); height:min(40vw, 19vh); font-size:min(21vw, 10vh); border-radius:28px; }
    #squirt { position:fixed; inset:0; z-index:5; display:none; background:linear-gradient(#aee2ff 0 80%, #8fd16a 80%); }
    #squirt.on { display:block; }
    #yard { position:absolute; inset:0; padding:calc(env(safe-area-inset-top) + 90px) 8px calc(env(safe-area-inset-bottom) + 90px);
            touch-action:none; }
    #yard > svg { width:100%; height:100%; display:block; }
    #water { position:fixed; inset:0; width:100%; height:100%; pointer-events:none; }
    #yard .patch { transition:opacity .3s; }
    #yard .patch.gone { opacity:0; }
    #yard .patch.here { animation:shake .22s 5; }
    #nozzle { position:absolute; left:50%; bottom:env(safe-area-inset-bottom); width:80px; height:96px; margin-left:-40px; pointer-events:none; }
  `;
  document.head.append(css);

  const screen = document.createElement("div");
  screen.id = "squirt";
  screen.innerHTML = `<div id="yard"><svg viewBox="0 0 300 300"></svg></div>
    <svg id="nozzle" viewBox="0 0 80 96">${p("M40 96 Q10 80 40 62","none","#3f9e46",14)+p("M28 62 L32 22 H48 L52 62 Z","#ffd93b","#c9a013",4)+p("M28 22 h24 v-12 h-24 z","#e8453c")}</svg>
    <svg id="water"></svg>`;
  const yard = screen.querySelector("#yard"), picture = yard.firstElementChild, water = screen.querySelector("#water");

  // run changes on leaving, so nothing still waiting happens afterwards.
  let run = 0, patches = [], busy = false, idle;
  function later(ms, action) {
    const mine = run;
    return setTimeout(() => { if (mine === run) action(); }, ms);
  }

  function animal(expression) {
    face = expression;
    picture.querySelector(".animal").innerHTML = ANIMALS[index].draw();
  }
  function start() {
    busy = false;
    patches = mud(Math.random);
    picture.innerHTML = `<g class="animal"></g>` + patches.map((q, i) =>
      `<g class="patch" data-at="${i}">${c(q.x,q.y,17,"#7a4f28")+c(q.x+13,q.y+7,10,"#8a5a30")+c(q.x-11,q.y+10,8,"#8a5a30")+c(q.x-4,q.y-13,7,"#7a4f28")}</g>`).join("");
    patches.forEach((q, i) => q.at = i);
    animal("smile");
    nudge();
  }
  // If nothing happens for a while, a patch wiggles to show where to aim.
  function nudge() {
    clearTimeout(idle);
    idle = later(7000, () => {
      const patch = patches[0] && picture.querySelector(`[data-at="${patches[0].at}"]`);
      if (!patch) return;
      patch.classList.remove("here"); patch.getBoundingClientRect(); patch.classList.add("here");
      nudge();
    });
  }

  function spray(x, y) {
    const from = { x:innerWidth / 2, y:screen.querySelector("#nozzle").getBoundingClientRect().top + 10 };
    const jet = document.createElementNS("http://www.w3.org/2000/svg", "path");
    for (const [key, value] of Object.entries({ d:`M${from.x} ${from.y} Q${(from.x + x) / 2} ${Math.min(from.y, y) - 70} ${x} ${y}`,
      fill:"none", stroke:"#3f9fe0", "stroke-width":12, "stroke-linecap":"round", pathLength:1, "stroke-dasharray":"1 1" }))
      jet.setAttribute(key, value);
    water.append(jet);
    jet.animate([{ strokeDashoffset:1 }, { strokeDashoffset:0, offset:.6 }, { strokeDashoffset:-1 }], 420).finished.finally(() => jet.remove());
    noise(.25, 0); tone(500, 1100, .2);
    later(250, () => {
      const drop = document.createElement("div");
      drop.className = "bit"; drop.textContent = "💦";
      drop.style.left = x - 20 + "px"; drop.style.top = y - 24 + "px";
      screen.append(drop);
      drop.getBoundingClientRect();
      drop.style.transform = "scale(1.6)"; drop.style.opacity = 0;
      setTimeout(() => drop.remove(), 600);
    });
  }

  yard.addEventListener("pointerdown", ev => {
    wake();
    if (busy) return;
    nudge();
    const at = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(picture.getScreenCTM().inverse());
    spray(ev.clientX, ev.clientY);
    const left = wash(patches, at.x, at.y);
    const washed = patches.filter(q => !left.includes(q));
    patches = left;
    if (!washed.length) {
      if (Math.hypot(at.x - 150, at.y - 170) < 105) { // water on a clean bit tickles
        animal("shut"); [900,1200,1000].forEach((f,i) => tone(f,f*1.2,.08,.25 + i*.09,"triangle"));
        later(600, () => { if (!busy) animal("smile"); });
      }
      return;
    }
    later(250, () => washed.forEach(q => picture.querySelector(`[data-at="${q.at}"]`)?.classList.add("gone")));
    if (patches.length) return;
    busy = true;
    clearTimeout(idle);
    window.Evening?.roundEnd();
    later(650, () => { animal("shut"); yay(); burst("♥", "#ff4f7b"); play(); });
    later(2600, () => { index = nextAnimal(); start(); play(); });
  });
  yard.addEventListener("pointerup", wake);

  const home = document.createElement("button");
  home.className = "corner"; home.textContent = "🏠"; home.style.left = "10px";
  home.setAttribute("aria-label", "home from squirting");
  // Leaving needs two taps, so a stray tap does nothing.
  let leaving;
  home.addEventListener("pointerdown", () => {
    wake();
    if (home.classList.contains("armed")) {
      clearTimeout(leaving);
      home.classList.remove("armed");
      run++; clearTimeout(idle);
      water.textContent = "";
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
  choice.textContent = "💦";
  choice.setAttribute("aria-label", "wash the animals");
  choice.addEventListener("pointerdown", () => { wake(); pop(); });
  choice.addEventListener("click", () => { menu.classList.add("off"); screen.classList.add("on"); start(); });
  menu.append(choice);
})();
