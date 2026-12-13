import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  IconButton,
  Input,
  Label,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  cn,
} from "@betterone/ui";
import { Icon } from "@betterone/ui/icons";
import type { NavLink } from "../data/store";
import { STORE_CHECKOUT_URL, STORE_SEARCH_URL, STORE_URL } from "../../../../shared/links";

/** Thin message bar above the header (Figma: Molecules/Announcement Bar). */
export function AnnouncementBar({ children }: { children: string }) {
  return (
    <div className="flex min-h-9 items-center justify-center bg-primary px-4 py-2 text-center type-label-medium text-primary-foreground">
      {children}
    </div>
  );
}

/** Store logo + name, links home. */
export function StoreBrand({ name, className }: { name: string; className?: string }) {
  return (
    <a href={STORE_URL} className={cn("flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-ring", className)}>
      <span className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground">
        <Icon name="storefront" size="md" />
      </span>
      <span className="type-heading-h4 text-foreground">{name}</span>
    </a>
  );
}

function SearchForm({ onSearch, className, shortcut }: { onSearch?: (query: string) => void; className?: string; shortcut?: boolean }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  // "/" jumps to search (Figma shows the Kbd hint) unless the user is already typing.
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) onSearch?.(q);
  };

  return (
    <form role="search" action={STORE_SEARCH_URL} onSubmit={submit} className={cn("relative", className)}>
      <Label htmlFor={id} className="sr-only">
        Search products
      </Label>
      <Icon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        placeholder="Search item, code or barcode"
        aria-keyshortcuts={shortcut ? "/" : undefined}
        className={cn("pl-9", shortcut && "md:pr-9")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {shortcut ? (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-sm border border-border bg-muted px-1.5 type-caption-default text-muted-foreground md:block"
        >
          /
        </kbd>
      ) : null}
    </form>
  );
}

/** Menu link text; staff-only links get a lock badge (hidden from screen readers, which hear "staff only"). */
function NavLabel({ link }: { link: NavLink }) {
  if (!link.locked) return <>{link.label}</>;
  return (
    <>
      {link.label}
      <Badge variant="secondary" aria-hidden="true" className="px-1" icon={<Icon name="lock" className="size-icon-xs!" />} />
      <span className="sr-only"> (staff only)</span>
    </>
  );
}

export interface StoreHeaderProps {
  storeName: string;
  nav: NavLink[];
  /** Items in the cart; shown as a count on the cart button. */
  cartCount?: number;
  cartHref?: string;
  onSearch?: (query: string) => void;
}

/**
 * Storefront header (Figma: Organisms/Store Header): logo, page links, search and cart.
 * Below 768px the links move into a left Sheet and search gets its own full-width row.
 */
export function StoreHeader({ storeName, nav, cartCount = 0, cartHref = STORE_CHECKOUT_URL, onSearch }: StoreHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const cartLabel = cartCount > 0 ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Cart, empty";

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:h-16 md:flex-nowrap md:gap-x-5 md:px-6 md:py-0">
        <IconButton
          variant="ghost"
          className="md:hidden"
          icon={<Icon name="list" />}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        />
        <StoreBrand name={storeName} />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex gap-1">
            {nav.map((link) => (
              <li key={link.href}>
                <Button variant="ghost" asChild>
                  <a href={link.href}>
                    <NavLabel link={link} />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex-1" />
        <SearchForm onSearch={onSearch} shortcut className="order-last basis-full md:order-none md:basis-auto md:w-70" />
        <div className="relative">
          <Button asChild variant="outline" className="size-control-md min-w-control-md px-0">
            <a href={cartHref} aria-label={cartLabel}>
              <Icon name="shopping-cart" />
            </a>
          </Button>
          {cartCount > 0 ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 type-caption-default text-primary-foreground"
            >
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          ) : null}
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 max-w-72">
          <SheetHeader>
            <SheetTitle>
              <StoreBrand name={storeName} />
            </SheetTitle>
            <SheetDescription className="sr-only">Store pages</SheetDescription>
          </SheetHeader>
          <Separator />
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {nav.map((link) => (
                <li key={link.href}>
                  <Button variant="ghost" asChild className="w-full justify-start">
                    <a href={link.href} onClick={() => setMenuOpen(false)}>
                      <NavLabel link={link} />
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
