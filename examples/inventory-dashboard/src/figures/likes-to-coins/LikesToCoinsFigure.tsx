import { useEffect, useRef } from "react";
import { useTheme } from "@betterone/ui";
import "../../../../shared/anatomy-kit/iso.css";
import "./likes.css";
import { DATA, PLATE_HTML } from "./art.generated.mjs";
import { mount } from "./live.mjs";

/**
 * Fig 1 · Likes to coins. An isometric machine, drawn with the anatomy kit: likes are heart tokens,
 * a sensor and a kicker throw most of them into a waste bin, and only ten eligible hearts inside one
 * payout window become a coin. The art is built by `build.mjs`; `live.mjs` runs the machine.
 * Follows the app's light/dark theme.
 */
export function LikesToCoinsFigure() {
  const host = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const figure = host.current?.querySelector(".iso-figure");
    if (!figure) return;
    return mount(figure, DATA);
  }, []);

  return <div ref={host} className="iso" data-theme={resolvedTheme} dangerouslySetInnerHTML={{ __html: PLATE_HTML }} />;
}
