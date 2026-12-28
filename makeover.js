"use strict";
// Makeover screen. Uses the drawing helpers and sounds from index.html; load after paint.js.
(() => {
  const COLOURS = { red:"#e8453c", pink:"#ff6fae", orange:"#f79a3c", purple:"#9b5de5", blue:"#3f8fe0", green:"#3fbf8f" };
  const HAIR = { brown:"#6b3f24", black:"#2b2226", yellow:"#f2c14e", red:"#c4502a", pink:"#ff85c1", purple:"#8e5bd9" };
  const GIRLS = [
    { skin:"#f6c9a0", shade:"#e5ad80", hair:"brown", dress:"#ffd93b", style:"pigtails" },
    { skin:"#b97a52", shade:"#a0643f", hair:"black", dress:"#5ab4ee", style:"buns" }
  ];
  const EXTRAS = {
    crown: "👑", bow: "🎀", flower: "🌼", glasses: "👓", earrings: "💎", necklace: "📿"
  };

  // Drawn in this order: hair behind, body and head, make-up, face, hair in front, extras, hands.
  function art(girl, look, mood) {
    const hair = HAIR[look.hair || girl.hair];
    const back = girl.style === "pigtails"
      ? c(150,150,108,hair)+e(42,225,32,62,hair,18)+e(258,225,32,62,hair,-18)+c(52,178,13,"#ff5d73")+c(248,178,13,"#ff5d73")
      : c(62,62,40,hair)+c(238,62,40,hair)+c(150,150,110,hair);
    const body = p("M70 400 Q74 292 150 288 Q226 292 230 400 Z",girl.dress)+p("M128 250 h44 v46 q-22 16 -44 0 Z",girl.shade)
      +c(62,170,20,girl.skin)+c(238,170,20,girl.skin)+e(150,165,90,100,girl.skin);
    const blush = look.cheeks
      ? [96,204].map(x => `<g opacity=".65">${e(x,196,22,15,COLOURS[look.cheeks])}</g>`).join("") : "";
    const shadow = look.eyes
      ? [115,185].map(x => `<g opacity=".8">${p(`M${x-24} 154 Q${x} 112 ${x+24} 154 Z`,COLOURS[look.eyes])}</g>`).join("") : "";
    const brows = p("M98 130 Q115 120 132 128 M168 128 Q185 120 202 130","none",girl.hair === "black" ? "#2b2226" : "#6b3f24",5);
    const eyes = mood === "happy"
      ? p("M101 158 q14 -16 28 0 M171 158 q14 -16 28 0","none",INK,6)
      : [115,185].map(x => e(x,156,13,15,"#fff")+c(x,158,10,INK)+c(x+4,154,4,"#fff")
          +p(`M${x-14} 148 l-7 -6 M${x+14} 148 l7 -6`,"none",INK,4)).join("");
    const nose = p("M145 188 q5 7 10 0","none",girl.shade,5);
    const lips = look.lips ? COLOURS[look.lips] : "#d98276";
    const mouth = mood === "happy"
      ? p("M122 212 Q150 204 178 212 Q172 244 150 244 Q128 244 122 212 Z",lips)+p("M132 215 Q150 212 168 215 Q162 232 150 232 Q138 232 132 215 Z","#7a2233")
      : p("M124 218 Q137 205 150 213 Q163 205 176 218 Q150 244 124 218 Z",lips)+p("M126 218 Q150 224 174 218","none","#7a2233",3);
    const front = p("M60 160 Q52 52 150 52 Q248 52 240 160 Q222 108 188 96 Q150 122 92 112 Q70 128 60 160 Z",hair);
    const on = look.extras;
    const extras =
        (on.has("glasses") ? p("M87 156 a28 26 0 1 0 56 0 a28 26 0 1 0 -56 0 M157 156 a28 26 0 1 0 56 0 a28 26 0 1 0 -56 0 M143 154 q7 -6 14 0","none","#9b5de5",6) : "")
      + (on.has("earrings") ? [58,242].map(x => c(x,200,9,"#ffd93b")+c(x,216,7,"#5ad0e8")).join("") : "")
      + (on.has("necklace") ? [[112,296],[124,308],[137,315],[150,318],[163,315],[176,308],[188,296]].map(([x,y]) => c(x,y,7,"#fff")).join("")+c(150,332,11,"#ff5d73") : "")
      + (on.has("crown") ? p("M104 68 L98 18 L126 44 L150 8 L174 44 L202 18 L196 68 Z","#ffd93b","#c9a013",4)+c(150,48,8,"#e8453c")+c(122,54,6,"#3f8fe0")+c(178,54,6,"#3f8fe0") : "")
      + (on.has("bow") ? p("M222 86 L190 62 L192 108 Z M222 86 L254 62 L252 108 Z","#ff5d73","#ff5d73",8)+c(222,86,11,"#e8453c") : "")
      + (on.has("flower") ? [0,72,144,216,288].map(a => e(78+17*Math.cos(a*Math.PI/180),92+17*Math.sin(a*Math.PI/180),13,13,"#fff")).join("")+c(78,92,11,"#ffd93b") : "");
    // Two hands held up beside the chin, so the nail colour can be seen.
    const nail = look.nails ? COLOURS[look.nails] : "#fbe3da";
    const hand = x => e(x,358,34,30,girl.skin)
      + [-24,-8,8,24].map(dx => e(x+dx,328,9,24,girl.skin)+e(x+dx,314,6,10,nail)).join("")
      + e(x,366,22,16,girl.skin);
    return back+body+blush+shadow+brows+eyes+nose+mouth+front+extras+hand(46)+hand(254);
  }

  const css = document.createElement("style");
  css.textContent = `
    #menu { display:grid; grid-template-columns:repeat(2,auto); align-content:center; justify-content:center; gap:4vw; }
    #menu button { width:min(40vw, 30vh); height:min(40vw, 30vh); font-size:min(21vw, 16vh); }
    #menu.off { display:none; }
    #makeover { position:fixed; inset:0; z-index:5; display:none; flex-direction:column; gap:8px; background:#ffe8f3;
                padding:calc(env(safe-area-inset-top) + 84px) 8px calc(env(safe-area-inset-bottom) + 10px); }
    #makeover.on { display:flex; }
    #girl { flex:1; min-height:0; width:100%; transition:transform .4s; }
    #girl.wiggle { animation:dance .3s 3; }
    #girl.show { transform:scale(1.08); }
    #tray, #tabs { display:grid; grid-template-columns:repeat(6,1fr); gap:6px; }
    #tray button, #tabs button { width:100%; max-width:none; border-radius:50%; background:#fff; font-size:min(9vw, 34px);
                                 box-shadow:0 3px 0 rgba(0,0,0,.2); }
    #tray button.worn { background:#ffe27a; }
    #tabs button { border-radius:16px; }
    #tabs button.chosen { background:#ffe27a; transform:translateY(-4px); }
    .spark { font-size:30px; pointer-events:none; animation:spark .9s ease-out forwards; transform-box:fill-box; transform-origin:center; }
    @keyframes spark { from { opacity:1; transform:scale(.4); } to { opacity:0; transform:scale(1.7) translateY(-14px); } }
  `;
  document.head.append(css);

  const screen = document.createElement("div");
  screen.id = "makeover";
  screen.innerHTML = `<svg id="girl" viewBox="0 -5 300 400" role="img" aria-label="girl"></svg><div id="tray"></div><div id="tabs"></div>`;
  const svg = screen.querySelector("#girl"), tray = screen.querySelector("#tray"), tabs = screen.querySelector("#tabs");

  let which = 0, tab = "lips", look, happyTimer;
  const fresh = () => ({ lips:null, cheeks:null, eyes:null, nails:null, hair:null, extras:new Set() });

  // Where the sparkles land for each tab, in drawing units.
  const SPOTS = { lips:[[150,222]], cheeks:[[96,196],[204,196]], eyes:[[115,140],[185,140]], nails:[[46,315],[254,315]],
                  hair:[[75,75],[225,75],[150,55]], extras:[[150,40],[60,205],[240,205]] };

  function draw(mood = "calm") { svg.innerHTML = art(GIRLS[which], look, mood); }
  function sparkle(spots, symbol = "✨") {
    if (window.Evening?.dusk()) return;
    for (const [x, y] of spots)
      svg.insertAdjacentHTML("beforeend", `<text class="spark" x="${x}" y="${y}" text-anchor="middle">${symbol}</text>`);
  }
  function react(spots, symbol) {
    clearTimeout(happyTimer);
    draw("happy"); sparkle(spots, symbol);
    happyTimer = setTimeout(() => { draw(); sparkle(spots, symbol); }, 650);
  }

  // Buttons respond the moment a finger lands.
  function tap(button, action) {
    button.addEventListener("pointerdown", () => { wake(); action(); });
    button.addEventListener("pointerup", wake);
  }
  function make(parent, label, content) {
    const button = document.createElement("button");
    button.setAttribute("aria-label", label);
    button.innerHTML = content;
    parent.append(button);
    return button;
  }

  function fillTray() {
    tray.textContent = "";
    if (tab === "extras") {
      for (const [name, symbol] of Object.entries(EXTRAS)) {
        const button = make(tray, name, symbol);
        button.classList.toggle("worn", look.extras.has(name));
        tap(button, () => {
          look.extras.has(name) ? look.extras.delete(name) : look.extras.add(name);
          button.classList.toggle("worn", look.extras.has(name));
          tone(600,1200,.15,0,"triangle");
          react(SPOTS.extras, "★");
        });
      }
      return;
    }
    for (const [name, colour] of Object.entries(tab === "hair" ? HAIR : COLOURS)) {
      const button = make(tray, name, "");
      button.style.background = colour;
      tap(button, () => {
        look[tab] = name;
        tone(500,900,.12); tone(900,1400,.12,.1);
        react(SPOTS[tab]);
      });
    }
  }

  for (const [name, symbol] of [["lips","💄"],["cheeks","🌸"],["eyes","👁️"],["nails","💅"],["hair","💇‍♀️"],["extras","👑"]]) {
    const button = make(tabs, name, symbol);
    if (name === tab) button.className = "chosen";
    tap(button, () => {
      tab = name; pop();
      for (const other of tabs.children) other.classList.toggle("chosen", other === button);
      fillTray(); sparkle(SPOTS[name]);
    });
  }

  function corner(label, symbol, left) {
    const button = make(screen, label, symbol);
    button.className = "corner";
    button.style.left = left;
    return button;
  }
  const home = corner("home from makeover", "🏠", "10px");
  const wipe = corner("wash it off", "🧼", "calc(37% - 33px)");
  const mirror = corner("show the look", "🪞", "calc(63% - 33px)");
  const next = corner("next girl", "➡️", "calc(100% - 76px)");

  // Leaving needs two taps, so a stray tap does nothing.
  let leaving;
  tap(home, () => {
    if (home.classList.contains("armed")) {
      clearTimeout(leaving);
      home.classList.remove("armed");
      screen.classList.remove("on");
      menu.classList.remove("off");
      return;
    }
    home.classList.add("armed"); pop();
    leaving = setTimeout(() => home.classList.remove("armed"), 2000);
  });
  function start(girl) { which = girl; look = fresh(); clearTimeout(happyTimer); draw(); fillTray(); }
  tap(wipe, () => {
    look = fresh(); fillTray();
    noise(.5, 0); [700,900,1100].forEach((f,i) => tone(f,f*1.5,.08,i*.12));
    react([[100,120],[200,140],[130,220],[60,320],[240,320],[190,70]], "🫧");
  });
  tap(mirror, () => {
    window.Evening?.roundEnd();
    yay();
    svg.classList.add("show", "wiggle");
    react([[40,60],[260,60],[30,200],[270,200],[150,10],[90,390],[210,390]], "💖");
    setTimeout(() => svg.classList.remove("show", "wiggle"), 1400);
  });
  tap(next, () => { window.Evening?.roundEnd(); start((which + 1) % GIRLS.length); tone(300,900,.25); sparkle(SPOTS.hair); });
  tap(svg, () => {
    [800,1000,900,1200].forEach((f,i) => tone(f,f*1.1,.09,i*.1,"triangle"));
    svg.classList.add("wiggle"); setTimeout(() => svg.classList.remove("wiggle"), 900);
    react(SPOTS.cheeks, "♥");
  });

  document.body.append(screen);
  const menu = document.getElementById("menu");
  const choice = make(menu, "makeover", "💄");
  choice.addEventListener("pointerdown", () => { wake(); pop(); });
  choice.addEventListener("click", () => { menu.classList.add("off"); screen.classList.add("on"); start(which); });
})();
