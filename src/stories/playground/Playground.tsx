import { useId, useRef, useState, type ReactNode } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { Button, Textarea, cn } from "../../index";
import { Icon } from "../../icons";
import { focusRing } from "../../lib/styles";
import { PreviewBoard } from "./PreviewBoard";
import {
  accents, bases, defaultSettings, densities, describe, fonts, matchingStyle, previewCss, radii, shuffle, styles, themeCss,
  type Mode, type ThemeSettings,
} from "./theme";

/** The board, plus overlays (menus, dialogs) that render directly under `<body>`. */
const PREVIEW = "[data-playground-preview], body > [data-radix-popper-content-wrapper], body > [data-slot]";

interface OptionsProps<K extends string> {
  label: string;
  hint?: string;
  value: K | null;
  options: Record<K, { label: string }>;
  onChange: (value: K) => void;
  /** Color dot shown before an option's name. */
  swatch?: (key: K) => string;
  /** `tiles`: two columns of buttons. `segments`: one joined row. */
  layout?: "tiles" | "segments";
}

function Options<K extends string>({ label, hint, value, options, onChange, swatch, layout = "segments" }: OptionsProps<K>) {
  const id = useId();
  const tiles = layout === "tiles";
  return (
    <section className="flex flex-col gap-2">
      <h2 id={id} className="type-caption-default text-muted-foreground">{label}</h2>
      <RadioGroupPrimitive.Root
        aria-labelledby={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value ?? ""}
        onValueChange={(next) => onChange(next as K)}
        className={tiles ? "grid grid-cols-2 gap-2" : "flex rounded-md border border-input"}
      >
        {(Object.keys(options) as K[]).map((key) => (
          <RadioGroupPrimitive.Item
            key={key}
            value={key}
            className={cn(
              "flex min-h-control-md cursor-pointer items-center justify-center gap-2 px-2 type-label-medium text-foreground transition-colors hover:bg-accent/50",
              "data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground",
              focusRing,
              tiles
                ? "rounded-md border border-input data-[state=checked]:border-foreground"
                : "flex-1 border-l border-input first:rounded-l-md first:border-l-0 last:rounded-r-md",
              swatch && "justify-start px-3",
            )}
          >
            {swatch ? <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-input" style={{ backgroundColor: swatch(key) }} /> : null}
            {options[key].label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
      {hint ? <p id={`${id}-hint`} className="type-caption-regular text-muted-foreground">{hint}</p> : null}
    </section>
  );
}

function CopyCss({ css }: { css: string }) {
  // Remembers which CSS was copied, so the message clears itself when the theme changes.
  const [result, setResult] = useState<{ css: string; ok: boolean } | null>(null);
  const status = result?.css === css ? result : null;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(css);
      setResult({ css, ok: true });
      timer.current = setTimeout(() => setResult(null), 2000);
    } catch {
      setResult({ css, ok: false });
    }
  }

  return (
    <>
      <Button onClick={copy} leadingIcon={<Icon name={status?.ok ? "check" : "copy"} />}>
        {status?.ok ? "Copied" : "Copy CSS"}
      </Button>
      <span role="status" className="sr-only">{status?.ok ? "CSS copied" : ""}</span>
      {status && !status.ok ? (
        <div className="flex flex-col gap-2" role="alert">
          <p className="type-caption-regular text-destructive">The browser blocked copying. Select the CSS below and copy it.</p>
          <Textarea aria-label="Theme CSS" readOnly value={css} rows={8} className="type-code-default" onFocus={(e) => e.currentTarget.select()} />
        </div>
      ) : null}
    </>
  );
}

const modes: Record<Mode, { label: string }> = { light: { label: "Light" }, dark: { label: "Dark" } };

function Header({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 type-body-small text-muted-foreground">{children}</div>;
}

export interface PlaygroundProps {
  /** The page's theme. Storybook owns it, so this page and the toolbar always agree. */
  mode: Mode;
  onModeChange: (mode: Mode) => void;
}

/** Pick a theme on the left, see every component change on the right, then copy the CSS. */
export function Playground({ mode, onModeChange }: PlaygroundProps) {
  const [settings, setSettings] = useState<ThemeSettings>(defaultSettings);
  const otherMode: Mode = mode === "light" ? "dark" : "light";

  const set = <K extends keyof ThemeSettings>(key: K) => (value: ThemeSettings[K]) =>
    setSettings((current) => ({ ...current, [key]: value }));

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <style>{previewCss(settings, mode, PREVIEW)}</style>

      <aside aria-label="Theme options" className="flex shrink-0 flex-col gap-6 border-b border-border p-6 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-1">
          <h1 className="type-brand-default">Playground</h1>
          <p className="type-body-small text-muted-foreground">Pick a theme and watch our components change. Copy the CSS when you like it.</p>
        </div>
        <Options label="Style" layout="tiles" value={matchingStyle(settings)} options={styles} onChange={(id) => setSettings(styles[id].settings)} />
        <Options label="Accent" layout="tiles" value={settings.accent} options={accents} onChange={set("accent")} swatch={(id) => accents[id].swatch} />
        <Options label="Base" layout="tiles" value={settings.base} options={bases} onChange={set("base")} swatch={(id) => bases[id].scale[300]} />
        <Options label="Radius" value={settings.radius} options={radii} onChange={set("radius")} />
        <Options label="Density" hint="Desktop only. Touch screens keep 44px targets." value={settings.density} options={densities} onChange={set("density")} />
        <Options label="Font" value={settings.font} options={fonts} onChange={set("font")} />
        <Options label="Mode" hint="The CSS always includes both." value={mode} options={modes} onChange={onModeChange} />
        <div className="-mx-6 mt-auto -mb-6 flex flex-col gap-2 border-t border-border bg-background px-6 py-4 lg:sticky lg:-bottom-6">
          <CopyCss css={themeCss(settings)} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" leadingIcon={<Icon name="arrows-left-right" />} onClick={() => setSettings(shuffle)}>Shuffle</Button>
            <Button variant="outline" leadingIcon={<Icon name="arrow-u-up-left" />} onClick={() => setSettings(defaultSettings)}>Reset</Button>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-3 p-6">
        <Header>
          <p aria-live="polite">{describe(settings)}</p>
          <Button variant="outline" size="sm" leadingIcon={<Icon name={otherMode === "light" ? "sun" : "moon"} />} onClick={() => onModeChange(otherMode)}>
            {modes[otherMode].label} mode
          </Button>
        </Header>
        <div data-playground-preview data-theme={mode} className="@container rounded-xl border border-border bg-background p-6 font-sans text-foreground">
          <PreviewBoard />
        </div>
      </main>
    </div>
  );
}
