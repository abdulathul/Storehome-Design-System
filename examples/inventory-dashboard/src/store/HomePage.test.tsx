import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { ThemeProvider, Toaster } from "@betterone/ui";
import { HomePage, type HomePageProps } from "./HomePage";
import { storeHomeData } from "./data/store";

function renderHome(props: Partial<HomePageProps> = {}) {
  return render(
    <ThemeProvider storageKey={null}>
      <HomePage data={structuredClone(storeHomeData)} {...props} />
      <Toaster />
    </ThemeProvider>,
  );
}

describe("Store home", () => {
  it("shows the hero, sections and footer", () => {
    renderHome();
    expect(screen.getByRole("heading", { level: 1, name: "Everyday groceries, delivered fresh" })).toBeInTheDocument();
    for (const name of ["Why Shwe Mart", "Shop by category", "Popular this week", "10% off your first order"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Shop now" })).toHaveAttribute("href", "/store/shop");
    expect(screen.getByText(`© ${new Date().getFullYear()} Shwe Retail Co., Ltd. All rights reserved.`)).toBeInTheDocument();
  });

  it("links categories and products, with stock states", () => {
    renderHome();
    expect(screen.getByRole("link", { name: /Drinks\s*5 items/ })).toHaveAttribute("href", "/store/category/drinks");
    const rice = screen.getByRole("link", { name: /Paw San Rice 5kg/ });
    expect(rice).toHaveAttribute("href", "/store/product/paw-san-rice-5kg");
    expect(within(rice).getByText("Only 3 left")).toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /Eggs \(10\)/ })).getByText("Out of stock")).toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /Iced Milk Tea/ })).getByText("24 in stock")).toBeInTheDocument();
  });

  it("'Staff' in the top menu links to the Inventory dashboard (no footer link)", () => {
    renderHome();
    const menu = screen.getByRole("navigation", { name: "Main" });
    const staff = within(menu).getByRole("link", { name: /^Staff\s*\(staff only\)$/ });
    expect(staff).toHaveAttribute("href", "/");
    expect(staff.querySelector('[data-slot="badge"] svg')).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Staff: Inventory dashboard/ })).not.toBeInTheDocument();
  });

  it("names the cart with its count", () => {
    renderHome({ cartCount: 2 });
    expect(screen.getByRole("link", { name: "Cart, 2 items" })).toHaveAttribute("href", "/store/checkout");
  });

  it("searches with the header form and '/' jumps to it", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    renderHome({ onSearch });
    await user.keyboard("/");
    const desktopSearch = screen.getByRole("searchbox", { name: "Search products" });
    expect(desktopSearch).toHaveFocus();
    await user.type(desktopSearch, "  rice {Enter}");
    expect(onSearch).toHaveBeenCalledWith("rice");
  });

  it("copies the promo code", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    renderHome();
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("WELCOME10");
    expect(await screen.findByText("Code WELCOME10 copied")).toBeInTheDocument();
  });

  it("opens the mobile menu", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("link", { name: "Offers" })).toHaveAttribute("href", "/store/offers");
  });

  it("has no accessibility violations", async () => {
    const { container } = renderHome({ cartCount: 2 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
