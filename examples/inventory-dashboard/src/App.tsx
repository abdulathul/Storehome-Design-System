import { useCallback, useEffect, useState } from "react";
import { ThemeProvider, Toaster, TooltipProvider, toast } from "@betterone/ui";
import { AppShell } from "./components/AppShell";
import { DashboardPage, type DashboardState } from "./DashboardPage";
import { ItemsPage, itemDetailHref } from "./ItemsPage";
import { PosPage } from "./PosPage";
import { WebsitePage } from "./WebsitePage";
import { StoreApp } from "./store/StoreApp";
import { isStorePath } from "../../shared/links";
import { fetchDashboard, type StockItem } from "./data/dashboard";
import type { ItemAction } from "./components/StockTableCard";
import type { ItemEdit } from "./components/ItemDetailSheet";

function useDashboard(): DashboardState {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DashboardState>({ status: "loading" });
  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboard({ signal: controller.signal })
      .then((data) => setState({ status: "ready", data }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setState({ status: "error", retry });
      });
    return () => controller.abort();
  }, [attempt, retry]);

  return state;
}

/** Mock save. Replace with a PATCH to your items API. */
const saveItem = (edit: ItemEdit) => new Promise<ItemEdit>((resolve) => setTimeout(() => resolve(edit), 400));

const readOpenSku = () => new URLSearchParams(window.location.search).get("item");

/**
 * Picks the page from the URL: the Shwe Mart store under `/store`, the Inventory back office
 * everywhere else. Links are plain `<a href>`s, so this works with any server that returns
 * index.html for every path (Vite in dev, Cloudflare's single-page-app mode in production).
 * Swap in your router of choice later.
 */
export function App() {
  const state = useDashboard();
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const [edits, setEdits] = useState<Record<string, ItemEdit>>({});
  const [openSku, setOpenSku] = useState<string | null>(readOpenSku);
  const [sold, setSold] = useState<Record<string, number>>({});

  const baseItems = state.status === "ready" ? state.data.items : null;
  const items: StockItem[] | null = baseItems?.map((i) => ({ ...i, ...edits[i.sku], qty: i.qty - (sold[i.sku] ?? 0) })) ?? null;

  const changeOpenSku = (sku: string | null) => {
    setOpenSku(sku);
    const url = new URL(window.location.href);
    if (sku) url.searchParams.set("item", sku);
    else url.searchParams.delete("item");
    window.history.replaceState(null, "", url);
  };

  const onSave = async (item: StockItem, edit: ItemEdit) => {
    try {
      const saved = await saveItem(edit);
      setEdits((e) => ({ ...e, [item.sku]: saved }));
      toast.success(`${saved.name} saved`);
    } catch (err) {
      toast.error(`Couldn't save ${item.name}. Try again.`);
      throw err;
    }
  };

  const onItemAction = (action: ItemAction, item: StockItem) => {
    if (action === "edit") {
      if (path === "/items") changeOpenSku(item.sku);
      else window.location.assign(itemDetailHref(item));
      return;
    }
    toast.info(`${action === "adjust" ? "Adjust stock" : "Delete"}: ${item.name}`);
  };

  const shared = {
    onAddItem: () => toast.info("Add item opens here"),
    onExport: (list: StockItem[]) => toast.success(`Exporting ${list.length} ${list.length === 1 ? "item" : "items"}`),
    onItemAction,
  };

  const openItem = openSku ? items?.find((i) => i.sku === openSku) : undefined;

  return (
    <ThemeProvider defaultTheme="dark">
      <TooltipProvider>
        {isStorePath(path) ? (
          <StoreApp path={path} />
        ) : path === "/orders" || path === "/orders/checkout" ? (
          <PosPage
            items={items}
            onStockSold={(lines) =>
              setSold((s) => lines.reduce((acc, l) => ({ ...acc, [l.sku]: (acc[l.sku] ?? 0) + l.qty }), s))
            }
          />
        ) : path === "/website" ? (
          <AppShell currentPath="/website" breadcrumb={[{ label: "Inventory", href: "/items" }, { label: "Website" }]} unreadNotifications={3}>
            <WebsitePage />
          </AppShell>
        ) : path === "/items" ? (
          <AppShell
            currentPath="/items"
            breadcrumb={[
              { label: "Inventory", href: "/items" },
              ...(openItem ? [{ label: "Items", href: "/items" }, { label: openItem.name }] : [{ label: "Items" }]),
            ]}
            unreadNotifications={3}
          >
            <ItemsPage items={items} openSku={openSku} onOpenSkuChange={changeOpenSku} onSave={onSave} {...shared} />
          </AppShell>
        ) : (
          <AppShell currentPath="/" breadcrumb={[{ label: "Inventory", href: "/items" }, { label: "Dashboard" }]} unreadNotifications={3}>
            <DashboardPage
              state={state}
              itemHref={itemDetailHref}
              onNewStockEntry={() => toast.info("New stock entry opens here")}
              {...shared}
            />
          </AppShell>
        )}
      </TooltipProvider>
      <Toaster />
    </ThemeProvider>
  );
}
