import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { ThemeProvider } from "@betterone/ui";
import { AppShell } from "./components/AppShell";
import { DashboardPage, type DashboardPageProps } from "./DashboardPage";
import { dashboardFixture } from "./data/dashboard";
import { pageRange } from "./lib/format";

function renderPage(props: Partial<DashboardPageProps> = {}) {
  return render(
    <ThemeProvider storageKey={null}>
      <AppShell currentPath="/" breadcrumb={[{ label: "Inventory", href: "/items" }, { label: "Dashboard" }]}>
        <DashboardPage state={{ status: "ready", data: structuredClone(dashboardFixture) }} {...props} />
      </AppShell>
    </ThemeProvider>,
  );
}

const bodyRows = () => within(screen.getByRole("table", { name: "Items" })).getAllByRole("row").slice(1);

describe("Inventory dashboard", () => {
  it("shows the page, alert, KPIs and charts", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("10 items are below reorder level");
    for (const label of ["Stock value", "Items", "Low stock", "Movements today"]) {
      expect(screen.getAllByRole("heading", { name: label }).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("Saturday: 70 orders")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByRole("link", { name: "Inventory" })).toHaveAttribute("href", "/items");
  });

  it("shows skeletons while loading", () => {
    render(<DashboardPage state={{ status: "loading" }} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(document.querySelector("[aria-busy=true]")).toBeTruthy();
  });

  it("offers a retry on error", async () => {
    const retry = vi.fn();
    render(<DashboardPage state={{ status: "error", retry }} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("searches by name or code and shows an empty state", async () => {
    const user = userEvent.setup();
    renderPage();
    const search = screen.getByRole("searchbox", { name: "Search items" });
    await user.type(search, "bak-00");
    expect(bodyRows()).toHaveLength(5);
    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.getByText("No items match your search.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(bodyRows()).toHaveLength(5);
  });

  it("'/' focuses the search box", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.keyboard("/");
    expect(screen.getByRole("searchbox", { name: "Search items" })).toHaveFocus();
  });

  it("selects rows, selects a page, and pages through", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    renderPage({ onExport });
    await user.click(screen.getByRole("checkbox", { name: "Select Iced Milk Tea" }));
    expect(screen.getByText("1 of 22 selected")).toBeInTheDocument();
    expect(bodyRows()[0]).toHaveAttribute("data-state", "selected");

    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(onExport).toHaveBeenCalledWith([expect.objectContaining({ name: "Iced Milk Tea" })]);

    await user.click(screen.getByRole("checkbox", { name: "Select all items on this page" }));
    expect(screen.getByText("5 of 22 selected")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "2" }));
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute("aria-current", "page");
    expect(within(bodyRows()[0]!).getByText("Butter Bun")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select all items on this page" })).not.toBeChecked();
  });

  it("row actions report the item", async () => {
    const user = userEvent.setup();
    const onItemAction = vi.fn();
    renderPage({ onItemAction });
    await user.click(screen.getByRole("button", { name: "Actions for Lime Soda" }));
    await user.click(await screen.findByRole("menuitem", { name: "Adjust stock" }));
    expect(onItemAction).toHaveBeenCalledWith("adjust", expect.objectContaining({ sku: "BEV-002" }));
  });

  it("links to the Store: sidebar and 'View in store'", async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderPage();
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: /View store/ })).toHaveAttribute("href", "/store");
    await user.click(screen.getByRole("button", { name: "Actions for Iced Milk Tea" }));
    await user.click(await screen.findByRole("menuitem", { name: "View in store" }));
    expect(open).toHaveBeenCalledWith("/store/product/iced-milk-tea", "_blank", "noopener,noreferrer");
  });

  it("pageRange keeps first, last and neighbours", () => {
    expect(pageRange(2, 10)).toEqual([1, 2, 3, "ellipsis", 10]);
    expect(pageRange(6, 10)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 10]);
    expect(pageRange(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("has no accessibility violations", async () => {
    const { container } = renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
