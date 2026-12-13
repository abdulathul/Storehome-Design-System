import { render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";
import { App } from "./App";

describe("Website page", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("is linked under Storefront in the sidebar", () => {
    render(<App />);
    const storefront = screen.getByRole("group", { name: "Storefront" });
    expect(within(storefront).getByRole("link", { name: "Website" })).toHaveAttribute("href", "/website");
  });

  it("/website shows the page, marked current in the sidebar", async () => {
    window.history.replaceState(null, "", "/website");
    const { container } = render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Website" })).toBeInTheDocument();
    const storefront = screen.getByRole("group", { name: "Storefront" });
    expect(within(storefront).getByRole("link", { name: "Website" })).toHaveAttribute("aria-current", "page");
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByText("Website")).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows Fig 1, the likes-to-coins machine, with its live readout", () => {
    window.history.replaceState(null, "", "/website");
    const { container } = render(<App />);
    expect(screen.getByText("Likes to coins")).toBeInTheDocument();
    expect(container.querySelector(".lk-stage svg")).not.toBeNull();
    expect(container.textContent).toMatch(/likes \d+ · wasted \d+ · coins \d+ · \d+% lost/);
  });
});
