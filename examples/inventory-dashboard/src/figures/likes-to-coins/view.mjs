/**
 * World layout for the likes → coins machine, in world units (about 1 px), x and y on the floor,
 * z up. One source for the build (static art) and the live page (moving parts).
 *
 * Left to right: hopper over the belt start · belt with the sensor gantry and the paddle · counting
 * column with its threshold ring and payout dial · fly press with the coin tray. The long waste
 * bin runs in front of the belt, where the paddle knocks the ineligible hearts.
 */
import { fitProjection, boxCorners } from "../../../../shared/anatomy-kit/iso-kit.mjs";

export const WIDTH = 760;
export const HEIGHT = 470;
export const AZIMUTH = 58;
export const ELEVATION = 34;

export const BASE = { x: -196, y: -62, w: 392, d: 158, r: 9 };
export const BASE_H = 10;
export const FOOT_H = 6;

// Heart tokens (lying flat).
export const TOKEN_H = 2.8;
export const TOKEN_W = 11;

// Belt.
export const Z_BELT = 66; // top of the belt
export const LIP = 1; // the belt's side lips stand this far above it
export const BELT = { x0: -154, x1: 68, y0: -11, y1: 11 };
export const ROLLER_R = 6;
export const X_DROP = -140; // where a like lands from the hopper
export const X_SENSOR = -72;
export const X_PADDLE = -22;
export const X_END = 64; // where an eligible heart leaves the belt

// Hopper.
export const HOPPER = { cx: -140, cy: 0, throat: 16, body: 40, zThroat: 72, zBody: 82, zTop: 104 };

// Paddle: a pneumatic kicker behind the belt. Its rod shoots a paddle plate straight across the belt.
export const PADDLE = {
  px: X_PADDLE,
  axisZ: 70.2, // rod axis height
  body: { y0: -44, y1: -24, r: 4.6 }, // cylinder body, along +y
  gland: -24, // rod leaves the body here
  rodR: 1.3,
  plateY: -17.6, // the plate's back face at rest (front face at plateY + plateT)
  plateT: 2,
  plateW: 14,
  plateZ0: 67.3, // just above the belt lips (Z_BELT + 1), below a heart's top
  plateZ1: 74,
  stroke: 34,
};

// Waste bin (in front of the belt).
export const BIN = { x: -122, y: 26, w: 172, d: 50, r: 4 };
export const BIN_H = 22;
export const WALL = 2.6;

// Counting column.
export const COL = { cx: 98, cy: 0, half: 10, z0: 26, gate: 1.6, zTop: 62 };
export const Z_STACK = COL.z0 + COL.gate; // floor of the stack
export const Z_RING = Z_STACK + 10 * TOKEN_H; // threshold: top of the tenth heart

// Payout dial (the window).
export const DIAL = { cx: 104, cy: 34, r: 11, z: 30, h: 6 };

// Fly press and tray.
export const PRESS = {
  base: { x: 134, y: 28, w: 50, d: 38, r: 3 },
  baseH: 14,
  die: [154, 46],
  dieR: 9,
  dieTop: 20,
  frame: { x: 168, y: 32, w: 12, d: 12, r: 2 },
  arm: { x: 142, y: 36, w: 38, d: 20, r: 3 },
  armZ: 80,
  armH: 12,
  ramR: 6,
  ramLen: 26, // rest: from the arm's underside down to z = armZ - ramLen
  stroke: 30,
  screwR: 2.8,
  screwTop: 116,
  barLen: 38,
  ballR: 6,
};
export const TRAY = { x: 140, y: 76, w: 36, d: 18, r: 3, h: 4 };
export const COIN_R = 7;
export const COIN_H = 2;

// Chutes: from the column floor to the die, and to the bin's right end.
export const PAY_CHUTE = { from: [COL.cx + 12, 6, Z_STACK - 0.4], to: [PRESS.die[0] - 8, PRESS.die[1] - 5, PRESS.dieTop + 0.6] };
export const EXPIRE_CHUTE = { from: [COL.cx - 12, 8, Z_STACK - 0.4], to: [34, 44, BIN_H + 4] };

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    [HOPPER.cx - HOPPER.body / 2, HOPPER.cy - HOPPER.body / 2, HOPPER.zTop + 4],
    [HOPPER.cx + HOPPER.body / 2, HOPPER.cy + HOPPER.body / 2, HOPPER.zTop + 4],
    [PRESS.die[0] - PRESS.barLen, PRESS.die[1], PRESS.screwTop + 8],
    [PRESS.die[0] + PRESS.barLen, PRESS.die[1], PRESS.screwTop + 8],
    [PRESS.die[0], PRESS.die[1] - PRESS.barLen, PRESS.screwTop + 8],
  ],
  WIDTH,
  HEIGHT,
  { pad: 30, azimuth: AZIMUTH, elevation: ELEVATION },
);

/** Heart outline in plan, lobes pointing away from the viewer so it reads as a heart on screen. */
export function heartRing(cx = 0, cy = 0, width = TOKEN_W, steps = 40) {
  const s = width / 32;
  const up = (AZIMUTH * Math.PI) / 180; // direction toward the viewer on the floor
  const ax = [-Math.cos(up), -Math.sin(up)]; // "up" of the heart: away from the viewer
  const bx = [ax[1], -ax[0]]; // its "right"
  const ring = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.sin(t) ** 3;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) - 2.5;
    ring.push([cx + (bx[0] * hx + ax[0] * hy) * s, cy + (bx[1] * hx + ax[1] * hy) * s]);
  }
  return ring;
}

/** Pile slots for one heap in the bin: a loose cone around `centre`, filled bottom-up. */
export function heapSlots(centre, radius, layers, seed) {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const inner = { x: BIN.x + WALL + 6, y: BIN.y + WALL + 5, w: BIN.w - 2 * WALL - 12, d: BIN.d - 2 * WALL - 10 };
  const slots = [];
  for (let layer = 0; layer < layers; layer++) {
    const reach = radius * (1 - layer / (layers + 0.6));
    const z = WALL + layer * (TOKEN_H * 0.9);
    for (let gx = -reach; gx <= reach; gx += 10.5) {
      for (let gy = -reach; gy <= reach; gy += 8.6) {
        const x = centre[0] + gx + (layer % 2) * 5 + (rand() - 0.5) * 3.2;
        const y = centre[1] + gy * 0.62 + (rand() - 0.5) * 2.6;
        const dist = Math.hypot(gx, gy);
        if (dist > reach) continue;
        if (x < inner.x || x > inner.x + inner.w || y < inner.y || y > inner.y + inner.d) continue;
        slots.push({ at: [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(z * 10) / 10], order: layer * radius * 0.9 + dist });
      }
    }
  }
  return slots.sort((p, q) => p.order - q.order).map((slot) => slot.at);
}

export const HEAPS = {
  knock: heapSlots([X_PADDLE + 4, BIN.y + BIN.d / 2 + 2], 46, 7, 11),
  expire: heapSlots([EXPIRE_CHUTE.to[0] - 4, BIN.y + BIN.d / 2], 20, 5, 23),
};

/** Coin slots in the tray: two rows, stacked three high. */
export const TRAY_SLOTS = (() => {
  const out = [];
  for (let level = 0; level < 3; level++)
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 2; col++)
        out.push([TRAY.x + 10 + col * 16, TRAY.y + 5 + row * 8 + 0.5, TRAY.h + level * COIN_H]);
  return out;
})();
