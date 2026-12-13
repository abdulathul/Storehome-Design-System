/**
 * Likes → coins: the true model. Pure (no DOM), deterministic, shared by the build (still frame,
 * seed choice, caption numbers) and the live page (every moving part and the readout).
 *
 * One like leaves the hopper every DROP_EVERY seconds and rides the belt. The sensor reads it:
 * a share PASS_RATE is eligible. The paddle knocks every ineligible heart into the waste bin.
 * Eligible hearts drop into the counting column. The first one opens a payout window of WINDOW
 * seconds; THRESHOLD hearts before it runs out are stamped into one coin, otherwise the short
 * stack expires into the bin. % lost = wasted / likes in.
 */

export const RULES = {
  dropEvery: 0.8, // s between likes
  passRate: 0.3, // share the sensor passes
  threshold: 10, // hearts per coin
  window: 24, // s payout window, from the first heart in the column
  beltSpeed: 34, // world units per second
};

/** Phase durations, seconds. */
export const T = {
  fall: 0.35, // hopper throat → belt
  knock: 0.75, // paddle push (0–0.25 s) + fall into the bin
  drop: 0.7, // belt end → top of the stack
  slide: 0.95, // stack down a chute
  stamp: 0.35, // ram down
  lift: 0.6, // ram back up
  eject: 0.7, // coin down the slide into the tray
  settle: 0.9, // a token landing on a full pile merges into it
};

/** mulberry32: small, fast, seedable. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A running machine. `geo` holds the x positions the model needs (sensor, paddle, belt end) and
 * the counts of pile slots per heap ({ knock, expire }) and tray slots; everything else about where things are drawn lives in the view.
 */
export function machine(geo, { seed = 7, rules = RULES } = {}) {
  const random = rng(seed);
  const m = {
    rules: { ...rules },
    time: 0,
    nextDrop: 0,
    nextId: 0,
    tokens: [], // { id, eligible, revealed, phase, t0, x, slot, index, stackId, fade }
    column: { count: 0, opened: -1, state: "idle", stackId: 0, clearAt: 0 }, // idle | open | paying | expiring
    press: { state: "rest", t0: 0, coins: 0 },
    coins: [], // { id, phase, t0, slot }
    pileUsed: { knock: 0, expire: 0 },
    trayUsed: 0,
    counts: { likes: 0, wasted: 0, coins: 0 },
    events: [], // short log for the live page: { type, at }
  };

  const beltTime = (from, to) => (to - from) / m.rules.beltSpeed;

  /** Knocked hearts heap up under the paddle, expired stacks under the expiry chute. */
  function landInPile(tok, heap) {
    tok.heap = heap;
    tok.slot = m.pileUsed[heap] < geo.pileSlots[heap] ? m.pileUsed[heap]++ : -1; // -1: that heap is full; the token merges
  }

  function step(dt) {
    m.time += dt;
    const now = m.time;
    const r = m.rules;

    // New like out of the hopper.
    while (now >= m.nextDrop) {
      const eligible = random() < r.passRate;
      m.tokens.push({ id: m.nextId++, eligible, revealed: false, phase: "fall", t0: m.nextDrop });
      m.counts.likes++;
      m.nextDrop += r.dropEvery;
    }

    for (const tok of m.tokens) {
      const age = now - tok.t0;
      switch (tok.phase) {
        case "fall":
          if (age >= T.fall) { tok.phase = "belt"; tok.t0 += T.fall; tok.x = geo.xDrop; }
          break;
        case "belt": {
          tok.x = geo.xDrop + age * r.beltSpeed;
          if (!tok.revealed && tok.x >= geo.xSensor) tok.revealed = true;
          if (!tok.eligible && tok.x >= geo.xPaddle) {
            tok.phase = "knock"; tok.t0 += beltTime(geo.xDrop, geo.xPaddle); tok.x = geo.xPaddle;
            landInPile(tok, "knock"); m.counts.wasted++; m.events.push({ type: "knock", at: tok.t0 });
          } else if (tok.eligible && tok.x >= geo.xEnd) {
            tok.phase = "drop"; tok.t0 += beltTime(geo.xDrop, geo.xEnd); tok.x = geo.xEnd;
            const c = m.column;
            if (c.state === "idle") { c.state = "open"; c.opened = tok.t0 + T.drop; c.count = 0; }
            tok.stackId = c.stackId;
            tok.index = c.count++;
          }
          break;
        }
        case "knock":
          if (age >= T.knock) { tok.phase = "pile"; tok.t0 += T.knock; }
          break;
        case "drop":
          if (age >= T.drop) { tok.phase = "stacked"; tok.t0 += T.drop; }
          break;
        case "pay":
          if (age >= T.slide) { tok.phase = "die"; tok.t0 += T.slide; }
          break;
        case "expire":
          if (age >= T.slide + 0.45) { tok.phase = "pile"; tok.t0 += T.slide + 0.45; }
          break;
        default:
          break;
      }
    }

    // Column: payout or expiry.
    const c = m.column;
    if (c.state === "open") {
      const stacked = m.tokens.filter((t) => t.stackId === c.stackId && (t.phase === "stacked" || t.phase === "drop"));
      const landed = stacked.filter((t) => t.phase === "stacked").length;
      if (landed >= r.threshold) {
        c.state = "paying"; c.clearAt = now;
        for (const t of stacked) if (t.phase === "stacked") { t.phase = "pay"; t.t0 = now; }
        m.press.state = "waiting"; m.press.t0 = now + T.slide;
        m.events.push({ type: "pay", at: now });
      } else if (now - c.opened >= r.window && landed > 0) {
        c.state = "expiring"; c.clearAt = now;
        for (const t of stacked) {
          if (t.phase === "stacked") { t.phase = "expire"; t.t0 = now; t.expired = true; landInPile(t, "expire"); m.counts.wasted++; }
        }
        m.events.push({ type: "expire", at: now });
      }
    } else if ((c.state === "paying" || c.state === "expiring") && now - c.clearAt >= T.slide) {
      // The stack has left; hearts still dropping start the next stack.
      c.stackId++; c.state = "idle"; c.count = 0;
      const late = m.tokens.filter((t) => t.phase === "drop" && t.stackId === c.stackId - 1);
      if (late.length) {
        c.state = "open"; c.opened = Math.min(...late.map((t) => t.t0 + T.drop));
        late.forEach((t, i) => { t.stackId = c.stackId; t.index = i; });
        c.count = late.length;
      }
    }

    // Press: stamp, lift, eject.
    const p = m.press;
    if (p.state === "waiting" && now >= p.t0) { p.state = "stamp"; }
    if (p.state === "stamp" && now >= p.t0 + T.stamp) {
      p.state = "lift";
      m.tokens = m.tokens.filter((t) => t.phase !== "die");
      m.counts.coins++;
      m.coins.push({ id: m.counts.coins, phase: "eject", t0: now, slot: m.trayUsed < geo.traySlots ? m.trayUsed++ : -1 });
      m.events.push({ type: "coin", at: now });
    }
    if (p.state === "lift" && now >= p.t0 + T.stamp + T.lift) p.state = "rest";
    for (const coin of m.coins) if (coin.phase === "eject" && now - coin.t0 >= T.eject) { coin.phase = "tray"; coin.t0 += T.eject; }

    // Tokens that landed on a full pile merge into it; coins on a full tray likewise.
    m.tokens = m.tokens.filter((t) => !(t.phase === "pile" && t.slot === -1 && now - t.t0 > T.settle));
    m.coins = m.coins.filter((c2) => !(c2.phase === "tray" && c2.slot === -1 && now - c2.t0 > T.settle));
    if (m.events.length > 20) m.events.splice(0, m.events.length - 20);
  }

  return { m, step };
}

/** Readout text, from the same instant of the same source. */
export function readoutOf({ counts }) {
  const lost = counts.likes ? Math.round((counts.wasted / counts.likes) * 100) : 0;
  return `likes ${counts.likes} · wasted ${counts.wasted} · coins ${counts.coins} · ${lost}% lost`;
}

/** Seconds left on the payout dial (the full window while the column is empty). */
export function windowLeft(m) {
  const c = m.column;
  if (c.state !== "open") return c.state === "idle" ? m.rules.window : 0;
  return Math.max(0, m.rules.window - (m.time - c.opened));
}

/** Run a machine forward to `seconds`, at the live page's frame rate. */
export function runTo(sim, seconds, fps = 60) {
  while (sim.m.time < seconds) sim.step(Math.min(1 / fps, seconds - sim.m.time));
  return sim;
}
