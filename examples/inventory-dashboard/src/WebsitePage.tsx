import { useEffect } from "react";
import { LikesToCoinsFigure } from "./figures/likes-to-coins/LikesToCoinsFigure";

/**
 * Storefront → Website. Its body holds Fig 1, the likes-to-coins machine.
 */
export function WebsitePage() {
  useEffect(() => {
    document.title = "Website · Shwe Retail Inventory";
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-5 p-4 lg:p-6">
      <h1 className="type-heading-h2 text-foreground">Website</h1>
      <LikesToCoinsFigure />
    </div>
  );
}
