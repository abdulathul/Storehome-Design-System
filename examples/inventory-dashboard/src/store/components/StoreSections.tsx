import type { ReactNode } from "react";
import { Badge, Button, Card, cn, toast } from "@betterone/ui";
import { Icon } from "@betterone/ui/icons";
import { type Category, type Feature, type Product, type Promo, type StoreHomeData } from "../data/store";
import { stockStatus } from "../../../../shared/catalog";
import { FeedbackButton } from "../../../../shared/feedback";
import { formatKs } from "../../lib/format";
import { STORE_URL, storeProductUrl } from "../../../../shared/links";

/*
 * Storefront building blocks from the Figma Store app (Organisms/Hero, Molecules/Feature Tile,
 * Molecules/Category Card, Molecules/Product Card, Organisms/Promo Banner, Organisms/Store Footer).
 * Built only from @betterone/ui components and tokens; they move to `@betterone/product` later.
 */

/** Grey image slot with a package icon, used when a picture is missing. */
function ImageSlot({ src, alt = "", className, dimmed }: { src?: string; alt?: string; className?: string; dimmed?: boolean }) {
  return (
    <div className={cn("grid place-items-center overflow-hidden bg-secondary text-secondary-foreground", dimmed && "opacity-50", className)}>
      {src ? <img src={src} alt={alt} loading="lazy" className="size-full object-cover" /> : <Icon name="package" size="lg" />}
    </div>
  );
}

/** Section with an h2 title and optional description (Figma: section frames on Store / Home). */
export function StoreSection({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 px-4 py-6 md:px-6">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="type-heading-h2 text-foreground">
          {title}
        </h2>
        {description ? <p className="type-body-default text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Hero({ hero }: { hero: StoreHomeData["hero"] }) {
  return (
    <section className="grid items-center gap-10 px-4 py-10 md:px-10 md:py-12 lg:grid-cols-2">
      <div className="flex flex-col items-start gap-4">
        {hero.eyebrow ? (
          <p className="flex items-center gap-2 rounded-full border border-border px-3 py-1 type-label-medium text-foreground">
            {hero.badge ? <Badge>{hero.badge}</Badge> : null}
            {hero.eyebrow}
          </p>
        ) : null}
        <h1 className="max-w-130 type-heading-h1 text-foreground">{hero.title}</h1>
        <p className="max-w-120 type-body-large text-muted-foreground">{hero.text}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" asChild>
            <a href={hero.primary.href}>{hero.primary.label}</a>
          </Button>
          {hero.secondary ? (
            <Button size="lg" variant="outline" asChild>
              <a href={hero.secondary.href}>{hero.secondary.label}</a>
            </Button>
          ) : null}
        </div>
      </div>
      <ImageSlot
        src={hero.image?.src}
        alt={hero.image?.alt}
        className="h-60 w-full rounded-xl border border-border sm:h-80 lg:max-w-120 lg:justify-self-end"
      />
    </section>
  );
}

export function FeatureTile({ feature }: { feature: Feature }) {
  return (
    <Card className="flex-row items-start gap-3 p-5 shadow-none">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
        <Icon name={feature.icon} size="md" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="type-label-semibold text-foreground">{feature.title}</h3>
        <p className="type-body-small text-muted-foreground">{feature.text}</p>
      </div>
    </Card>
  );
}

const cardLink = [
  "group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground transition-colors",
  "hover:border-primary focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring",
].join(" ");

export function CategoryCard({ category }: { category: Category }) {
  return (
    <a href={`${STORE_URL}/category/${category.slug}`} className={cardLink}>
      <ImageSlot src={category.image} className="h-31 border-b border-border" />
      <span className="flex flex-col p-3">
        <span className="type-label-semibold text-foreground">{category.name}</span>
        <span className="type-caption-regular text-muted-foreground">
          {category.itemCount} {category.itemCount === 1 ? "item" : "items"}
        </span>
      </span>
    </a>
  );
}

/** Same stock rule as the Inventory app: low stock (at or below reorder level) → "Only N left". */
function StockBadge({ product }: { product: Product }) {
  const status = stockStatus(product);
  if (status === "out-of-stock") return <Badge variant="destructive">Out of stock</Badge>;
  if (status === "low-stock") return <Badge variant="warning">Only {product.qty} left</Badge>;
  return <Badge variant="success">{product.qty} in stock</Badge>;
}

export function ProductCard({ product }: { product: Product }) {
  const soldOut = stockStatus(product) === "out-of-stock";
  return (
    <a href={storeProductUrl(product.slug)} className={cn(cardLink, "shadow-xs")}>
      <ImageSlot src={product.image} alt="" dimmed={soldOut} className="h-31" />
      <div className="flex flex-col gap-0.5 p-3">
        <h3 className="truncate type-label-medium text-card-foreground">{product.name}</h3>
        {product.nameMy ? (
          <span lang="my" className="truncate type-caption-regular text-muted-foreground">
            {product.nameMy}
          </span>
        ) : null}
        <span className="flex items-center justify-between gap-2">
          <span className="type-label-semibold text-card-foreground tabular-nums">{formatKs(product.price)}</span>
          <StockBadge product={product} />
        </span>
      </div>
    </a>
  );
}

/** Inverted banner (foreground fill, background text) so it stands out in both themes. */
export function PromoBanner({ promo }: { promo: Promo }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promo.code);
      toast.success(`Code ${promo.code} copied`);
    } catch {
      toast.error("Couldn't copy. Select the code and copy it by hand.");
    }
  };
  return (
    <div className="px-4 pb-6 md:px-6">
      <section
        aria-labelledby="promo-heading"
        className="flex flex-col gap-6 rounded-2xl bg-foreground p-6 text-background md:flex-row md:items-center md:justify-between md:p-8"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id="promo-heading" className="type-heading-h2">
            {promo.title}
          </h2>
          <p className="type-body-default opacity-80">{promo.text}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="select-all rounded-md border border-dashed border-background px-4 py-2 type-label-semibold">{promo.code}</span>
          <Button size="lg" variant="secondary" leadingIcon={<Icon name="copy" />} onClick={copy}>
            Copy code
          </Button>
        </div>
      </section>
    </div>
  );
}

export function StoreFooter({ storeName, companyName, paymentMethods }: Pick<StoreHomeData, "storeName" | "companyName" | "paymentMethods">) {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 px-4 py-8 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex flex-col gap-2">
          <p className="type-heading-h4 text-foreground">{storeName}</p>
          <p className="type-body-small text-muted-foreground">
            © {new Date().getFullYear()} {companyName} All rights reserved.
          </p>
          <div className="mt-2">
            <FeedbackButton app="store" variant="outline">
              Report a problem
            </FeedbackButton>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="type-label-semibold text-foreground">We accept</p>
          <ul className="flex flex-wrap gap-2">
            {paymentMethods.map((m) => (
              <li key={m}>
                <Badge variant="outline">{m}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
