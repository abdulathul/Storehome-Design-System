import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { catalog, type CatalogItem } from "../../../shared/catalog";

/** Orders at or above this subtotal ship free (matches the announcement bar). */
export const FREE_DELIVERY_MIN = 30_000;
/** Delivery fee below the free-delivery minimum, in kyat. */
export const DELIVERY_FEE = 2_000;

export interface CartLine {
  item: CatalogItem;
  qty: number;
}

interface StoredLine {
  slug: string;
  qty: number;
}

interface CartContextValue {
  lines: CartLine[];
  /** Total number of units, shown on the header cart button. */
  count: number;
  subtotal: number;
  delivery: number;
  total: number;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "shwe-mart-cart";

/** What a first-time visitor sees in the example (the items in the Figma checkout). */
export const DEMO_CART: StoredLine[] = [
  { slug: "iced-milk-tea", qty: 2 },
  { slug: "butter-bun", qty: 2 },
  { slug: "paw-san-rice-5kg", qty: 2 },
];

function readStored(): StoredLine[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((l): l is StoredLine => typeof l?.slug === "string" && typeof l?.qty === "number") : null;
  } catch {
    return null;
  }
}

/** Keeps a line within 1…stock; drops it if the product is gone or sold out. */
function toLines(stored: StoredLine[]): CartLine[] {
  return stored.flatMap(({ slug, qty }) => {
    const item = catalog.find((i) => i.slug === slug);
    if (!item || item.qty <= 0) return [];
    return [{ item, qty: Math.max(1, Math.min(Math.round(qty), item.qty)) }];
  });
}

export interface CartProviderProps {
  children: ReactNode;
  /** Starting cart when nothing is saved yet. @default DEMO_CART */
  initial?: StoredLine[];
  /** Save the cart in this browser so it survives page loads. @default true */
  persist?: boolean;
}

/**
 * The shopper's cart. Quantities are capped by stock from the shared catalogue, so the Store can
 * never sell more than Inventory has. Saved in localStorage (per browser); a real store would also
 * save it on the server for signed-in shoppers.
 */
export function CartProvider({ children, initial = DEMO_CART, persist = true }: CartProviderProps) {
  const [stored, setStored] = useState<StoredLine[]>(() => (persist ? readStored() : null) ?? initial);

  useEffect(() => {
    if (!persist) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      /* storage unavailable: the cart lasts for this page only */
    }
  }, [stored, persist]);

  const setQty = useCallback((slug: string, qty: number) => {
    setStored((prev) => prev.map((l) => (l.slug === slug ? { ...l, qty } : l)));
  }, []);
  const remove = useCallback((slug: string) => setStored((prev) => prev.filter((l) => l.slug !== slug)), []);
  const clear = useCallback(() => setStored([]), []);

  const value = useMemo<CartContextValue>(() => {
    const lines = toLines(stored);
    const subtotal = lines.reduce((sum, l) => sum + l.item.price * l.qty, 0);
    const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      delivery,
      total: subtotal + delivery,
      setQty,
      remove,
      clear,
    };
  }, [stored, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
