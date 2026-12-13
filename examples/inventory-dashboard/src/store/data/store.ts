/**
 * Store home content and catalogue data. Replace `storeHomeData` with your CMS / API response;
 * the UI only depends on these types.
 */
import type { IconName } from "@betterone/ui/icons";
import { catalog, groupCounts, type CatalogItem } from "../../../../shared/catalog";
import { INVENTORY_URL, STORE_URL } from "../../../../shared/links";

export interface NavLink {
  label: string;
  href: string;
  /** Staff-only area: shows a small lock badge next to the label. */
  locked?: boolean;
}

export interface Feature {
  icon: IconName;
  title: string;
  text: string;
}

export interface Category {
  slug: string;
  name: string;
  itemCount: number;
  image?: string;
}

/** A product in the Store is a product from the shared catalogue (the same one Inventory manages). */
export type Product = CatalogItem;

export interface Promo {
  title: string;
  text: string;
  code: string;
}

export interface StoreHomeData {
  storeName: string;
  companyName: string;
  announcement?: string;
  nav: NavLink[];
  hero: {
    badge?: string;
    eyebrow?: string;
    title: string;
    text: string;
    primary: NavLink;
    secondary?: NavLink;
    image?: { src: string; alt: string };
  };
  features: Feature[];
  categories: Category[];
  popular: Product[];
  promo?: Promo;
  paymentMethods: string[];
}

/** Popular products, by slug. Their price and stock come live from the catalogue. */
const POPULAR = ["iced-milk-tea", "butter-bun", "paw-san-rice-5kg", "eggs-10"];

export const storeHomeData: StoreHomeData = {
  storeName: "Shwe Mart",
  companyName: "Shwe Retail Co., Ltd.",
  announcement: "Free delivery in Yangon on orders over 30,000 Ks",
  nav: [
    { label: "Shop", href: `${STORE_URL}/shop` },
    { label: "Categories", href: `${STORE_URL}/categories` },
    { label: "Offers", href: `${STORE_URL}/offers` },
    { label: "Delivery", href: `${STORE_URL}/delivery` },
    { label: "Staff", href: INVENTORY_URL, locked: true },
  ],
  hero: {
    badge: "New",
    eyebrow: "Fresh bakery every morning",
    title: "Everyday groceries, delivered fresh",
    text: "Shop drinks, bakery, groceries and household essentials from Shwe Mart with fast city delivery.",
    primary: { label: "Shop now", href: `${STORE_URL}/shop` },
    secondary: { label: "View offers", href: `${STORE_URL}/offers` },
  },
  features: [
    { icon: "truck", title: "Fast delivery", text: "Same-day delivery across the city." },
    { icon: "leaf", title: "Fresh & trusted", text: "Quality checked groceries and bakery." },
    { icon: "shield-check", title: "Secure payment", text: "Cash on delivery, KBZPay and Wave." },
  ],
  categories: groupCounts(catalog).map(({ group, count }) => ({ slug: group.toLowerCase(), name: group, itemCount: count })),
  popular: POPULAR.map((slug) => catalog.find((item) => item.slug === slug)).filter((item): item is CatalogItem => Boolean(item)),
  promo: {
    title: "10% off your first order",
    text: "Use the code at checkout. Valid on all categories.",
    code: "WELCOME10",
  },
  paymentMethods: ["Cash on delivery", "KBZPay", "Wave Pay"],
};
