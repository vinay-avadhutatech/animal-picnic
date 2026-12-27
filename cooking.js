"use strict";
// Cooking screen: pick a dish, shop, wash, chop, cook, eat. Uses index.html's helpers; load after makeover.js.
(() => {
  const FOOD = {
    tomato:"🍅", carrot:"🥕", potato:"🥔", onion:"🧅", peas:"🫛", rice:"🍚", capsicum:"🫑", mushroom:"🍄",
    dough:"🫓", cheese:"🧀", banana:"🍌", apple:"🍎", strawberry:"🍓", orange:"🍊",
    oil:'<svg viewBox="0 0 100 100" width="1em" height="1em" style="vertical-align:-.15em"><path d="M40 8h20v16q18 10 18 30v32q0 8-8 8H30q-8 0-8-8V54q0-20 18-30z" fill="#f2c22e" stroke="#9a6236" stroke-width="5"/><rect x="38" y="4" width="24" height="10" rx="3" fill="#3f9e46"/><path d="M50 50q18 22 0 32q-18-10 0-32z" fill="#fff3b0"/></svg>', water:"💧", salt:"🧂", sauce:"🥫", grapes:"🍇", corn:"🌽", broccoli:"🥦", mango:"🥭"
  };
  // shop: what goes in the basket. wash and chop: what needs it. add: the order things go in.
  const DISHES = [
    { name:"vegetable soup", icon:"🍲", vessel:"pot", heat:"stove", stir:true,
      shop:["tomato","carrot","potato","onion"], wash:["tomato","carrot","potato"], chop:["onion","tomato","carrot","potato"],
      add:["oil","onion","tomato","carrot","potato","water","salt"] },
    { name:"vegetable rice", icon:"🍛", vessel:"pot", heat:"stove", stir:true,
      shop:["rice","onion","carrot","peas"], wash:["rice","carrot","peas"], chop:["onion","carrot"],
      add:["oil","onion","carrot","peas","rice","water","salt"] },
    { name:"pizza", icon:"🍕", vessel:"pizza", heat:"oven", stir:false,
      shop:["dough","tomato","cheese","capsicum","mushroom"], wash:["tomato","capsicum","mushroom"], chop:["tomato","capsicum","mushroom"],
      add:["sauce","cheese","tomato","capsicum","mushroom"] },
    { name:"fruit salad", icon:"🥗", vessel:"bowl", heat:null, stir:true,
      shop:["banana","apple","strawberry","orange"], wash:["apple","strawberry"], chop:["banana","apple","strawberry","orange"],
      add:["banana","apple","strawberry","orange"] }
  ];
  const STEPS = [["shop","🛒"],["wash","🚿"],["chop","🔪"],["cook","🍳"],["eat","😋"]];

  const css = document.createElement("style");
  css.textContent = `
    #menu button { width:min(40vw, 26vh); height:min(40vw, 26vh); font-size:min(21vw, 14vh); }
    #menu button:nth-child(5) { grid-column:span 2; justify-self:center; }
    #cooking { position:fixed; inset:0; z-index:5; display:none; flex-direction:column; gap:8px; background:#fff3d9;
               padding:calc(env(safe-area-inset-top) + 84px) 8px calc(env(safe-area-inset-bottom) + 10px); }
    #cooking.on { display:flex; }
    #steps { display:flex; justify-content:center; gap:8px; font-size:26px; }
    #steps span { width:44px; height:44px; line-height:44px; text-align:center; border-radius:50%; background:#fff; opacity:.4; }
    #steps span.now { opacity:1; background:#ffe27a; transform:scale(1.2); }
    #steps span.past { opacity:1; background:#b8e89a; }
    #kitchen { flex:1; min-height:0; display:flex; flex-direction:column; align-items:center; justify-content:space-around; gap:8px; }
    .row { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:10px; width:100%; }
    #cooking .food { flex:none; width:min(27vw, 14vh); height:min(27vw, 14vh); max-width:none; border-radius:24px; background:#fff;
                     font-size:min(16vw, 8.5vh); box-shadow:0 5px 0 rgba(0,0,0,.18); }
    #cooking .big { width:min(62vw, 30vh); height:min(62vw, 30vh); font-size:min(38vw, 18vh); }
    #cooking .next { animation:hop .7s infinite; background:#ffe27a; }
    #cooking .used { opacity:.3; box-shadow:none; }
    #cooking .wiggle { animation:shake .22s 3; }
    .list { font-size:32px; gap:12px; }
    .list span { position:relative; padding:4px; }
    .list span.got::after { content:"✅"; position:absolute; right:-6px; bottom:-4px; font-size:20px; }
    .helper { font-size:min(20vw, 10vh); line-height:1; }
    .dirt { position:absolute; width:18%; height:18%; border-radius:50%; background:#8a5a30; opacity:.85; }
    .slice { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; transition:transform .25s; }
    .vessel { position:relative; width:min(74vw, 34vh); height:min(74vw, 34vh); flex:none; transition:background .4s; }
    .vessel.pot { height:min(54vw, 25vh); background:#8d97a5; border:8px solid #5d6673; border-radius:20px 20px 90px 90px; }
    .vessel.bowl { height:min(48vw, 22vh); background:#bfe6ff; border:8px solid #5ab4ee; border-radius:16px 16px 50% 50% / 16px 16px 90% 90%; }
    .vessel.pizza { background:#f2cf8a; border:14px solid #d99b4a; border-radius:50%; }
    .vessel.wet { background:#7ec8f2; }
    .vessel.sauced { background:#e0523a; }
    .vessel.cheesy { background:#ffd65c; }
    .vessel.cooked { filter:saturate(1.5) brightness(.95); }
    .bit-in { position:absolute; font-size:min(9vw, 4.5vh); pointer-events:none; animation:drop .4s ease-in; }
    @keyframes drop { from { transform:translateY(-22vh) scale(1.6); } }
    .flame { font-size:40px; letter-spacing:12px; animation:pulse-flame .3s infinite alternate; }
    @keyframes pulse-flame { to { transform:scale(1.25); } }
    #cooking .oven { font-size:40px; padding:14px; border-radius:30px; background:#5d6673; }
    #eater { width:min(70vw, 32vh); height:min(70vw, 32vh); background:#aee2ff; border-radius:50%; }
  `;
  document.head.append(css);

  const screen = document.createElement("div");
  screen.id = "cooking";
  screen.innerHTML = `<div id="steps"></div><div id="kitchen"></div>`;
  const steps = screen.querySelector("#steps"), kitchen = screen.querySelector("#kitchen");

  // The phone's own voice names things, which works without internet.
  function speak(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(text);
    words.lang = "en-IN"; words.rate = .85; words.pitch = 1.2;
    speechSynthesis.speak(words);
  }

  // Leaving or starting another dish cancels anything still waiting to happen.
  let dish, run = 0, timers = [];
  function later(ms, action) {
    const mine = run;
    timers.push(setTimeout(() => { if (mine === run) action(); }, ms));
  }
  function reset() { run++; timers.forEach(clearTimeout); timers = []; }

  function el(parent, tag, cls = "", content = "") {
    const node = document.createElement(tag);
    node.className = cls; node.innerHTML = content;
    parent.append(node);
    return node;
  }
  function tap(node, action) {
    node.addEventListener("pointerdown", () => { wake(); action(); });
    node.addEventListener("pointerup", wake);
  }
  function food(parent, name, cls = "") {
    const button = el(parent, "button", "food " + cls, FOOD[name]);
    button.setAttribute("aria-label", name);
    return button;
  }
  function wiggle(node) {
    node.classList.remove("wiggle"); node.getBoundingClientRect(); node.classList.add("wiggle");
  }
  // Clears the kitchen for the next step and lights it up in the strip at the top.
  function step(name, words) {
    const at = STEPS.findIndex(s => s[0] === name);
    [...steps.children].forEach((icon, i) => icon.className = i < at ? "past" : i === at ? "now" : "");
    kitchen.textContent = "";
    if (words) speak(words);
  }
  const finish = next => { yay(); later(1100, next); };

  function chooseDish() {
    reset();
    steps.textContent = ""; kitchen.textContent = "";
    const row = el(kitchen, "div", "row");
    for (const choice of DISHES) {
      const button = el(row, "button", "food big", choice.icon);
      button.style.width = button.style.height = "min(42vw, 24vh)";
      button.style.fontSize = "min(26vw, 14vh)";
      button.setAttribute("aria-label", choice.name);
      tap(button, () => {
        reset(); dish = choice; pop(); speak(choice.name);
        steps.textContent = "";
        for (const [, symbol] of STEPS) el(steps, "span", "", symbol);
        later(900, shop);
      });
    }
  }

  function shop() {
    step("shop", "Let's go shopping");
    const list = el(kitchen, "div", "row list");
    const wanted = dish.shop.map(name => { const tag = el(list, "span", "", FOOD[name]); tag.dataset.name = name; return tag; });
    const extras = shuffle(["grapes","corn","broccoli","mango"]).slice(0, 6 - dish.shop.length);
    const shelf = el(kitchen, "div", "row");
    const basket = el(kitchen, "div", "row helper", "🧺");
    const got = new Set(), buttons = {};
    const point = () => {
      const name = dish.shop.find(n => !got.has(n));
      for (const [key, b] of Object.entries(buttons)) b.classList.toggle("next", key === name);
    };
    for (const name of shuffle([...dish.shop, ...extras])) {
      const button = buttons[name] = food(shelf, name);
      tap(button, () => {
        speak(name);
        if (!dish.shop.includes(name) || got.has(name)) { tone(250,200,.15); return wiggle(button); }
        got.add(name); pop();
        button.classList.add("used");
        wanted.find(t => t.dataset.name === name).classList.add("got");
        el(basket, "span", "", FOOD[name]).style.fontSize = "34px";
        point();
        if (got.size === dish.shop.length) finish(() => wash(0));
      });
    }
    point();
  }

  function wash(i) {
    const name = dish.wash[i];
    step("wash", "Wash the " + name);
    el(kitchen, "div", "helper", "🚰");
    const item = food(kitchen, name, "big next");
    const spots = [[18,24],[60,18],[40,62]].map(([x, y]) => {
      const spot = el(item, "span", "dirt");
      spot.style.left = x + "%"; spot.style.top = y + "%";
      return spot;
    });
    el(kitchen, "div", "helper", "🫧");
    tap(item, () => {
      if (!spots.length) return;
      spots.pop().remove();
      noise(.3, 0); tone(900,1500,.1,.05); wiggle(item);
      burst("💧", "#3f8fe0");
      if (spots.length) return;
      item.classList.remove("next");
      speak("All clean");
      finish(() => i + 1 < dish.wash.length ? wash(i + 1) : chop(0));
    });
  }

  function chop(i) {
    const name = dish.chop[i];
    step("chop", "Cut the " + name);
    // A toy wooden chopper, so it doesn't look like a real knife.
    const chopper = el(kitchen, "div", "", `<svg viewBox="0 0 160 50" width="170">${p("M6 20 Q50 6 102 14 V34 Q48 46 6 20 Z","#e8bd7e","#9a6236",4)+p("M112 24 H148","none","#8a5a3b",20)+p("M104 12 V36","none","#9a6236",7)}</svg>`);
    const item = el(kitchen, "button", "food big next");
    item.setAttribute("aria-label", name);
    // Four strips of the same picture, which move apart as they are cut.
    const slices = [0,1,2,3].map(n => {
      const slice = el(item, "span", "slice", FOOD[name]);
      slice.style.clipPath = `inset(0 ${75 - n * 25}% 0 ${n * 25}%)`;
      return slice;
    });
    const cuts = [[-9,-9,9,9], [-15,-3,9,15], [-18,-6,6,18]];
    let done = 0;
    tap(item, () => {
      if (done === 3) return;
      cuts[done++].forEach((x, n) => slices[n].style.transform = `translateX(${x}%)`);
      tone(500,120,.09,0,"square"); noise(.08, 0);
      chopper.animate([{ transform:"translateY(0)" }, { transform:"translateY(40px) rotate(-12deg)" }, { transform:"translateY(0)" }], 220);
      if (done < 3) return;
      item.classList.remove("next");
      finish(() => i + 1 < dish.chop.length ? chop(i + 1) : cook());
    });
  }

  // Scatters a few pieces of an ingredient inside the pan.
  function into(vessel, name, count) {
    for (let n = 0; n < count; n++) {
      const bit = el(vessel, "span", "bit-in", FOOD[name]);
      bit.style.left = 14 + Math.random() * 56 + "%";
      bit.style.top = 12 + Math.random() * 56 + "%";
    }
  }

  function cook() {
    step("cook", dish.vessel === "pizza" ? "Let's make the pizza" : dish.vessel === "bowl" ? "Fill the bowl" : "Let's cook");
    const vessel = el(kitchen, "div", "vessel " + dish.vessel);
    const flame = el(kitchen, "div", "row", "");
    if (dish.heat === "stove") el(flame, "div", "flame", "🔥🔥🔥");
    const tray = el(kitchen, "div", "row");
    let at = 0;
    const buttons = dish.add.map(name => {
      const button = food(tray, name);
      button.style.width = button.style.height = "min(22vw, 10vh)";
      button.style.fontSize = "min(13vw, 6vh)";
      tap(button, () => {
        if (dish.add[at] !== name) return wiggle(button); // nothing goes wrong; the bouncing one is next
        at++; pop(); speak("Add " + name);
        button.classList.remove("next"); button.classList.add("used");
        if (name === "water") { vessel.classList.add("wet"); noise(.5, 0); }
        else if (name === "sauce") vessel.classList.add("sauced");
        else if (name === "cheese" && dish.vessel === "pizza") vessel.classList.add("cheesy");
        else into(vessel, name, name === "oil" || name === "salt" ? 2 : 4);
        if (dish.heat === "stove") tone(2000,900,.25,0,"sawtooth");
        if (at < dish.add.length) return buttons[at].classList.add("next");
        later(900, () => dish.stir ? stir(vessel, tray) : heat(vessel, tray));
      });
      return button;
    });
    buttons[0].classList.add("next");
  }

  function stir(vessel, tray) {
    speak(dish.vessel === "bowl" ? "Mix it" : "Stir it");
    tray.textContent = "";
    const spoon = food(tray, "salt", "big next");
    spoon.textContent = "🥄";
    spoon.setAttribute("aria-label", "stir");
    let turns = 0;
    tap(spoon, () => {
      if (turns === 4) return;
      turns++;
      tone(300 + turns * 90, 600 + turns * 90, .15);
      vessel.animate([{ transform:"rotate(0)" }, { transform:"rotate(9deg)" }, { transform:"rotate(-9deg)" }, { transform:"rotate(0)" }], 400);
      [...vessel.children].forEach(bit => bit.style.translate = `${Math.random()*40-20}px ${Math.random()*30-15}px`);
      if (turns < 4) return;
      spoon.classList.remove("next");
      later(700, () => dish.heat ? heat(vessel, tray) : finish(eat));
    });
  }

  function heat(vessel, tray) {
    tray.textContent = "";
    const oven = dish.heat === "oven";
    speak(oven ? "Put it in the oven" : "Let it cook");
    const button = el(tray, "button", "food big next", oven ? "♨️" : "🔥");
    button.setAttribute("aria-label", oven ? "oven" : "cook");
    tap(button, () => {
      if (!button.classList.contains("next")) return;
      button.classList.remove("next"); button.classList.add("used");
      if (oven) vessel.style.boxShadow = "0 0 0 22px #5d6673, 0 0 40px 30px #ff9f1c";
      for (let n = 0; n < 3; n++) later(n * 900, () => { noise(.6, 0); tone(180,260,.5); burst("☁️", "#fff"); });
      later(3000, () => {
        vessel.classList.add("cooked");
        [1568,2093].forEach((f,i) => tone(f,f,.4,i*.18,"triangle")); // ding
        speak("Ready");
        later(1200, eat);
      });
    });
  }

  function eat() {
    step("eat", "Time to eat " + dish.name);
    const guest = ANIMALS[Math.random() * ANIMALS.length | 0];
    const plate = el(kitchen, "div");
    plate.innerHTML = `<svg id="eater" viewBox="0 0 300 300"></svg>`;
    const picture = plate.firstChild;
    const look = expression => { face = expression; picture.innerHTML = guest.draw(); };
    look("smile");
    const meal = el(kitchen, "button", "food big next", dish.icon);
    meal.setAttribute("aria-label", "feed " + guest.name);
    let bites = 0, chewing = false;
    tap(meal, () => {
      if (chewing || bites === 3) return;
      chewing = true; bites++;
      look("open"); munch();
      meal.style.fontSize = `calc(min(38vw, 18vh) * ${1 - bites * .22})`;
      later(700, () => {
        look(bites === 3 ? "shut" : "smile");
        chewing = false;
        if (bites < 3) return;
        meal.textContent = "🍽️"; meal.classList.remove("next");
        yay(); burst("♥", "#ff4f7b"); speak("Yummy");
        later(2600, chooseDish);
      });
    });
  }

  const home = el(screen, "button", "corner", "🏠");
  home.setAttribute("aria-label", "home from cooking");
  home.style.left = "10px";
  // Leaving needs two taps, so a stray tap does nothing.
  let leaving;
  tap(home, () => {
    if (home.classList.contains("armed")) {
      clearTimeout(leaving);
      home.classList.remove("armed");
      reset();
      window.speechSynthesis?.cancel();
      screen.classList.remove("on");
      menu.classList.remove("off");
      return;
    }
    home.classList.add("armed"); pop();
    leaving = setTimeout(() => home.classList.remove("armed"), 2000);
  });

  document.body.append(screen);
  const menu = document.getElementById("menu");
  const choice = el(menu, "button", "", "🍳");
  choice.setAttribute("aria-label", "cooking");
  choice.addEventListener("pointerdown", () => { wake(); pop(); });
  // Speaking from a click is what lets an iPhone use its voice later.
  choice.addEventListener("click", () => { menu.classList.add("off"); screen.classList.add("on"); chooseDish(); speak("Let's cook"); });
})();
