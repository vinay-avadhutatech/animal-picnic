// Thinking games: counting out food, and what comes next. Tap or drag. Uses index.html's helpers; load after squirt.js.
"use strict";
(() => {
  const TOP = 2, ITEMS = ["🍎","🍌","🍓","⭐","🎈","🌼","🐟"];
  const fresh = () => ({ level:0, right:0, miss:0 });
  const restore = saved => saved && [0,1,2].includes(saved.level) && Number.isFinite(saved.right) && Number.isFinite(saved.miss)
    ? { level:saved.level, right:saved.right, miss:saved.miss } : fresh();

  // Three right in a row is a step harder, two misses a step easier. A hinted round counts neither way.
  function score(progress, result, top) {
    let { level, right, miss } = progress;
    if (result === "right") { right++; miss = 0; }
    if (result === "miss") { miss++; right = 0; }
    if (right >= 3) { level = Math.min(top, level + 1); right = 0; }
    if (miss >= 2) { level = Math.max(0, level - 1); miss = 0; }
    return { level, right, miss };
  }
  const between = (low, high, random) => low + Math.floor(random() * (high - low + 1));
  const want = (level, random) => level < 2 ? between(1, 3, random) : between(2, 5, random);

  function pattern(level, random) {
    const pool = [...ITEMS];
    const take = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
    const [a, b, c] = [take(), take(), take()];
    const unit = [[a,b], [a,a,b,b], [a,b,c]][level];
    const [low, high] = [[5,6], [6,7], [5,7]][level];
    const full = Array.from({ length:between(low, high, random) }, (_, i) => unit[i % unit.length]);
    const answer = full.pop();
    const choices = level === 2 ? [a, b, c] : [a, b];
    return { row:full, answer, choices:choices.map(x => [random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]) };
  }

  if (typeof document === "undefined") { // the tests
    module.exports = { score, want, pattern, restore };
    return;
  }

  const css = document.createElement("style");
  css.textContent = `
    #menu { grid-template-columns:repeat(3,auto); gap:3vw; }
    #menu button { width:min(28vw, 19vh); height:min(28vw, 19vh); font-size:min(15vw, 10vh); border-radius:24px; }
    #think { position:fixed; inset:0; z-index:5; display:none; flex-direction:column; background:#e9f7e4; overflow:hidden;
             padding:calc(env(safe-area-inset-top) + 84px) 6px calc(env(safe-area-inset-bottom) + 14px); }
    #think.on { display:flex; }
    #table { flex:1; min-height:0; display:flex; flex-direction:column; align-items:center; justify-content:space-around; gap:8px; }
    #think button.piece { position:relative; flex:none; max-width:none; width:min(27vw, 13vh); height:min(27vw, 13vh); border-radius:22px;
                          background:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); font-size:min(16vw, 8vh); }
    #think button.piece svg { inset:8%; width:84%; height:84%; }
    #think button.big { width:min(42vw, 22vh); height:min(42vw, 22vh); font-size:min(16vw, 9vh); }
    #think .line { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:8px; width:100%; }
    #think .ask { display:flex; flex-direction:column; align-items:center; gap:6px; width:100%; }
    #think .guest { width:min(56vw, 24vh); height:min(56vw, 24vh); touch-action:none; }
    #think .bubble { background:#fff; border-radius:24px; padding:4px 12px; min-height:48px; display:flex; gap:4px; }
    #think .bubble svg { width:40px; height:40px; }
    #think .plate { background:#fff; border:6px solid #b8d8f0; border-radius:40px; min-height:62px; min-width:60%; display:flex;
                    justify-content:center; align-items:center; gap:4px; padding:4px 10px; }
    #think .plate span { width:42px; height:42px; }
    #think .plate span svg { width:100%; height:100%; }
    #think .plate span.outline { opacity:.2; filter:grayscale(1); }
    #think .row { display:flex; justify-content:center; align-items:center; gap:2px; font-size:min(10vw, 6vh); }
    #think .gap { width:1.3em; height:1.3em; border:4px dashed #5d6673; border-radius:12px; display:flex; align-items:center; justify-content:center; }
    #think .next { animation:hop .7s infinite; }
    #think .wiggle { animation:shake .22s 3; }
  `;
  document.head.append(css);

  const screen = document.createElement("div");
  screen.id = "think";
  screen.innerHTML = `<div id="table"></div>`;
  const table = screen.firstElementChild;

  const KEY = "picnic-think";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const progress = { count:restore(saved.count), pattern:restore(saved.pattern) };
  function finished(game, result) {
    progress[game] = score(progress[game], result, TOP);
    try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch {}
  }

  function speak(text) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(text);
    words.lang = "en-IN"; words.rate = .85; words.pitch = 1.2;
    speechSynthesis.speak(words);
  }

  // run changes on leaving or starting a round, so nothing still waiting happens afterwards.
  let run = 0, idle, held = null, won = false;
  function later(ms, action) {
    const mine = run;
    return setTimeout(() => { if (mine === run) action(); }, ms);
  }
  function clear() {
    run++; clearTimeout(idle); held = null; won = false;
    table.textContent = "";
  }
  function el(parent, tag, cls = "", content = "") {
    const node = document.createElement(tag);
    node.className = cls; node.innerHTML = content;
    parent.append(node);
    return node;
  }
  function restart(node, cls) {
    node.classList.remove(cls); node.getBoundingClientRect(); node.classList.add(cls);
  }
  // After a while with no touch, hint() shows the right move.
  function nudge(hint) {
    clearTimeout(idle);
    idle = later(7000, () => { hint(); nudge(hint); });
  }

  // A piece is given by tapping it, or by dragging it onto the target.
  function movable(piece, target, give) {
    piece.addEventListener("pointerdown", ev => {
      wake();
      if (won || held) return; // a second finger does nothing
      piece.setPointerCapture(ev.pointerId);
      held = { piece, id:ev.pointerId, x:ev.clientX, y:ev.clientY, moved:false };
    });
    piece.addEventListener("pointermove", ev => {
      if (held?.piece !== piece || ev.pointerId !== held.id) return;
      const dx = ev.clientX - held.x, dy = ev.clientY - held.y;
      held.moved ||= Math.hypot(dx, dy) >= 14; // a wobbly tap is still a tap
      if (held.moved) { piece.style.transform = `translate(${dx}px,${dy}px)`; piece.style.zIndex = 3; }
    });
    const release = (ev, dropped) => {
      wake();
      if (held?.piece !== piece || ev.pointerId !== held.id) return;
      const { moved } = held;
      held = null;
      const box = target.getBoundingClientRect(), near = 40;
      const on = ev.clientX > box.left - near && ev.clientX < box.right + near && ev.clientY > box.top - near && ev.clientY < box.bottom + near;
      const from = piece.style.transform || "none";
      piece.style.transform = ""; piece.style.zIndex = "";
      if (dropped && (!moved || on)) return give();
      if (moved) piece.animate([{ transform:from }, { transform:"none" }], 300);
    };
    piece.addEventListener("pointerup", ev => release(ev, true));
    piece.addEventListener("pointercancel", ev => release(ev, false));
  }

  function win(game, result, next, words) {
    won = true;
    clearTimeout(idle);
    finished(game, result);
    window.Evening?.roundEnd();
    later(900, () => { yay(); burst("★", "#ffb300"); speak(words); });
    later(3200, next);
  }

  const NUMBERS = ["", "One", "Two", "Three", "Four", "Five", "Six"];
  const NAMES = { carrot:["carrot","carrots"], banana:["banana","bananas"], bone:["bone","bones"], fish:["fish","fish"],
    apple:["apple","apples"], honey:["honey pot","honey pots"], bamboo:["bamboo stick","bamboo sticks"], worm:["worm","worms"],
    fly:["fly","flies"], grass:["bunch of grass","bunches of grass"], acorn:["acorn","acorns"] };
  const drawing = food => `<svg viewBox="0 0 100 100">${FOODS[food]}</svg>`;
  let lastGuest = null;

  function count() {
    clear();
    const level = progress.count.level, outlines = level === 0, number = want(level, Math.random);
    const guest = lastGuest = shuffle(ANIMALS.filter(a => a !== lastGuest))[0];
    const words = `${NUMBERS[number]} ${NAMES[guest.food][number === 1 ? 0 : 1]}, please`;
    let given = 0, missed = false, hinted = false;

    const ask = el(table, "div", "ask");
    el(ask, "div", "bubble", drawing(guest.food).repeat(number));
    const picture = el(ask, "div", "", `<svg class="guest" viewBox="0 0 300 300" aria-label="${guest.name}"></svg>`).firstChild;
    const look = expression => { face = expression; picture.innerHTML = guest.draw(); };
    look("smile");
    const plate = el(ask, "div", "plate", outlines ? `<span class="outline">${drawing(guest.food)}</span>`.repeat(number) : "");
    const pile = el(table, "div", "line");

    const done = () => {
      look("shut"); munch();
      win("count", hinted ? "hinted" : missed ? "miss" : "right", count, `${NUMBERS[number]}! Thank you`);
    };
    const hint = () => {
      hinted = true;
      restart(given < number ? pieces.find(p => p.style.visibility !== "hidden") : picture, "next");
    };
    const pieces = Array.from({ length:6 }, () => {
      const piece = el(pile, "button", "piece", drawing(guest.food));
      piece.setAttribute("aria-label", guest.food);
      movable(piece, ask, () => {
        nudge(hint);
        pile.querySelector(".next")?.classList.remove("next");
        if (given === number) { // one too many is handed back
          missed = true; tone(280,180,.25); restart(piece, "wiggle");
          return speak(`That is ${NUMBERS[number]}. No more, thank you`);
        }
        given++; pop(); speak(NUMBERS[given]);
        piece.style.visibility = "hidden";
        const slot = outlines ? plate.children[given - 1] : el(plate, "span", "", drawing(guest.food));
        slot.className = "";
        if (outlines && given === number) done();
      });
      return piece;
    });
    // Without outlines, the child says when it is enough by tapping the animal.
    picture.addEventListener("pointerdown", () => {
      wake();
      if (won) return;
      nudge(hint);
      picture.classList.remove("next");
      if (!outlines && given === number) return done();
      if (!outlines && given > 0) { missed = true; restart(picture, "wiggle"); tone(280,180,.25); return speak("More, please"); }
      speak(words);
    });
    picture.addEventListener("pointerup", wake);
    speak(words);
    nudge(hint);
  }

  function next() {
    clear();
    const { row, answer, choices } = pattern(progress.pattern.level, Math.random);
    let missed = false, hinted = false;
    const line = el(table, "div", "row");
    for (const item of row) el(line, "span", "", item);
    const gap = el(line, "span", "gap", "❔");
    const options = el(table, "div", "line");
    let right;
    const hint = () => { hinted = true; restart(right, "next"); };
    for (const item of choices) {
      const piece = el(options, "button", "piece", item);
      piece.setAttribute("aria-label", "choose " + item);
      if (item === answer) right = piece;
      movable(piece, gap, () => {
        nudge(hint);
        if (item !== answer) { missed = true; tone(280,180,.25); return restart(piece, "wiggle"); }
        gap.textContent = item; pop();
        piece.classList.remove("next"); piece.style.visibility = "hidden";
        win("pattern", hinted ? "hinted" : missed ? "miss" : "right", next, "Yes!");
      });
    }
    speak("What comes next?");
    nudge(hint);
  }

  function choose() {
    clear();
    const line = el(table, "div", "line");
    for (const [label, symbol, game] of [["counting", "🥕🥕🥕", count], ["what comes next", "🔴🔵❔", next]]) {
      const button = el(line, "button", "piece big", symbol);
      button.style.fontSize = "min(8vw, 5vh)";
      button.setAttribute("aria-label", label);
      button.addEventListener("pointerdown", () => { wake(); pop(); });
      // Speaking from a click is what lets an iPhone use its voice later.
      button.addEventListener("click", game);
    }
  }

  const home = document.createElement("button");
  home.className = "corner"; home.textContent = "🏠"; home.style.left = "10px";
  home.setAttribute("aria-label", "home from thinking");
  // Leaving needs two taps, so a stray tap does nothing.
  let leaving;
  home.addEventListener("pointerdown", () => {
    wake();
    if (home.classList.contains("armed")) {
      clearTimeout(leaving);
      home.classList.remove("armed");
      clear();
      window.speechSynthesis?.cancel();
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
  choice.textContent = "🧩";
  choice.setAttribute("aria-label", "thinking games");
  choice.addEventListener("pointerdown", () => { wake(); pop(); });
  choice.addEventListener("click", () => { menu.classList.add("off"); screen.classList.add("on"); choose(); speak("Let's think"); });
  menu.append(choice);
})();
