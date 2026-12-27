import type { Meta, StoryObj } from "@storybook/react-vite";
import { useGlobals } from "storybook/preview-api";
import { Playground as PlaygroundPage } from "./Playground";

const meta = {
  title: "Layout & Navigation/Playground",
  component: PlaygroundPage,
  parameters: { layout: "fullscreen", controls: { disable: true } },
  args: { mode: "dark", onModeChange: () => {} }, // replaced by the live theme in render
  tags: ["!autodocs"], // a full page: it needs the whole canvas, not a docs block
} satisfies Meta<typeof PlaygroundPage>;
export default meta;

/** Pick a theme, watch the components change, copy the CSS. */
export const Playground: StoryObj<typeof meta> = {
  // Reads and writes the same theme as the toolbar switch, so the whole page changes together.
  render: function Render() {
    const [globals, updateGlobals] = useGlobals();
    return <PlaygroundPage mode={globals.theme === "light" ? "light" : "dark"} onModeChange={(theme) => updateGlobals({ theme })} />;
  },
};
