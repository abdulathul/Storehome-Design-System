import { dashboardFixture } from "../inventory-dashboard/src/data/dashboard";
import { storeHomeData } from "../inventory-dashboard/src/store/data/store";
import { catalog, groupCounts, lowStockItems, stockStatus } from "./catalog";

describe("Inventory ↔ Store share one catalogue", () => {
  it("the dashboard table lists every catalogue item", () => {
    expect(dashboardFixture.items).toBe(catalog);
  });

  it("the low-stock alert counts the same items the Store marks as low or sold out", () => {
    expect(dashboardFixture.lowStockCount).toBe(lowStockItems(catalog).length);
    expect(dashboardFixture.kpis.find((k) => k.id === "low-stock")?.value).toBe(String(lowStockItems(catalog).length));
  });

  it("Store products are catalogue items, so price and stock match Inventory", () => {
    for (const product of storeHomeData.popular) {
      const item = catalog.find((i) => i.sku === product.sku);
      expect(item).toBe(product);
    }
    expect(storeHomeData.popular.map(stockStatus)).toEqual(["in-stock", "in-stock", "low-stock", "out-of-stock"]);
  });

  it("Store category counts come from the catalogue", () => {
    expect(storeHomeData.categories.map((c) => c.itemCount)).toEqual(groupCounts(catalog).map((g) => g.count));
  });

  it("slugs and item codes are unique (they are used in links)", () => {
    expect(new Set(catalog.map((i) => i.slug)).size).toBe(catalog.length);
    expect(new Set(catalog.map((i) => i.sku)).size).toBe(catalog.length);
  });
});
