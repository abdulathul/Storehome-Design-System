import { Fragment, useState, type ReactNode } from "react";
import {
  Avatar,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  Sidebar,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  cn,
  useTheme,
} from "@betterone/ui";
import { Icon, type IconName } from "@betterone/ui/icons";
import { STORE_URL } from "../../../shared/links";
import { FeedbackButton } from "../../../shared/feedback";

interface NavItem {
  label: string;
  href: string;
  icon: IconName;
}

const NAV: { label: string; items: NavItem[] }[] = [
  { label: "Overview", items: [{ label: "Dashboard", href: "/", icon: "squares-four" }] },
  {
    label: "Stock",
    items: [
      { label: "Items", href: "/items", icon: "package" },
      { label: "Warehouses", href: "/warehouses", icon: "warehouse" },
      { label: "Stock movements", href: "/movements", icon: "arrows-left-right" },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "Orders", href: "/orders", icon: "receipt" },
      { label: "Customers", href: "/customers", icon: "users" },
    ],
  },
];

const DESKTOP = "(min-width: 1024px)";

function NavContent({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  return (
    <>
      <SidebarHeader>
        <div className="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
          <Icon name="storefront" size="md" />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-label-semibold text-sidebar-foreground">Shwe Retail</span>
          <span className="truncate type-caption-regular text-muted-foreground">Inventory</span>
        </div>
      </SidebarHeader>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV.map((group) => (
          <SidebarGroup key={group.label} aria-label={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild icon={<Icon name={item.icon} />} active={item.href === currentPath}>
                    <a href={item.href} onClick={onNavigate}>
                      {item.label}
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
        <SidebarGroup aria-label="Storefront">
          <SidebarGroupLabel>Storefront</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild icon={<Icon name="list-bullets" />} active={currentPath === "/website"}>
                <a href="/website" onClick={onNavigate}>
                  Website
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild icon={<Icon name="storefront" />} count={<Icon name="arrow-square-out" />}>
                <a href={STORE_URL} target="_blank" rel="noreferrer" onClick={onNavigate}>
                  View store<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </nav>
    </>
  );
}

function UserMenu() {
  const { resolvedTheme, setTheme } = useTheme();
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton variant="ghost" className="rounded-full" aria-label="Account menu" icon={<Avatar alt="Su Myat" initials="SM" />} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>Su Myat · Store manager</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<Icon name={nextTheme === "light" ? "sun" : "moon"} />} onSelect={() => setTheme(nextTheme)}>
          {nextTheme === "light" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Icon name="sign-out" />}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface AppShellProps {
  /** Path of the current page; marks the matching sidebar link as active. */
  currentPath: string;
  /** Breadcrumb trail above the page; the last entry is the current page. */
  breadcrumb: { label: string; href?: string }[];
  /** Unread notifications; shown as a dot on the bell. */
  unreadNotifications?: number;
  children: ReactNode;
}

/**
 * Inventory app frame (Figma: Organisms/Sidebar + Organisms/Topbar).
 * Desktop (≥1024px): the sidebar is in the page and the menu button collapses it.
 * Smaller screens: the menu button opens the same navigation in a left Sheet.
 */
export function AppShell({ currentPath, breadcrumb, unreadNotifications = 0, children }: AppShellProps) {
  const [desktopNavOpen, setDesktopNavOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const toggleNav = () => {
    if (window.matchMedia?.(DESKTOP).matches) setDesktopNavOpen((open) => !open);
    else setMobileNavOpen(true);
  };

  return (
    <div className="flex h-dvh bg-background text-foreground">
      <Sidebar id="app-sidebar" className={cn("hidden", desktopNavOpen && "lg:flex")}>
        <NavContent currentPath={currentPath} />
      </Sidebar>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-62 max-w-62 gap-0 border-sidebar-border bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Pages of the Inventory app</SheetDescription>
          <Sidebar className="w-full border-r-0">
            <NavContent currentPath={currentPath} onNavigate={() => setMobileNavOpen(false)} />
          </Sidebar>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-4 lg:px-6">
          <IconButton
            variant="ghost"
            icon={<Icon name="list" />}
            aria-label="Toggle navigation"
            aria-controls="app-sidebar"
            aria-expanded={desktopNavOpen}
            onClick={toggleNav}
          />
          <Breadcrumb className="min-w-0 flex-1">
            <BreadcrumbList className="flex-nowrap">
              {breadcrumb.map((crumb, i) => {
                const last = i === breadcrumb.length - 1;
                return (
                  <Fragment key={crumb.label}>
                    <BreadcrumbItem className={cn(!last && "hidden sm:inline-flex")}>
                      {last ? <BreadcrumbPage>{crumb.label}</BreadcrumbPage> : <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>}
                    </BreadcrumbItem>
                    {!last ? <BreadcrumbSeparator className="hidden sm:flex" /> : null}
                  </Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
          <FeedbackButton app="inventory" compact />
          <div className="relative">
            <IconButton
              variant="ghost"
              icon={<Icon name="bell" />}
              aria-label={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : "Notifications"}
            />
            {unreadNotifications ? (
              <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 size-2 rounded-full bg-destructive" />
            ) : null}
          </div>
          <UserMenu />
        </header>

        <main id="main" className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
