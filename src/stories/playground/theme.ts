/**
 * Theme maths for the Storybook Playground: turns the picked options into Gaga DS tokens, and
 * those tokens into CSS an app can paste. Default values come from the Figma snapshot, so the
 * Playground can't drift from the library. Storybook only: not exported from the package.
 */
import figma from "../../../tokens/figma-variables.json";

export type Mode = "light" | "dark";
type Tokens = Record<string, string>;
type Step = "50" | "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900" | "950";
type Scale = Record<Step, string>;

export interface ThemeSettings {
  accent: Accent;
  base: Base;
  radius: Radius;
  density: Density;
  font: Font;
}

const scale = (values: string): Scale => {
  const steps: Step[] = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
  const list = values.split(" ");
  return Object.fromEntries(steps.map((step, i) => [step, list[i]])) as Scale;
};

/* ---------- Figma defaults ---------- */

type Row = [name: string, type: string, values: string[], code: string, ...rest: string[]];
const rows = (collection: string) =>
  figma.collections.find((c) => c.name === collection)!.vars as unknown as Row[];

const primitives = new Map(rows("Primitives").map(([name, , [value]]) => [name, value!]));
const aliasOf = (value: string) => value.replace(/[{}]/g, "");

const mist = Object.fromEntries(
  [...primitives]
    .filter(([name]) => name.startsWith("colors/mist/"))
    .map(([name, value]) => [name.split("/")[2], value]),
) as Scale;

/* ---------- Options ---------- */

export const bases = {
  mist: { label: "Mist", scale: mist },
  slate: {
    label: "Slate",
    scale: scale("#f8fafc #f1f5f9 #e2e8f0 #cbd5e1 #94a3b8 #64748b #475569 #334155 #1e293b #0f172a #020617"),
  },
  stone: {
    label: "Stone",
    scale: scale("#fafaf9 #f5f5f4 #e7e5e4 #d6d3d1 #a8a29e #78716c #57534e #44403c #292524 #1c1917 #0c0a09"),
  },
  zinc: {
    label: "Zinc",
    scale: scale("#fafafa #f4f4f5 #e4e4e7 #d4d4d8 #a1a1aa #71717a #52525b #3f3f46 #27272a #18181b #09090b"),
  },
};
export type Base = keyof typeof bases;

interface AccentColors {
  primary: string;
  foreground: string;
  hover: string;
  ring: string;
  link: string;
}
const accentPair = (light: [string, string, string], dark: [string, string, string]) => {
  const colors = ([primary, foreground, hover]: [string, string, string]): AccentColors => ({
    primary,
    foreground,
    hover,
    ring: primary,
    link: primary,
  });
  return () => ({ light: colors(light), dark: colors(dark) });
};

/** Every accent passes WCAG AA on every base (checked in theme.test.ts). Mint is the Figma default. */
export const accents = {
  mint: { label: "Mint", swatch: "#2edca2", colors: null },
  blue: { label: "Blue", swatch: "#1447e6", colors: accentPair(["#1447e6", "#ffffff", "#193cb8"], ["#51a2ff", "#162456", "#8ec5ff"]) },
  violet: { label: "Violet", swatch: "#7c3aed", colors: accentPair(["#7c3aed", "#ffffff", "#6d28d9"], ["#a78bfa", "#1e1033", "#c4b5fd"]) },
  rose: { label: "Rose", swatch: "#e11d48", colors: accentPair(["#e11d48", "#ffffff", "#be123c"], ["#fb7185", "#4c0519", "#fda4af"]) },
  orange: { label: "Orange", swatch: "#c2410c", colors: accentPair(["#c2410c", "#ffffff", "#9a3412"], ["#fb923c", "#431407", "#fdba74"]) },
  ink: {
    label: "Ink",
    swatch: "#161b1d",
    // Near-black in light, near-white in dark, tinted by the chosen base.
    colors: (n: Scale): Record<Mode, AccentColors> => ({
      light: { primary: n[900], foreground: "#ffffff", hover: n[700], ring: n[500], link: n[900] },
      dark: { primary: n[100], foreground: n[900], hover: n[300], ring: n[400], link: n[100] },
    }),
  },
};
export type Accent = keyof typeof accents;

const radiusSteps = ["sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];
const defaultRadius = [0.375, 0.5, 0.625, 0.875, 1.125, 1.375, 1.625];
/** Corner size per token, in rem. `sm` stops at 6px so a checkbox never turns into a radio. */
export const radii = {
  none: { label: "None", values: [0, 0, 0, 0, 0, 0, 0] },
  sm: { label: "Sm", values: [0.1875, 0.25, 0.3125, 0.4375, 0.5625, 0.6875, 0.8125] },
  md: { label: "Md", values: defaultRadius },
  lg: { label: "Lg", values: [0.375, 0.75, 0.875, 1.125, 1.375, 1.625, 1.875] },
  xl: { label: "Xl", values: [0.375, 1, 1.125, 1.5, 1.75, 2, 2.25] },
};
export type Radius = keyof typeof radii;

/** Control heights from 1024px up, in rem. Touch layouts always keep their 44px targets. */
export const densities = {
  compact: { label: "Compact", values: [1.75, 2, 2.25] },
  default: { label: "Default", values: [2, 2.25, 2.5] },
  roomy: { label: "Roomy", values: [2.5, 2.75, 3.25] },
};
export type Density = keyof typeof densities;

const inter = '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif';
const geist = '"Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif';
const mono = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
export const fonts = {
  inter: { label: "Inter", sans: inter, heading: geist },
  geist: { label: "Geist", sans: geist, heading: geist },
  mono: { label: "Mono", sans: mono, heading: mono },
};
export type Font = keyof typeof fonts;

export const defaultSettings: ThemeSettings = {
  accent: "mint",
  base: "mist",
  radius: "md",
  density: "default",
  font: "inter",
};

/** Ready-made combinations. */
export const styles = {
  betterone: { label: "BetterOne", settings: defaultSettings },
  beyond: { label: "Beyond", settings: { accent: "ink", base: "zinc", radius: "none", density: "default", font: "geist" } },
  umami: { label: "Umami", settings: { accent: "orange", base: "stone", radius: "xl", density: "roomy", font: "inter" } },
  haileng: { label: "Haileng", settings: { accent: "blue", base: "slate", radius: "sm", density: "compact", font: "geist" } },
} satisfies Record<string, { label: string; settings: ThemeSettings }>;
export type Style = keyof typeof styles;

/** The preset these settings match exactly, or `null` once something was changed by hand. */
export function matchingStyle(settings: ThemeSettings): Style | null {
  const keys = Object.keys(defaultSettings) as (keyof ThemeSettings)[];
  const match = (Object.keys(styles) as Style[]).find((id) =>
    keys.every((key) => styles[id].settings[key] === settings[key]),
  );
  return match ?? null;
}

/* ---------- Tokens ---------- */

/** All semantic colors for one mode. Neutral tokens keep their Figma step, on the chosen base. */
export function colorTokens({ accent, base }: ThemeSettings, mode: Mode): Tokens {
  const neutral = bases[base].scale;
  const tokens: Tokens = {};
  for (const [, , values, code] of rows("Semantic/Color")) {
    const alias = aliasOf(values[mode === "light" ? 0 : 1]!);
    const name = code.slice("var(".length, -1);
    const [, family, step] = alias.split("/");
    tokens[name] = family === "mist" ? neutral[step as Step] : primitives.get(alias)!;
  }
  const colors = accents[accent].colors?.(neutral)[mode];
  if (colors) {
    tokens["--primary"] = tokens["--sidebar-primary"] = colors.primary;
    tokens["--primary-foreground"] = tokens["--sidebar-primary-foreground"] = colors.foreground;
    tokens["--primary-hover"] = colors.hover;
    tokens["--ring"] = tokens["--sidebar-ring"] = colors.ring;
    tokens["--link"] = colors.link;
  }
  return tokens;
}

const rem = (value: number) => (value === 0 ? "0" : `${value}rem`);

const radiusTokens = (radius: Radius): Tokens =>
  Object.fromEntries(radiusSteps.map((step, i) => [`--radius-${step}`, rem(radii[radius].values[i]!)]));

const fontTokens = (font: Font): Tokens => ({
  "--font-sans": fonts[font].sans,
  "--font-heading": fonts[font].heading,
});

const densityTokens = (density: Density): Tokens =>
  Object.fromEntries(["sm", "md", "lg"].map((size, i) => [`--size-control-${size}`, rem(densities[density].values[i]!)]));

/* ---------- CSS ---------- */

const block = (selector: string, tokens: Tokens, indent = "") =>
  `${indent}${selector} {\n${Object.entries(tokens)
    .map(([name, value]) => `${indent}  ${name}: ${value};`)
    .join("\n")}\n${indent}}`;

/** Every token for the live preview, on the given selector. */
export function previewCss(settings: ThemeSettings, mode: Mode, selector: string): string {
  return block(selector, {
    "color-scheme": mode,
    ...colorTokens(settings, mode),
    ...radiusTokens(settings.radius),
    ...fontTokens(settings.font),
    ...densityTokens(settings.density),
  });
}

const accentTokens = ["--primary", "--primary-foreground", "--primary-hover", "--ring", "--link"];

/** CSS to paste after the library's stylesheet: the accent, plus whatever differs from Gaga DS. */
export function themeCss(settings: ThemeSettings): string {
  const colors = (mode: Mode) => {
    const defaults = colorTokens(defaultSettings, mode);
    return Object.fromEntries(
      Object.entries(colorTokens(settings, mode)).filter(
        ([name, value]) => accentTokens.includes(name) || value !== defaults[name],
      ),
    );
  };
  const root: Tokens = {
    ...(settings.radius !== "md" ? radiusTokens(settings.radius) : {}),
    ...(settings.font !== "inter" ? fontTokens(settings.font) : {}),
  };
  const parts = [
    `/* ${describe(settings)} — made in the @betterone/ui Playground.\n * Paste after @import "@betterone/ui/styles.css" (or theme.css). */`,
  ];
  if (Object.keys(root).length) parts.push(block(":root", root));
  parts.push(block(':root,\n[data-theme="dark"]', colors("dark")));
  parts.push(block('[data-theme="light"]', colors("light")));
  if (settings.density !== "default") {
    parts.push(
      `/* Desktop only: touch layouts keep 44px targets. */\n@media (min-width: 64rem) {\n${block(":root", densityTokens(settings.density), "  ")}\n}`,
    );
  }
  return `${parts.join("\n\n")}\n`;
}

/** One-line summary, e.g. "Umami · Orange · Stone · Xl · Roomy · Inter". */
export function describe(settings: ThemeSettings): string {
  const style = matchingStyle(settings);
  return [
    style ? styles[style].label : "Custom",
    accents[settings.accent].label,
    bases[settings.base].label,
    `Radius ${radii[settings.radius].label}`,
    densities[settings.density].label,
    fonts[settings.font].label,
  ].join(" · ");
}

const pick = <K extends string>(options: Record<K, unknown>): K => {
  const keys = Object.keys(options) as K[];
  return keys[Math.floor(Math.random() * keys.length)]!;
};

/** A random theme that differs from the current one. */
export function shuffle(current: ThemeSettings): ThemeSettings {
  const next: ThemeSettings = {
    accent: pick(accents),
    base: pick(bases),
    radius: pick(radii),
    density: pick(densities),
    font: pick(fonts),
  };
  return describe(next) === describe(current) ? shuffle(current) : next;
}
