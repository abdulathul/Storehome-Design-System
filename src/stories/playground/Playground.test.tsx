import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { Playground as PlaygroundPage } from "./Playground";
import {
  accents, bases, colorTokens, defaultSettings, matchingStyle, shuffle, styles, themeCss,
  type Accent, type Base, type Mode,
} from "./theme";

function Playground() {
  const [mode, setMode] = useState<Mode>("dark");
  return <PlaygroundPage mode={mode} onModeChange={setMode} />;
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("theme tokens", () => {
  it.each(["light", "dark"] as Mode[])("default %s colors equal the library's generated tokens", (mode) => {
    const css = readFileSync("src/styles/generated/tokens.css", "utf8");
    const start = css.indexOf(mode === "dark" ? ":root,\n" : '\n[data-theme="light"]');
    const block = css.slice(start, css.indexOf("}", start));
    const generated = Object.fromEntries([...block.matchAll(/(--[\w-]+): (#\w+);/g)].map((m) => [m[1], m[2]]));
    expect(colorTokens(defaultSettings, mode)).toEqual(generated);
  });

  const combos = (Object.keys(accents) as Accent[]).flatMap((accent) =>
    (Object.keys(bases) as Base[]).flatMap((base) => (["light", "dark"] as Mode[]).map((mode) => ({ accent, base, mode }))),
  );
  it.each(combos)("$accent on $base ($mode) passes WCAG AA", ({ accent, base, mode }) => {
    const t = colorTokens({ ...defaultSettings, accent, base }, mode);
    const text = [
      ["--primary-foreground", "--primary"], ["--primary-foreground", "--primary-hover"],
      ["--link", "--background"], ["--link", "--card"],
      ["--foreground", "--background"], ["--card-foreground", "--card"],
      ["--muted-foreground", "--card"], ["--muted-foreground", "--muted"], ["--accent-foreground", "--accent"],
    ];
    for (const [fg, bg] of text) expect(contrast(t[fg!]!, t[bg!]!), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["--ring"]!, t["--background"]!), "ring").toBeGreaterThanOrEqual(3);
  });
});

describe("themeCss", () => {
  it("only sets variables the library really uses", () => {
    const library = ["tokens.css", "theme.css"].map((f) => readFileSync(`src/styles/generated/${f}`, "utf8")).join("\n");
    const names = [...themeCss(styles.umami.settings).matchAll(/^\s+(--[\w-]+):/gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(20);
    for (const name of names) expect(library).toContain(`${name}:`);
  });

  it("leaves out what did not change, and keeps touch sizes", () => {
    const css = themeCss(defaultSettings);
    expect(css).toContain("--primary: #45eaa5");
    expect(css).not.toMatch(/--radius|--font|--size-control|--background/);
    expect(themeCss({ ...defaultSettings, density: "compact" })).toMatch(/@media \(min-width: 64rem\) \{\s+:root \{\s+--size-control-sm: 1\.75rem/);
  });

  it("shuffle always changes something", () => {
    for (let i = 0; i < 50; i++) expect(shuffle(defaultSettings)).not.toEqual(defaultSettings);
  });
});

describe("Playground", () => {
  const css = () => document.body.querySelector("style")!.textContent!;
  const option = (group: string, name: string) =>
    within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name });

  it("applies a style, then shows no style once a setting is changed", async () => {
    const user = userEvent.setup();
    render(<Playground />);
    expect(option("Style", "BetterOne")).toBeChecked();
    await user.click(option("Style", "Umami"));
    expect(option("Accent", "Orange")).toBeChecked();
    expect(option("Radius", "Xl")).toBeChecked();
    expect(css()).toContain("--primary: #fb923c");
    await user.click(option("Mode", "Light"));
    expect(css()).toContain("--primary: #c2410c");
    await user.click(option("Accent", "Blue"));
    expect(css()).toContain("--primary: #1447e6");
    expect(option("Style", "Umami")).not.toBeChecked();
    expect(matchingStyle({ ...styles.umami.settings, accent: "blue" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(option("Style", "BetterOne")).toBeChecked();
  });

  it("copies the CSS, and offers it as text if copying is blocked", async () => {
    const user = userEvent.setup();
    render(<Playground />);
    await user.click(option("Style", "Haileng"));
    await user.click(screen.getByRole("button", { name: "Copy CSS" }));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(themeCss(styles.haileng.settings));

    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("blocked"));
    await user.click(screen.getByRole("button", { name: "Copied" }));
    expect(await screen.findByRole("textbox", { name: "Theme CSS" })).toHaveValue(themeCss(styles.haileng.settings));
  });

  it("switches between dark and light, keeping the picked theme", async () => {
    const user = userEvent.setup();
    render(<Playground />);
    await user.click(option("Accent", "Rose"));
    await user.click(screen.getByRole("button", { name: "Light mode" }));
    expect(option("Mode", "Light")).toBeChecked();
    expect(css()).toContain("--primary: #e11d48");
    await user.click(screen.getByRole("button", { name: "Dark mode" }));
    expect(option("Mode", "Dark")).toBeChecked();
    expect(css()).toContain("--primary: #fb7185");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Playground />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
