/**
 * Addresses inside the combined example app (examples/inventory-dashboard): the Inventory back
 * office lives at `/`, the Shwe Mart store under `/store`. Every link between the two goes through
 * here, so moving a section means changing one line.
 */
export const INVENTORY_URL = "/";
export const STORE_URL = "/store";
export const STORE_CHECKOUT_URL = `${STORE_URL}/checkout`;
export const STORE_SEARCH_URL = `${STORE_URL}/search`;

/** True when a path belongs to the store section. */
export const isStorePath = (path: string) => path === STORE_URL || path.startsWith(`${STORE_URL}/`);

/** A product's page in the Store. */
export const storeProductUrl = (slug: string) => `${STORE_URL}/product/${slug}`;

/** Store search results. */
export const storeSearchUrl = (q: string) => `${STORE_SEARCH_URL}?q=${encodeURIComponent(q)}`;

/** The Inventory items list, filtered to one product code. */
export const inventoryItemUrl = (sku: string) => `/items?q=${encodeURIComponent(sku)}`;
