import { useEffect } from "react";
import { HomePage } from "./HomePage";
import { CheckoutPage } from "./CheckoutPage";
import { CartProvider, useCart } from "./cart";
import { storeHomeData } from "./data/store";
import { STORE_CHECKOUT_URL, storeSearchUrl } from "../../../shared/links";

const search = (q: string) => window.location.assign(storeSearchUrl(q));

function StoreRoutes({ path }: { path: string }) {
  const { count } = useCart();
  if (path === STORE_CHECKOUT_URL) return <CheckoutPage data={storeHomeData} onSearch={search} />;
  return <HomePage data={storeHomeData} cartCount={count} onSearch={search} />;
}

/**
 * The Shwe Mart store section (Figma: Store / Home, node 29:3390), mounted at `/store` in the
 * combined app. `App` renders it for every `/store…` path; theme, tooltips and toasts come from `App`.
 */
export function StoreApp({ path }: { path: string }) {
  useEffect(() => {
    const previous = document.title;
    document.title = "Shwe Mart · Everyday groceries, delivered fresh";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <CartProvider>
      <StoreRoutes path={path} />
    </CartProvider>
  );
}
