import type { StoreHomeData } from "./data/store";
import { AnnouncementBar, StoreHeader, type StoreHeaderProps } from "./components/StoreHeader";
import { CategoryCard, FeatureTile, Hero, ProductCard, PromoBanner, StoreFooter, StoreSection } from "./components/StoreSections";

export interface HomePageProps extends Pick<StoreHeaderProps, "cartCount" | "onSearch"> {
  data: StoreHomeData;
}

/**
 * Storefront home page (Figma: Store / Home, node 29:3390): announcement, header, hero,
 * selling points, categories, popular products, promo code and footer.
 * Content comes in through `data`, so it can be driven by a CMS or API.
 */
export function HomePage({ data, cartCount, onSearch }: HomePageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-toast rounded-md bg-background px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-2 focus:outline-ring"
      >
        Skip to content
      </a>
      {data.announcement ? <AnnouncementBar>{data.announcement}</AnnouncementBar> : null}
      <StoreHeader storeName={data.storeName} nav={data.nav} cartCount={cartCount} onSearch={onSearch} />

      <main id="main" className="mx-auto w-full max-w-screen-2xl flex-1">
        <Hero hero={data.hero} />

        <StoreSection id="why-heading" title={`Why ${data.storeName}`}>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.features.map((f) => (
              <li key={f.title}>
                <FeatureTile feature={f} />
              </li>
            ))}
          </ul>
        </StoreSection>

        <StoreSection id="categories-heading" title="Shop by category" description="Pick a category to browse products.">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {data.categories.map((c) => (
              <li key={c.slug}>
                <CategoryCard category={c} />
              </li>
            ))}
          </ul>
        </StoreSection>

        <StoreSection id="popular-heading" title="Popular this week" description="Customer favourites, restocked daily.">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {data.popular.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </StoreSection>

        {data.promo ? <PromoBanner promo={data.promo} /> : null}
      </main>

      <StoreFooter storeName={data.storeName} companyName={data.companyName} paymentMethods={data.paymentMethods} />
    </div>
  );
}
