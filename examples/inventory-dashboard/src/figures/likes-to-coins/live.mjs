/**
 * Likes → coins: the live page. One loop steps the model (./model.mjs) and writes the DOM through
 * attributes: tokens move between painter's layers as their phase changes, the kicker and the ram
 * slide (rodOut clips held still), the fly bar turns, the dial needle runs down, the belt slats
 * travel. The readout is read from the same model instant.
 *
 * Plain JS so the build can inline it into the standalone preview (imports and `export` stripped).
 */
import { iso, depthOf, translateAlong, holdStill, axisVector, extrude, solidSvg, lineOnTop } from "../../../../shared/anatomy-kit/iso-kit.mjs";
import { machine, runTo, readoutOf, windowLeft, T } from "./model.mjs";
import * as V from "./view.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";
const PREWARM = 14; // s: start with likes already on the belt
const PRESS_DROP = V.PRESS.armZ - V.PRESS.ramLen - 3 - V.PRESS.dieTop - V.COIN_H; // ram travel to the coin

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const easeIn = (v) => { const t = clamp01(v); return t * t; };
const easeOut = (v) => { const t = clamp01(v); return 1 - (1 - t) * (1 - t); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/**
 * Mount the figure. `figure` is the element that holds the plate (stage, svg, readout).
 * `startAt` (seconds) starts the machine further on, for checks; the page starts at PREWARM.
 * Returns a function that stops everything.
 */
export function mount(figure, DATA, { startAt } = {}) {
  const P = DATA.P;
  const stage = figure.querySelector(".lk-stage");
  const svg = stage.querySelector("svg");
  const readout = figure.querySelector("[data-readout]");
  const part = (name) => svg.querySelector(`[data-part="${name}"]`);
  const layers = {};
  for (const el of svg.querySelectorAll("[data-layer]")) layers[el.getAttribute("data-layer")] = el;
  const slats = part("slats");
  const needle = part("needle");
  const lens = part("lens");
  const paddle = part("paddle");
  const ram = part("ram");
  const screw = part("screw");
  const fly = part("fly");
  const bar = part("bar");
  const ballA = part("ballA");
  const ballB = part("ballB");
  const still = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  let sim = machine(DATA.geo, { seed: DATA.seed });
  runTo(sim, still.matches ? DATA.stillAt : startAt ?? PREWARM);

  const nodes = new Map(); // token id → { el, layer, key }
  const coinNodes = new Map();
  let lastBar = null;

  /* ---------------------------------------------------------- tokens */
  function nodeFor(map, id, template) {
    let n = map.get(id);
    if (!n) {
      const el = document.createElementNS(SVG_NS, "g");
      el.setAttribute("class", map === coinNodes ? "lk-coin" : "lk-token");
      el.innerHTML = template;
      n = { el, layer: null, key: 0 };
      map.set(id, n);
    }
    return n;
  }

  /** Put a node into a layer; sorted layers keep their children in depth order. */
  function place(n, layerName, key, sorted) {
    const host = layers[layerName];
    if (n.layer === layerName && (!sorted || n.key === key)) return;
    n.layer = layerName;
    n.key = key;
    n.el.setAttribute("data-k", String(key));
    if (!sorted) { host.appendChild(n.el); return; }
    let before = null;
    for (const child of host.children) {
      if (child !== n.el && Number(child.getAttribute("data-k")) > key) { before = child; break; }
    }
    host.insertBefore(n.el, before);
  }

  const heapAt = (tok) => {
    const heap = DATA.heaps[tok.heap];
    return tok.slot >= 0 ? heap[tok.slot] : heap[heap.length - 1 - (tok.id % 6)];
  };
  const stackAt = (index) => [V.COL.cx, V.COL.cy, V.Z_STACK + index * V.TOKEN_H];
  const pushOf = (age) => (age < 0.25 ? easeOut(age / 0.25) : age < 0.3 ? 1 : 1 - ease((age - 0.3) / 0.4)) * V.PADDLE.stroke;

  /** Where a token is and which layer draws it. */
  function poseOf(tok, m) {
    const age = m.time - tok.t0;
    switch (tok.phase) {
      case "fall":
        return { at: [V.X_DROP, 0, mix(V.HOPPER.zThroat - V.TOKEN_H, V.Z_BELT, easeIn(age / T.fall))], layer: "belt" };
      case "belt":
        return { at: [tok.x, 0, V.Z_BELT], layer: "belt" };
      case "knock": {
        const plateFront = V.PADDLE.plateY + V.PADDLE.plateT + pushOf(Math.min(age, 0.25));
        const pushed = [V.X_PADDLE, Math.max(0, plateFront + V.TOKEN_W / 2), V.Z_BELT + (plateFront > 9 ? 1.2 : 0)];
        if (age < 0.25) return { at: pushed, layer: "knock" };
        const f = (age - 0.25) / (T.knock - 0.25);
        const end = heapAt(tok);
        return { at: [mix(pushed[0], end[0], ease(f)), mix(pushed[1], end[1], easeOut(f)), mix(pushed[2], end[2], easeIn(f))], layer: "knock" };
      }
      case "drop": {
        const f = age / T.drop;
        const end = stackAt(tok.index);
        return { at: [mix(V.X_END, end[0], easeOut(f)), 0, mix(V.Z_BELT, end[2], easeIn(f)) + 7 * Math.sin(Math.PI * clamp01(f)) * (1 - f)], layer: "stack" };
      }
      case "stacked":
        return { at: stackAt(tok.index), layer: "stack" };
      case "pay":
      case "expire": {
        const chute = tok.phase === "pay" ? V.PAY_CHUTE : V.EXPIRE_CHUTE;
        const lift = [0, 0, tok.index * V.TOKEN_H];
        const start = stackAt(tok.index);
        const f = age / T.slide;
        if (f < 0.25) return { at: mix3(start, mix3(chute.from, chute.from, 0).map((v, i) => v + lift[i]), ease(f / 0.25)), layer: "stack" };
        const along = mix3(chute.from, chute.to, easeIn((Math.min(f, 1) - 0.25) / 0.75)).map((v, i) => v + lift[i]);
        if (tok.phase === "pay" || f <= 1) return { at: along, layer: tok.phase === "pay" ? "pay" : "expire" };
        const g = (age - T.slide) / 0.45; // expire: off the chute's end, into the heap
        const end = heapAt(tok);
        return { at: [mix(along[0], end[0], ease(g)), mix(along[1], end[1], ease(g)), mix(along[2], end[2], easeIn(g))], layer: "knock" };
      }
      case "die": {
        const top = V.PRESS.dieTop;
        const ramBottom = V.PRESS.armZ - V.PRESS.ramLen - 3 - ramTravel(m);
        const height = Math.max(V.COIN_H, Math.min(10 * V.TOKEN_H, ramBottom - top));
        const squash = height / (10 * V.TOKEN_H);
        return { at: [V.PRESS.die[0], V.PRESS.die[1], top + tok.index * V.TOKEN_H * squash], layer: "pay", fade: clamp01((squash - 0.12) / 0.3) };
      }
      case "pile":
        return { at: heapAt(tok), layer: "pile", fade: tok.slot < 0 ? 1 - clamp01(age / T.settle) : 1 };
      default:
        return null;
    }
  }

  function ramTravel(m) {
    const p = m.press;
    const age = m.time - p.t0;
    if (p.state === "stamp") return easeIn(age / T.stamp) * PRESS_DROP;
    if (p.state === "lift") return (1 - ease((age - T.stamp) / T.lift)) * PRESS_DROP;
    return 0;
  }

  /* ------------------------------------------------------------- draw */
  let lastText = "";
  function draw() {
    const m = sim.m;
    const seen = new Set();
    for (const tok of m.tokens) {
      const pose = poseOf(tok, m);
      if (!pose) continue;
      seen.add(tok.id);
      const n = nodeFor(nodes, tok.id, DATA.token);
      const key = Math.round(depthOf(pose.at, P) * 100) / 100;
      const sorted = pose.layer === "pile";
      place(n, pose.layer, sorted ? key : 0, sorted);
      n.el.setAttribute("transform", translateAlong(P, pose.at));
      if (tok.eligible && tok.revealed && !tok.expired) n.el.setAttribute("data-accent", "");
      else n.el.removeAttribute("data-accent");
      const fade = pose.fade ?? 1;
      if (fade < 1) n.el.setAttribute("opacity", fade.toFixed(2));
      else n.el.removeAttribute("opacity");
    }
    for (const [id, n] of nodes) if (!seen.has(id)) { n.el.remove(); nodes.delete(id); }

    // Coins: down the slide, then into the tray.
    const coinSeen = new Set();
    for (const coin of m.coins) {
      coinSeen.add(coin.id);
      const n = nodeFor(coinNodes, coin.id, DATA.coin);
      const slot = coin.slot >= 0 ? DATA.traySlots[coin.slot] : DATA.traySlots[DATA.traySlots.length - 1];
      const from = [V.PRESS.die[0], V.PRESS.die[1], V.PRESS.dieTop];
      const age = m.time - coin.t0;
      const where = coin.phase === "eject" ? [mix(from[0], slot[0], ease(age / T.eject)), mix(from[1], slot[1], easeIn(age / T.eject)), mix(from[2], slot[2], easeIn(age / T.eject))] : slot;
      place(n, "coins", Math.round(depthOf(where, P) * 100) / 100, true);
      n.el.setAttribute("transform", translateAlong(P, where));
      const fade = coin.phase === "tray" && coin.slot < 0 ? 1 - clamp01(age / T.settle) : 1;
      if (fade < 1) n.el.setAttribute("opacity", fade.toFixed(2)); else n.el.removeAttribute("opacity");
    }
    for (const [id, n] of coinNodes) if (!coinSeen.has(id)) { n.el.remove(); coinNodes.delete(id); }

    // Belt slats travel with the belt.
    const pitch = 7;
    const shift = (m.time * m.rules.beltSpeed) % pitch;
    const lines = [];
    for (let x = V.BELT.x0 + V.ROLLER_R + shift; x < V.BELT.x1 - V.ROLLER_R; x += pitch) lines.push(lineOnTop([x, V.BELT.y0], [x, V.BELT.y1], V.Z_BELT, P));
    slats.setAttribute("d", lines.join(""));

    // Kicker: the newest knock drives the rod.
    const knocks = m.tokens.filter((t) => t.phase === "knock");
    const newest = knocks.length ? Math.min(...knocks.map((t) => m.time - t.t0)) : Infinity;
    const push = newest < T.knock ? pushOf(newest) : 0;
    const kick = axisVector(P, [0, push, 0]);
    paddle.setAttribute("transform", `translate(${kick[0].toFixed(2)} ${kick[1].toFixed(2)})`);
    holdStill(paddle, kick);

    // Press: ram and screw go down together; the fly bar turns three quarters of a turn per stroke.
    const travel = ramTravel(m);
    const down = axisVector(P, [0, 0, -travel]);
    const move = `translate(${down[0].toFixed(2)} ${down[1].toFixed(2)})`;
    ram.setAttribute("transform", move);
    holdStill(ram, down);
    screw.setAttribute("transform", move);
    holdStill(screw, down);
    drawFly(0.6 + (travel / PRESS_DROP) * Math.PI * 1.5);

    // Payout dial: runs down from the first heart in the column.
    const left = windowLeft(m) / m.rules.window;
    const angle = (1 - left) * Math.PI * 2;
    const { cx, cy, r, z, h } = V.DIAL;
    needle.setAttribute("d", lineOnTop([cx - Math.sin(angle) * 2.4, cy + Math.cos(angle) * 2.4], [cx + Math.sin(angle) * (r - 3.4), cy - Math.cos(angle) * (r - 3.4)], z + h + 0.2, P));

    // The lens flashes while a heart is under it.
    const reading = m.tokens.some((t) => t.phase === "belt" && Math.abs(t.x - V.X_SENSOR) < 4);
    if (reading) lens.setAttribute("data-on", ""); else lens.removeAttribute("data-on");

    const text = readoutOf(m);
    if (text !== lastText) { readout.textContent = text; lastText = text; }
  }

  /** The fly bar (rebuilt: it turns about z) and its two balls, far ball first. */
  function drawFly(theta) {
    const Q = V.PRESS;
    const [dx, dy] = Q.die;
    const rounded = Math.round(theta * 200) / 200;
    if (rounded === lastBar) return;
    lastBar = rounded;
    const c = Math.cos(theta), s = Math.sin(theta);
    const half = Q.barLen, w = 1.6;
    const ring = [[-half, -w], [half, -w], [half, w], [-half, w]].map(([u, v]) => [dx + u * c - v * s, dy + u * s + v * c]);
    bar.innerHTML = solidSvg(extrude(ring, Q.screwTop + 1.2, 2.6, P), { tone: "mid" });
    const a = [dx + half * c, dy + half * s, Q.screwTop + 2.5];
    const b = [dx - half * c, dy - half * s, Q.screwTop + 2.5];
    ballA.setAttribute("transform", translateAlong(P, a));
    ballB.setAttribute("transform", translateAlong(P, b));
    const [far, near] = depthOf(a, P) < depthOf(b, P) ? [ballA, ballB] : [ballB, ballA];
    if (fly.firstElementChild !== far || fly.lastElementChild !== near) { fly.appendChild(far); fly.appendChild(bar); fly.appendChild(near); }
  }

  /* ------------------------------------------------------------ loop */
  let frame = 0, last = 0, paused = false, visible = typeof IntersectionObserver === "undefined";
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (!paused && !still.matches) sim.step(dt);
    draw();
    frame = visible && !paused && !still.matches ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame && visible && !paused && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };

  let observer = null;
  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" });
    observer.observe(stage);
  }

  function describe() {
    const rate = Math.round(sim.m.rules.passRate * 100);
    stage.setAttribute("aria-valuenow", String(rate));
    stage.setAttribute("aria-valuetext", `Sensor passes ${rate}% of likes${paused ? ", paused" : ""}`);
  }
  function setPaused(next) { paused = next; describe(); if (!paused) run(); }
  function onKey(event) {
    if (event.key === " " || event.key === "Enter") { event.preventDefault(); setPaused(!paused); return; }
    let rate = sim.m.rules.passRate;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") rate += event.shiftKey ? 0.1 : 0.05;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") rate -= event.shiftKey ? 0.1 : 0.05;
    else if (event.key === "Home") rate = 0.05;
    else if (event.key === "End") rate = 0.6;
    else return;
    event.preventDefault();
    sim.m.rules.passRate = Math.round(Math.min(0.6, Math.max(0.05, rate)) * 100) / 100;
    describe();
  }
  const onClick = () => setPaused(!paused);
  stage.addEventListener("keydown", onKey);
  stage.addEventListener("click", onClick);
  const onStill = () => { if (still.matches) { sim = runTo(machine(DATA.geo, { seed: DATA.seed }), DATA.stillAt); draw(); } else run(); };
  still.addEventListener?.("change", onStill);

  describe();
  draw();
  run();

  return () => {
    cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    stage.removeEventListener("keydown", onKey);
    stage.removeEventListener("click", onClick);
    still.removeEventListener?.("change", onStill);
    for (const n of nodes.values()) n.el.remove();
    for (const n of coinNodes.values()) n.el.remove();
  };
}

/** For checks: where a world point lands on screen (the same projection the page draws with). */
export const screenOf = (point, P) => iso(point, P);
