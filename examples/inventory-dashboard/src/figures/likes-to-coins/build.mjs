/**
 * Builds the "likes → coins" figure (Fig 1 on the Inventory app's Website page).
 *
 *   node examples/inventory-dashboard/src/figures/likes-to-coins/build.mjs
 *
 * Writes:
 *   art.generated.mjs        the card markup and the live data, imported by the React page
 *   preview/likes-to-coins(-light).html   standalone pages for the anatomy skill's checks
 *
 * Concept: the object is the explanation. Likes are heart tokens on a production line; a sensor
 * and a paddle throw most of them into a long waste bin; only ten eligible hearts inside one
 * payout window are worth one coin. Every number on the card comes from ./model.mjs.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../../../shared/anatomy-kit/iso-kit.mjs";
import * as G from "../../../../shared/anatomy-kit/lathe.mjs";
import { RULES, machine, runTo, readoutOf } from "./model.mjs";
import * as V from "./view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const KIT = join(HERE, "../../../../shared/anatomy-kit");
const { P } = V;
const SEED = 16; // first window expires with 9 of 10, the second pays (see model.mjs)

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const at = (point) => k.iso(point, P);
const depth = (point) => k.depthOf(point, P);
const byDepth = (points) => [...points].sort((a, b) => depth([a[0], a[1], 0]) - depth([b[0], b[1], 0]));
const slab = (plan, z, h, steps = 3, bevel = 0) => k.slabOf(plan, z, h, P, steps, bevel);
const box = (x0, y0, x1, y1, r = 1) => ({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r });
const screw = (x, y, z, r = 1.6) => L(k.ring(x, y, r, z, P, 14), { tone: "lo" }) + D([at([x, y, z])], { size: 0.45 });
const layer = (name) => `<g data-layer="${name}"></g>`;

/* ---------------------------------------------------------------- base */
function base() {
  const B = V.BASE;
  const out = [`<path class="iso-halo" d="${k.haloOf(B, -V.BASE_H - V.FOOT_H, V.BASE_H, P)}"/>`];
  const feet = byDepth([...k.corners(B, 24), [B.x + B.w / 2, B.y + 24], [B.x + B.w / 2, B.y + B.d - 24]]);
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -V.BASE_H - V.FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -V.BASE_H - V.FOOT_H + 1.6, V.FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(slab(B, -V.BASE_H, V.BASE_H, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(B, 5), 0, P), { tone: "lo" }));
  for (const [x, y] of k.corners(B, 11)) out.push(screw(x, y, 0, 2.2));
  // Ruler strip along the front edge, and a label plate.
  const strip = { x: B.x + 20, y: B.y + B.d - 13, w: 170, d: 6, r: 1 };
  out.push(S(slab(strip, 0, 0.6), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.4, 0.6, [2, 3.4], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  const label = { x: B.x + B.w - 66, y: B.y + 14, w: 46, d: 12, r: 1.5 };
  out.push(S(slab(label, 0, 0.8, 4), { tone: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(label, 1.6), 0.8, P, 4), { tone: "faint" }));
  [34, 26, 18].forEach((len, i) => out.push(L(k.lineOnTop([label.x + 7, label.y + 3 + i * 3], [label.x + 7 + len, label.y + 3 + i * 3], 0.8, P), { tone: "lo", free: true })));
  out.push(D([at([label.x + 3, label.y + 6, 0.8]), at([label.x + label.w - 3, label.y + 6, 0.8])], { size: 0.45 }));
  return out;
}

/* ------------------------------------------------- back row: supports, motor, dial */
function hopperSupports() {
  const H = V.HOPPER;
  const out = [];
  for (const x of [H.cx - 14, H.cx + 14]) {
    out.push(S(k.cylinder(x, -32, 5, 0, 3, P, 24), { tone: "mid" }));
    out.push(S(slab(box(x - 2.4, -34.4, x + 2.4, -29.6, 1), 3, H.zTop - 6, 3, 0.4), { tone: "mid" }));
    out.push(screw(x, -32, 0.01 + 3, 1.1));
  }
  // Brackets from the posts to the hopper's back face.
  for (const z of [H.zBody + 4, H.zTop - 10]) out.push(S(slab(box(H.cx - 16.4, -29.6, H.cx + 16.4, -H.body / 2, 1), z, 4, 3, 0.4), { tone: "mid" }));
  return out;
}

function motor() {
  const out = [];
  const M = box(-134, -40, -108, -20, 3);
  out.push(S(slab(box(-136, -22, -106, -15, 1), 30, 4, 3, 0.4), { tone: "mid" })); // bracket from the back legs
  out.push(S(slab(M, 34, 18, 4, 0.6), { tone: "mid", inner: L([38, 42, 46].map((z) => k.sideSeam(M, z, P, 4)).join(""), { tone: "faint" }) }));
  out.push(D(k.corners(M, 3).map(([x, y]) => at([x, y, 52])), { size: 0.45 }));
  const F = G.frameAlong([-108, -30, 43], [1, 0, 0]);
  out.push(S(G.disc(0, 5, 6.5, F, P), { tone: "mid" }));
  out.push(S(G.disc(5, 9, 3, F, P), { tone: "hi" }));
  out.push(L(G.circleOf(F, 9, 1.4, P), { tone: "lo" }));
  return out;
}

function sensorBackPost() {
  const x = V.X_SENSOR;
  return [
    S(k.cylinder(x, -24, 5, 0, 3, P, 24), { tone: "mid" }),
    S(slab(box(x - 2.6, -26.6, x + 2.6, -21.4, 1), 3, 89, 3, 0.4), { tone: "mid" }),
    // Junction box on the post, where the sensor cable lands.
    S(slab(box(x - 5, -31, x + 5, -26.6, 1), 76, 10, 3, 0.4), { tone: "mid" }),
    D([at([x - 3, -31, 84]), at([x + 3, -31, 84])], { size: 0.4 }),
  ];
}

function paddleDrive() {
  const Q = V.PADDLE;
  const out = [];
  const postY = (Q.body.y0 + Q.body.y1) / 2;
  out.push(S(k.cylinder(Q.px, postY, 5.4, 0, 3, P, 24), { tone: "mid" }));
  out.push(S(slab(box(Q.px - 2.4, postY - 2.4, Q.px + 2.4, postY + 2.4, 1), 3, Q.axisZ - Q.body.r - 3, 3, 0.4), { tone: "mid" }));
  // Clamp band under the cylinder, and the cylinder body with its end caps.
  out.push(S(slab(box(Q.px - 5, postY - 3, Q.px + 5, postY + 3, 1), Q.axisZ - Q.body.r - 2.6, 2.6, 3, 0.3), { tone: "lo" }));
  const F = G.frameAlong([Q.px, Q.body.y0, Q.axisZ], [0, 1, 0]);
  const len = Q.body.y1 - Q.body.y0;
  out.push(S(G.disc(0, 2.4, Q.body.r + 0.8, F, P), { tone: "mid" }));
  out.push(S(G.disc(2.4, len - 2.4, Q.body.r, F, P), { tone: "mid", inner: L(G.arcOf(F, len / 2, Q.body.r, P), { tone: "faint" }) }));
  out.push(S(G.disc(len - 2.4, len, Q.body.r + 0.8, F, P), { tone: "mid" }));
  out.push(D(G.dotsOf(F, len, Q.body.r - 0.6, 4, P, { all: true, phase: Math.PI / 4 }), { size: 0.4 }));
  // Air line from the cylinder's back cap down to the base.
  out.push(k.wireSvg(at([Q.px, Q.body.y0 + 1, Q.axisZ + Q.body.r + 0.6]), at([Q.px - 10, Q.body.y0 - 4, 0]), { via: [at([Q.px - 2, Q.body.y0 - 2, Q.axisZ + 8]), at([Q.px - 10, Q.body.y0 - 4, Q.axisZ])], tone: "lo", size: 1 }));
  return out;
}

/** The kicker's rod and paddle plate, moved by the live page (rodOut: clipped at the gland). */
function paddle() {
  const Q = V.PADDLE;
  const F = G.frameAlong([Q.px, Q.gland, Q.axisZ], [0, 1, 0]);
  const rod = G.rodOut(F, 0, Q.plateY - Q.gland, Q.rodR, P, { stroke: Q.stroke });
  const plate = box(Q.px - Q.plateW / 2, Q.plateY, Q.px + Q.plateW / 2, Q.plateY + Q.plateT, 0.6);
  const plateArt = S(slab(plate, Q.plateZ0, Q.plateZ1 - Q.plateZ0, 3, 0.4), { tone: "hi", crease: "lo" });
  const bolts = D([at([Q.px - 4, Q.plateY + Q.plateT, Q.plateZ1 - 2]), at([Q.px + 4, Q.plateY + Q.plateT, Q.plateZ1 - 2])], { size: 0.4 });
  return `<clipPath id="lk-rod-clip"><path data-hold d="${rod.clip}"/></clipPath><g data-part="paddle"><g clip-path="url(#lk-rod-clip)">${S(rod.paths, { tone: "hi", crease: "none" })}</g>${plateArt}${bolts}</g>`;
}

function dial() {
  const { cx, cy, r, z, h } = V.DIAL;
  const top = z + h;
  const out = [];
  out.push(S(k.cylinder(cx, cy, 6, 0, 3, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(cx, cy, 2.6, 3, z - 3, P, 16), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(cx, cy, r, z, h, P, 64, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(cx, cy, r, top - 2.8, top, 72, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(cx, cy, r, top - 2.8, P, 40), { tone: "faint" }));
  out.push(L(k.ring(cx, cy, r - 2, top, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(cx, cy, r - 2.6, 24, 6, top, [1.1, 2.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(S(slab(box(cx - 1.6, cy + r - 1, cx + 1.6, cy + r + 3, 0.8), z + 1.5, 3), { tone: "mid" })); // crown
  out.push(L(k.ring(cx, cy, 1.4, top, P, 16), { tone: "mid" }));
  return out;
}

/* ------------------------------------------------------------- conveyor */
const LEGS = [-142, -32, 56];

function conveyorBack() {
  const out = [];
  for (const x of LEGS) {
    out.push(S(k.cylinder(x, -13, 4, 0, 2, P, 20), { tone: "lo" }));
    out.push(S(slab(box(x - 2, -15, x + 2, -11, 0.8), 2, 50, 3, 0.4), { tone: "mid" }));
  }
  const back = box(V.BELT.x0 + 4, -15, V.BELT.x1 - 4, -11, 1);
  out.push(S(slab(back, 52, V.Z_BELT + V.LIP - 52, 3, 0.4), { tone: "mid", inner: L(k.sideSeam(back, 60, P, 3), { tone: "faint" }) }));
  out.push(D([-120, -60, 0, 50].map((x) => at([x, -13, V.Z_BELT + V.LIP])), { size: 0.4 }));
  return out;
}

function belt() {
  const { x0, x1, y0, y1 } = V.BELT;
  const out = [];
  const body = box(x0, y0, x1, y1, V.ROLLER_R);
  out.push(S(slab(body, V.Z_BELT - 2 * V.ROLLER_R, 2 * V.ROLLER_R, 6, 0.4), { tone: "hi", crease: "lo" }));
  out.push(`<path data-part="slats" class="iso-line" data-tone="faint" d=""/>`);
  for (const x of [x0 + V.ROLLER_R, x1 - V.ROLLER_R]) {
    const F = G.frameAlong([x, 0, V.Z_BELT - V.ROLLER_R], [0, 1, 0]);
    out.push(S(G.disc(y1 - 0.2, y1 + 0.8, V.ROLLER_R - 1.2, F, P), { tone: "mid" }));
    out.push(D([at([x, y1 + 0.8, V.Z_BELT - V.ROLLER_R])], { size: 0.5 }));
  }
  return out;
}

function conveyorFront() {
  const out = [];
  const front = box(V.BELT.x0 + 4, 11, V.BELT.x1 - 4, 15, 1);
  out.push(S(slab(front, 52, V.Z_BELT + V.LIP - 52, 3, 0.4), { tone: "mid", inner: L(k.sideSeam(front, 60, P, 3), { tone: "faint" }) }));
  for (const x of LEGS) {
    out.push(S(k.cylinder(x, 13, 4, 0, 2, P, 20), { tone: "lo" }));
    out.push(S(slab(box(x - 2, 11, x + 2, 15, 0.8), 2, 50, 3, 0.4), { tone: "mid" }));
    out.push(S(slab(box(x - 1.4, -11, x + 1.4, 11, 0.6), 16, 3), { tone: "lo" })); // cross brace
    out.push(D([at([x, 15, 48]), at([x, 15, 20])], { size: 0.4 }));
  }
  out.push(D([-120, -90, -60, 0, 30, 50].map((x) => at([x, 13, V.Z_BELT + V.LIP])), { size: 0.4 }));
  // Control box on the middle front leg: stop button, indicator, cable to the motor side.
  const cb = box(-40, 15, -24, 21, 1.2);
  out.push(S(slab(cb, 30, 16, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(cb, 33, P, 3), { tone: "faint" }) }));
  out.push(D(k.corners(cb, 1.4).map(([x, y]) => at([x, y, 46])), { size: 0.4 }));
  const stopF = G.frameAlong([-35, 21, 40], [0, 1, 0]);
  out.push(S(G.disc(0, 1.2, 3.2, stopF, P), { tone: "lo" }));
  out.push(S(G.disc(1.2, 3, 2.4, stopF, P), { tone: "hi", crease: "lo" }));
  out.push(L(G.circleOf(G.frameAlong([-28, 21, 41], [0, 1, 0]), 0, 1.2, P), { tone: "mid" }));
  // Tensioner at the belt start: a block on the lip with a knurled screw.
  const tb = box(V.BELT.x0 + 2, 15, V.BELT.x0 + 12, 19, 0.8);
  out.push(S(slab(tb, 54, 8, 3, 0.4), { tone: "mid" }));
  const tF = G.frameAlong([V.BELT.x0 + 2, 17, 58], [-1, 0, 0]);
  out.push(S(G.disc(0, 4, 0.9, tF, P), { tone: "mid", crease: "none" }));
  out.push(S(G.disc(4, 7, 2.4, tF, P), { tone: "mid" }));
  out.push(L(G.ribsOf(tF, 4, 7, 2.4, 14, P), { tone: "lo" }));
  return out;
}

function hopper() {
  const H = V.HOPPER;
  const out = [];
  const throat = box(H.cx - H.throat / 2, H.cy - H.throat / 2, H.cx + H.throat / 2, H.cy + H.throat / 2, 2);
  const body = box(H.cx - H.body / 2, H.cy - H.body / 2, H.cx + H.body / 2, H.cy + H.body / 2, 3);
  out.push(S(slab(throat, H.zThroat, H.zBody - H.zThroat, 3, 0.4), { tone: "mid" }));
  // Gate slide on the throat's front, with a knob.
  out.push(S(slab(box(H.cx - 6, H.cy + H.throat / 2, H.cx + 6, H.cy + H.throat / 2 + 2, 0.6), H.zThroat + 2, 5, 2), { tone: "mid" }));
  out.push(S(k.cylinder(H.cx, H.cy + H.throat / 2 + 3.4, 1.8, H.zThroat + 3, 3, P, 16), { tone: "hi" }));
  out.push(S(slab(body, H.zBody, H.zTop - H.zBody, 6, 1), { tone: "mid", inner: L(k.sideSeam(body, H.zBody + 6, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(body, 3), H.zTop, P, 6), { tone: "lo" }));
  out.push(D(k.corners(body, 1.6).map(([x, y]) => at([x, y, H.zTop])), { size: 0.45 }));
  // Likes waiting in the hopper: grey, unread.
  const waiting = byDepth([[-150, -8], [-138, -12], [-128, -4], [-146, 6], [-134, 4], [-126, 10], [-141, -1]]);
  waiting.forEach(([x, y], i) => out.push(`<g transform="${k.translateAlong(P, [x, y, H.zTop - 1.2 + (i % 2) * 0.8])}">${TOKEN}</g>`));
  return out;
}

function sensor() {
  const x = V.X_SENSOR;
  const out = [];
  out.push(S(k.cylinder(x, 0, 6, 80, 12, P, 32, 0.5), { tone: "mid", inner: L(k.sideArc(x, 0, 6, 86, P, 24), { tone: "faint" }) }));
  out.push(S(k.cylinder(x, 0, 4.2, 75, 5, P, 28), { tone: "hi", crease: "lo" }));
  // The lens: flashes hi as a heart is read.
  out.push(`<path data-part="lens" class="iso-line" data-tone="lo" d="${G.circleOf(G.frameAlong([x, 0, 75], [0, 0, -1]), 0, 2.6, P)}"/>`);
  // Adjuster knob on the side.
  out.push(S(slab(box(x + 6, -1.4, x + 8.5, 1.4, 0.6), 84, 3, 2), { tone: "mid", crease: "none" }));
  const F = G.frameAlong([x + 8.5, 0, 85.5], [1, 0, 0]);
  out.push(S(G.disc(0, 3, 2.4, F, P), { tone: "mid" }));
  // Crossbar and the front post.
  out.push(S(slab(box(x - 3, -27, x + 3, 27, 1), 92, 6, 3, 0.5), { tone: "mid" }));
  out.push(D([at([x, -24, 98]), at([x, 24, 98]), at([x, 0, 98])], { size: 0.45 }));
  out.push(k.wireSvg(at([x - 6, -2, 88]), at([x - 5, -27, 82]), { via: [at([x - 6, -10, 91]), at([x - 5, -22, 88])], tone: "lo", size: 1 }));
  return out;
}

function sensorFrontPost() {
  const x = V.X_SENSOR;
  return [
    S(k.cylinder(x, 24, 5, 0, 3, P, 24), { tone: "mid" }),
    S(slab(box(x - 2.6, 21.4, x + 2.6, 26.6, 1), 3, 89, 3, 0.4), { tone: "mid" }),
  ];
}

/* ------------------------------------------------------------------ bin */
function binBack() {
  const B = V.BIN;
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(B, 0, 2, P)}" style="filter:blur(5px)"/>`);
  out.push(S(slab(B, 0, V.WALL, 6, 0.6), { tone: "lo" }));
  out.push(S(slab(box(B.x, B.y, B.x + B.w, B.y + V.WALL, 1), V.WALL, V.BIN_H - V.WALL, 3, 0.4), { tone: "mid" }));
  out.push(S(slab(box(B.x, B.y, B.x + V.WALL, B.y + B.d, 1), V.WALL, V.BIN_H - V.WALL, 3, 0.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(B, V.WALL + 3), V.WALL, P, 4), { tone: "faint" }));
  return out;
}

function binFront() {
  const B = V.BIN;
  const out = [];
  out.push(S(slab(box(B.x + B.w - V.WALL, B.y, B.x + B.w, B.y + B.d, 1), V.WALL, V.BIN_H - V.WALL, 3, 0.4), { tone: "mid" }));
  const front = box(B.x, B.y + B.d - V.WALL, B.x + B.w, B.y + B.d, 1);
  const ribs = [];
  for (let x = B.x + 22; x < B.x + B.w - 10; x += 22) ribs.push(k.segment([x, B.y + B.d, 0], [x, B.y + B.d, V.BIN_H], P));
  out.push(S(slab(front, 0, V.BIN_H, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(front, V.BIN_H - 4, P, 3), { tone: "faint" }) + L(ribs.join(""), { tone: "faint" }) }));
  out.push(k.faceTextSvg(k.sideMatrix([B.x + 40, B.y + B.d], 9, P, "left"), "WASTE", { size: 5.2, tone: "lo" }));
  out.push(D([B.x + 6, B.x + B.w - 6].map((x) => at([x, B.y + B.d, V.BIN_H - 2])), { size: 0.45 }));
  // Lifting handle on the right end wall, and a drain cock under it.
  const ex = B.x + B.w;
  for (const y of [B.y + 18, B.y + 32]) out.push(S(slab(box(ex, y - 1.2, ex + 3.4, y + 1.2, 0.5), 14, 2.4, 2), { tone: "mid" }));
  out.push(S(slab(box(ex + 3.4, B.y + 16.8, ex + 5.4, B.y + 33.2, 0.8), 13.6, 3.2, 3, 0.3), { tone: "hi", crease: "lo" }));
  const dF = G.frameAlong([ex, B.y + B.d / 2, 4], [1, 0, 0]);
  out.push(S(G.disc(0, 2, 2.2, dF, P), { tone: "mid" }));
  out.push(S(G.disc(2, 5, 1.2, dF, P), { tone: "mid", crease: "none" }));
  out.push(S(slab(box(ex + 4, B.y + B.d / 2 - 0.6, ex + 5, B.y + B.d / 2 + 4.4, 0.3), 3.4, 1.2, 2), { tone: "hi", crease: "lo" }));
  return out;
}

/* --------------------------------------------------------------- column */
function columnBack() {
  const C = V.COL;
  const out = [];
  const ped = box(C.cx - 18, C.cy - 18, C.cx + 18, C.cy + 18, 3);
  out.push(`<path class="iso-halo" d="${k.haloOf(ped, 0, 2, P)}" style="filter:blur(5px)"/>`);
  out.push(S(slab(ped, 0, C.z0, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(ped, 6, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(ped, 3), C.z0, P, 4), { tone: "faint" }));
  for (const [x, y] of k.corners(ped, 3.4)) out.push(screw(x, y, C.z0, 1.2));
  out.push(S(slab(box(C.cx - C.half + 0.6, C.cy - C.half + 0.6, C.cx + C.half - 0.6, C.cy + C.half - 0.6, 1), C.z0, C.gate, 3), { tone: "lo" })); // gate plate
  for (const [x, y] of [[C.cx - C.half, C.cy - C.half], [C.cx + C.half, C.cy - C.half], [C.cx - C.half, C.cy + C.half]]) {
    out.push(S(k.cylinder(x, y, 1.4, C.z0, C.zTop - C.z0, P, 14), { tone: "mid", crease: "none" }));
  }
  out.push(...ringBars("back", V.Z_RING - 0.8, 1.6, C.half + 1.4, 1.8, true));
  out.push(...ringBars("back", C.zTop - 4, 4, C.half + 2.2, 2.4, false));
  return out;
}

function columnFront() {
  const C = V.COL;
  const out = [];
  out.push(S(k.cylinder(C.cx + C.half, C.cy + C.half, 1.4, C.z0, C.zTop - C.z0, P, 14), { tone: "mid", crease: "none" }));
  out.push(...ringBars("front", V.Z_RING - 0.8, 1.6, C.half + 1.4, 1.8, true));
  out.push(...ringBars("front", C.zTop - 4, 4, C.half + 2.2, 2.4, false));
  // Counting scale: a strip on the front-left post's face, a tick per heart.
  const sx = C.cx - C.half - 3.4;
  const sy = C.cy + C.half + 1.4;
  out.push(S(slab(box(sx, sy, sx + 3, sy + 0.8, 0.3), C.z0 + 2, V.Z_RING - C.z0 + 2, 2), { tone: "lo", crease: "none" }));
  const ticks = [];
  for (let n = 0; n <= 10; n++) {
    const z = V.Z_STACK + n * V.TOKEN_H;
    ticks.push(k.segment([sx + 3, sy + 0.8, z], [sx + (n % 5 === 0 ? 0 : 1.4), sy + 0.8, z], P));
  }
  out.push(L(ticks.join(""), { tone: "mid", free: "end" }));
  return out;
}

/** A square ring around the column's posts, split into back and front bars for painter's order. */
function ringBars(side, z, h, half, bar, accent) {
  const { cx, cy } = V.COL;
  const plans = side === "back"
    ? [box(cx - half, cy - half, cx + half, cy - half + bar, 0.6), box(cx - half, cy - half, cx - half + bar, cy + half, 0.6)]
    : [box(cx + half - bar, cy - half, cx + half, cy + half, 0.6), box(cx - half, cy + half - bar, cx + half, cy + half, 0.6)];
  return plans.map((plan) => S(slab(plan, z, h, 2, 0.3), { tone: accent ? "hi" : "mid", className: accent ? "lk-accent" : undefined }));
}

/* ---------------------------------------------------------------- chutes */
function chute({ from, to }, { supports }) {
  const a = G.unit3(G.sub3(to, from));
  const u = G.unit3(G.cross3([0, 0, 1], a));
  const v = G.cross3(a, u);
  const len = Math.hypot(...G.sub3(to, from));
  const F = G.frameOf(from, a, u, v);
  const out = [];
  for (const s of supports) {
    const p = G.add3(from, G.mul3(a, s * len));
    out.push(S(k.cylinder(p[0], p[1], 3, 0, 2, P, 16), { tone: "lo" }));
    out.push(S(k.cylinder(p[0], p[1], 1.4, 2, p[2] - 3.4, P, 14), { tone: "mid", crease: "none" }));
  }
  out.push(S(G.prismOf(F, [[-6.6, -1.6], [6.6, -1.6], [6.6, 0], [-6.6, 0]], 0, len, P), { tone: "mid" }));
  out.push(S(G.prismOf(F, [[-7.6, -1.6], [-6.6, -1.6], [-6.6, 2.6], [-7.6, 2.6]], 0, len, P), { tone: "mid" }));
  out.push(S(G.prismOf(F, [[6.6, -1.6], [7.6, -1.6], [7.6, 2.6], [6.6, 2.6]], 0, len, P), { tone: "mid" }));
  return out;
}

/* ----------------------------------------------------------------- press */
function pressBack() {
  const Q = V.PRESS;
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(Q.base, 0, 2, P)}" style="filter:blur(5px)"/>`);
  out.push(S(slab(Q.base, 0, Q.baseH, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(Q.base, 4, P, 4), { tone: "faint" }) }));
  for (const [x, y] of k.corners(Q.base, 4)) out.push(screw(x, y, Q.baseH, 1.3));
  out.push(S(slab(Q.frame, Q.baseH, Q.armZ - Q.baseH, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(Q.frame, Q.baseH + 10, P, 3), { tone: "faint" }) }));
  const [dx, dy] = Q.die;
  out.push(S(k.cylinder(dx, dy, Q.dieR + 2, Q.baseH, 2, P, 40), { tone: "lo" }));
  out.push(S(k.cylinder(dx, dy, Q.dieR, Q.baseH + 2, Q.dieTop - Q.baseH - 2, P, 40, 0.5), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(dx, dy, V.COIN_R, Q.dieTop, P, 40), { tone: "lo" }));
  out.push(D([0, 1, 2, 3].map((i) => at([dx + Math.cos(i * Math.PI / 2 + 0.4) * (Q.dieR + 1), dy + Math.sin(i * Math.PI / 2 + 0.4) * (Q.dieR + 1), Q.baseH + 2])), { size: 0.45 }));
  // Guard rail along the press base's right edge.
  for (const y of [Q.base.y + 6, Q.base.y + Q.base.d - 6]) out.push(S(k.cylinder(Q.base.x + Q.base.w - 4, y, 1.2, Q.baseH, 16, P, 12), { tone: "mid", crease: "none" }));
  out.push(S(slab(box(Q.base.x + Q.base.w - 5.4, Q.base.y + 4.6, Q.base.x + Q.base.w - 2.6, Q.base.y + Q.base.d - 4.6, 1), Q.baseH + 16, 2.4, 3, 0.3), { tone: "mid" }));
  return out;
}

function pressRam() {
  const Q = V.PRESS;
  const [dx, dy] = Q.die;
  const F = G.frameAlong([dx, dy, Q.armZ], [0, 0, -1]);
  const rod = G.rodOut(F, 0, Q.ramLen, Q.ramR, P, { stroke: Q.stroke });
  const shoe = k.cylinder(dx, dy, Q.ramR + 1.4, Q.armZ - Q.ramLen - 3, 3, P, 32);
  return `<clipPath id="lk-ram-clip"><path data-hold d="${rod.clip}"/></clipPath><g data-part="ram"><g clip-path="url(#lk-ram-clip)">${S(rod.paths, { tone: "mid" })}</g>${S(shoe, { tone: "hi", crease: "lo" })}</g>`;
}

function pressArm() {
  const Q = V.PRESS;
  const [dx, dy] = Q.die;
  const out = [];
  out.push(S(slab(Q.arm, Q.armZ, Q.armH, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(Q.arm, Q.armZ + 4, P, 4), { tone: "faint" }) }));
  out.push(D(k.corners(Q.arm, 3).map(([x, y]) => at([x, y, Q.armZ + Q.armH])), { size: 0.45 }));
  out.push(S(k.cylinder(dx, dy, 7.4, Q.armZ + Q.armH, 6, P, 40, 0.5), { tone: "mid", inner: L(k.sideArc(dx, dy, 7.4, Q.armZ + Q.armH + 3, P, 28), { tone: "faint" }) }));
  out.push(L(k.ring(dx, dy, Q.screwR + 0.4, Q.armZ + Q.armH + 6, P, 20), { tone: "lo" }));
  return out;
}

/** The screw above the boss, the fly bar and its two balls; moved and turned by the live page. */
function pressScrew() {
  const Q = V.PRESS;
  const [dx, dy] = Q.die;
  const bossTop = Q.armZ + Q.armH + 6;
  // One screw, clipped at the boss face: it sinks into the boss as the ram goes down (rodOut, retracting).
  const F = G.frameAlong([dx, dy, bossTop], [0, 0, 1]);
  const rod = G.rodOut(F, 0, Q.screwTop - bossTop, Q.screwR, P, { stroke: Q.stroke });
  const threads = [];
  for (let s = -Q.stroke + 1.6; s < Q.screwTop - bossTop - 1; s += 2.2) threads.push(G.arcOf(F, s, Q.screwR, P));
  const screwArt = S(rod.paths, { tone: "hi", crease: "lo", inner: L(threads.join(""), { tone: "lo" }) });
  const hub = S(k.cylinder(dx, dy, 4.4, Q.screwTop, 4, P, 28, 0.4), { tone: "mid" });
  const ball = S(G.sphereOf([0, 0, 0], Q.ballR, P), { tone: "mid" });
  return `<clipPath id="lk-screw-clip"><path data-hold d="${rod.clip}"/></clipPath><g data-part="screw"><g clip-path="url(#lk-screw-clip)">${screwArt}</g>${hub}<g data-part="fly"><g data-part="ballA">${ball}</g><g data-part="bar"></g><g data-part="ballB">${ball}</g></g></g>`;
}

function tray() {
  const T = V.TRAY;
  const out = [];
  const slide = { from: [V.PRESS.die[0], V.PRESS.die[1] + V.PRESS.dieR - 1, V.PRESS.dieTop - 0.6], to: [T.x + T.w / 2, T.y + 1, T.h + 1.4] };
  out.push(`<path class="iso-halo" d="${k.haloOf(T, 0, 2, P)}" style="filter:blur(4px)"/>`);
  out.push(S(slab(T, 0, T.h, 4, 0.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(T, 2), T.h, P, 4), { tone: "lo" }));
  out.push(...chute(slide, { supports: [0.55] }).map((svg) => svg));
  return out;
}

/* ----------------------------------------------------------- templates */
const TOKEN = S(k.extrude(V.heartRing(0, 0), 0, V.TOKEN_H, P, { convex: false }), { tone: "mid", crease: "lo" });
const COIN = S(k.cylinder(0, 0, V.COIN_R, 0, V.COIN_H, P, 40, 0.4), { tone: "hi", crease: "lo", className: "lk-accent" }) + L(k.ring(0, 0, V.COIN_R - 2.2, V.COIN_H, P, 32), { tone: "lo" });

/* ------------------------------------------------------------- assemble */
const body = [
  ...base(),
  ...hopperSupports(),
  ...sensorBackPost(),
  ...paddleDrive(),
  ...motor(),
  ...conveyorBack(),
  ...belt(),
  paddle(),
  layer("belt"),
  ...conveyorFront(),
  ...hopper(),
  ...sensor(),
  ...sensorFrontPost(),
  ...columnBack(),
  layer("stack"),
  ...columnFront(),
  ...binBack(),
  layer("pile"),
  ...chute(V.EXPIRE_CHUTE, { supports: [0.35] }),
  layer("expire"),
  layer("knock"),
  ...binFront(),
  ...pressBack(),
  ...chute(V.PAY_CHUTE, { supports: [0.5] }),
  layer("pay"),
  ...dial(),
  `<path data-part="needle" class="iso-line" data-tone="hi" data-free="start" style="stroke-width:1.1" d=""/>`,
  pressRam(),
  ...pressArm(),
  ...tray(),
  layer("coins"),
  pressScrew(),
];

const LABEL =
  "A machine that turns likes into coins. Heart tokens drop from a hopper onto a conveyor belt. A sensor reads each one and a paddle knocks the ineligible ones into a long waste bin, where they pile up. Eligible hearts, in orange, fall into a counting column with an orange threshold ring at ten. A payout dial runs down while the column fills: if it runs out first the short stack expires into the bin; a full stack slides to a fly press and is stamped into one orange coin, which lands on a tray. Most likes end up in the bin.";

const svg = k.figureSvg({ width: V.WIDTH, height: V.HEIGHT, label: LABEL, body });

// The still frame (reduced motion) and the caption come from the same model run.
const GEO = { xDrop: V.X_DROP, xSensor: V.X_SENSOR, xPaddle: V.X_PADDLE, xEnd: V.X_END, pileSlots: { knock: V.HEAPS.knock.length, expire: V.HEAPS.expire.length }, traySlots: V.TRAY_SLOTS.length };
const STILL_AT = 120;
const still = runTo(machine(GEO, { seed: SEED }), STILL_AT);
const pct = Math.round((1 - RULES.passRate) * 100);

const PLATE = {
  fig: "Fig 1",
  title: "Likes to coins",
  hint: "Space pauses · ← → sensor pass rate",
  readout: readoutOf({ counts: { likes: 0, wasted: 0, coins: 0 } }),
  keys: [
    { mark: "lit", label: "Eligible hearts, the threshold ring and coins" },
    { mark: "dim", label: "Likes the sensor rejects, and stacks that expire: waste" },
  ],
  caption: `One like drops every ${RULES.dropEvery} s. The sensor passes ${Math.round(RULES.passRate * 100)}% of them; the paddle knocks the other ${pct}% into the bin. Ten eligible hearts inside one ${RULES.window}-second payout window are stamped into a coin; when the dial runs out first, the short stack is thrown away too. After ${STILL_AT / 60} minutes: ${readoutOf(still.m)}.`,
};

const stage = `<div class="iso-stage lk-stage" tabindex="0" role="slider" aria-label="Likes to coins machine. Space pauses or plays; left and right arrows change the sensor's pass rate." aria-valuemin="5" aria-valuemax="60" aria-valuenow="${Math.round(RULES.passRate * 100)}" aria-valuetext="Sensor passes ${Math.round(RULES.passRate * 100)}% of likes">${svg}</div>`;
const plate = k.plateHtml({ ...PLATE, body: stage });

const DATA = {
  P,
  seed: SEED,
  stillAt: STILL_AT,
  geo: GEO,
  heaps: V.HEAPS,
  traySlots: V.TRAY_SLOTS,
  token: TOKEN,
  coin: COIN,
};

writeFileSync(
  join(HERE, "art.generated.mjs"),
  `// GENERATED by build.mjs — do not edit. Run: node examples/inventory-dashboard/src/figures/likes-to-coins/build.mjs\nexport const PLATE_HTML = ${JSON.stringify(plate)};\nexport const DATA = ${JSON.stringify(DATA)};\n`,
);

// Standalone preview pages for the anatomy skill's checks (lines.mjs, capture.mjs, drive.mjs).
const strip = (text) => text.replace(/^import[^;]+;\n/gm, "").replace(/^export /gm, "");
const css = readFileSync(join(HERE, "likes.css"), "utf8");
const script = [
  strip(readFileSync(join(KIT, "iso-kit.mjs"), "utf8")),
  strip(readFileSync(join(HERE, "model.mjs"), "utf8")),
  `const V = ${JSON.stringify({ ...pick(V) })};`,
  `const DATA = ${JSON.stringify(DATA)};`,
  strip(readFileSync(join(HERE, "live.mjs"), "utf8")),
  `mount(document.querySelector(".lk-stage").closest(".iso-figure"), DATA, { startAt: Number(new URLSearchParams(location.search).get("t")) || undefined });`,
].join("\n");
mkdirSync(join(HERE, "preview"), { recursive: true });
for (const theme of ["dark", "light"]) {
  const html = k.pageHtml({ title: "Likes to coins", theme, body: `<style>${css}</style>${plate}`, script, width: 900 });
  writeFileSync(join(HERE, "preview", theme === "light" ? "likes-to-coins-light.html" : "likes-to-coins.html"), html);
}

function pick(mod) {
  const out = {};
  for (const [key, value] of Object.entries(mod)) if (typeof value !== "function") out[key] = value;
  return out;
}

console.log(`wrote art.generated.mjs and preview pages · ${body.length} parts · still: ${readoutOf(still.m)}`);
