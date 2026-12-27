import type { Meta, StoryObj } from "@storybook/react-vite";
import { Playground as PlaygroundPage } from "./Playground";

const meta = {
  title: "Layout & Navigation/Playground",
  component: PlaygroundPage,
  parameters: { layout: "fullscreen", controls: { disable: true } },
  tags: ["!autodocs"], // a full page: it needs the whole canvas, not a docs block
} satisfies Meta<typeof PlaygroundPage>;
export default meta;

/** Pick a theme, watch the components change, copy the CSS. */
export const Playground: StoryObj<typeof meta> = {
  render: (_args, { globals }) => <PlaygroundPage toolbarMode={globals.theme === "light" ? "light" : "dark"} />,
};
