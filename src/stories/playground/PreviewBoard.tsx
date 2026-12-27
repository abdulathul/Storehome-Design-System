import type { ReactNode } from "react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, Alert, Avatar, Badge, Breadcrumb, BreadcrumbItem,
  BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, Card, CardContent, CardDescription,
  CardFooter, CardHeader, CardTitle, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuTrigger, Field, IconButton, Input, Label, Pagination, PaginationContent, PaginationItem, PaginationLink,
  PaginationNext, PaginationPrevious, Progress, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue, Separator, Skeleton, Spinner, SwitchField, Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Textarea,
} from "../../index";
import { Icon } from "../../icons";

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      {children}
    </Card>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="type-caption-default text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const revenue = [62, 96, 76, 88, 66, 100];

function BarChart() {
  return (
    <div role="img" aria-label="Revenue for January to June, highest in June" className="flex h-40 items-end gap-2">
      {months.map((month, i) => (
        <div key={month} className="flex h-full flex-1 flex-col items-center gap-2">
          <div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-sm bg-primary" style={{ height: `${revenue[i]}%` }} /></div>
          <span className="type-caption-regular text-muted-foreground">{month}</span>
        </div>
      ))}
    </div>
  );
}

function AreaChart() {
  return (
    <svg viewBox="0 18 240 102" role="img" aria-label="Visitors rising from January to June, desktop above mobile" className="w-full">
      {[20, 60, 100].map((y) => <line key={y} x1="0" x2="240" y1={y} y2={y} className="stroke-border" />)}
      <path d="M0 80 C24 62 36 56 60 55 S96 52 120 47 S168 41 192 36 S228 31 240 29 V120 H0 Z" className="fill-primary/30" />
      <path d="M0 80 C24 62 36 56 60 55 S96 52 120 47 S168 41 192 36 S228 31 240 29" className="fill-none stroke-primary" strokeWidth="2" />
      <path d="M0 104 C30 96 54 92 78 86 S120 82 144 90 S192 78 240 80 V120 H0 Z" className="fill-primary/40" />
      <path d="M0 104 C30 96 54 92 78 86 S120 82 144 90 S192 78 240 80" className="fill-none stroke-primary" strokeWidth="2" strokeDasharray="4 3" />
    </svg>
  );
}

const channels = [
  { name: "Store", share: 52, stroke: "stroke-primary", dot: "bg-primary" },
  { name: "Website", share: 30, stroke: "stroke-chart-2", dot: "bg-chart-2" },
  { name: "Phone", share: 18, stroke: "stroke-chart-5", dot: "bg-chart-5" },
];

function DonutChart() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 42 42" role="img" aria-label="Orders by channel: Store 52%, Website 30%, Phone 18%" className="size-32 -rotate-90">
        {channels.map((c, i) => {
          const before = channels.slice(0, i).reduce((sum, x) => sum + x.share, 0);
          return (
            <circle key={c.name} cx="21" cy="21" r="16" pathLength={100} strokeWidth="8"
              strokeDasharray={`${c.share} ${100 - c.share}`} strokeDashoffset={-before} className={`fill-none ${c.stroke}`} />
          );
        })}
      </svg>
      <ul className="flex flex-col gap-2">
        {channels.map((c) => (
          <li key={c.name} className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${c.dot}`} />
            {c.name} <span className="text-muted-foreground">{c.share}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const team = [
  { name: "Su Myat", initials: "SM", role: "Owner" },
  { name: "Ko Zaw", initials: "KZ", role: "Manager" },
  { name: "Hnin Ei", initials: "HE", role: "Cashier" },
];
const orders = [
  { id: "#1042", status: "Paid", variant: "success", total: "37,500 Ks" },
  { id: "#1041", status: "Packing", variant: "info", total: "12,000 Ks" },
  { id: "#1040", status: "Refunded", variant: "destructive", total: "7,000 Ks" },
] as const;

/** Real library components on one board, so a theme can be judged as a whole. */
export function PreviewBoard() {
  return (
    // Fixed columns: cards must stay put while the theme changes around them.
    <div className="grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Create account" description="Enter your details to get started.">
          <CardContent className="gap-4">
            <Field label="Name"><Input placeholder="Su Myat" autoComplete="off" /></Field>
            <Field label="Email" hint="We send receipts here."><Input type="email" placeholder="su@store.com" autoComplete="off" /></Field>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pg-branch">Branch</Label>
              <Select defaultValue="yangon">
                <SelectTrigger id="pg-branch"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yangon">Yangon</SelectItem>
                  <SelectItem value="mandalay">Mandalay</SelectItem>
                  <SelectItem value="naypyidaw">Naypyidaw</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="pg-terms" defaultChecked /><Label htmlFor="pg-terms">Accept terms and conditions</Label>
            </div>
          </CardContent>
          <CardFooter className="justify-start"><Button>Create account</Button><Button variant="outline">Cancel</Button></CardFooter>
        </Panel>

        <Panel title="Monthly sales" description="Compared with last month.">
          <CardContent className="gap-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <p className="type-heading-h2">12.4M Ks</p><Badge variant="success" icon={<Icon name="trend-up" />}>+12.5%</Badge>
            </div>
            <Progress value={68} aria-label="Monthly target" />
            <p className="text-muted-foreground">68% of the monthly target.</p>
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge><Badge variant="secondary">Secondary</Badge><Badge variant="outline">Outline</Badge>
              <Badge variant="warning">Warning</Badge><Badge variant="destructive">Error</Badge><Badge variant="info">Info</Badge>
            </div>
          </CardContent>
        </Panel>

        <Panel title="Settings">
          <Tabs defaultValue="general">
            <TabsList><TabsTrigger value="general">General</TabsTrigger><TabsTrigger value="alerts">Alerts</TabsTrigger><TabsTrigger value="billing">Billing</TabsTrigger></TabsList>
            <TabsContent value="general" className="flex flex-col gap-3">
              <SwitchField title="Email notifications" description="New orders and refunds" defaultChecked />
              <SwitchField title="Marketing emails" description="Tips and product news" />
            </TabsContent>
            <TabsContent value="alerts"><SwitchField title="Low stock alerts" description="When fewer than 5 are left" defaultChecked /></TabsContent>
            <TabsContent value="billing" className="type-body-small text-muted-foreground">Your plan renews on 1 January.</TabsContent>
          </Tabs>
        </Panel>

        <Panel title="FAQ">
          <Accordion type="single" collapsible>
            <AccordionItem value="a"><AccordionTrigger>Is it accessible?</AccordionTrigger><AccordionContent>Yes. It follows the WAI-ARIA design patterns.</AccordionContent></AccordionItem>
            <AccordionItem value="b"><AccordionTrigger>Is it styled?</AccordionTrigger><AccordionContent>Yes, with the tokens you pick on this page.</AccordionContent></AccordionItem>
          </Accordion>
        </Panel>
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Buttons" description="Variants, sizes, icons and icon only.">
          <CardContent className="gap-4">
            <Group label="Variants">
              <Button>Default</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button><Button variant="destructive">Delete</Button><Button variant="link">Link</Button>
            </Group>
            <Group label="Sizes"><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button></Group>
            <Group label="With icon">
              <Button leadingIcon={<Icon name="envelope-simple" />}>Log in with email</Button>
              <Button variant="secondary" leadingIcon={<Icon name="plus" />}>New</Button>
              <Button disabled leadingIcon={<Spinner size="sm" />}>Please wait</Button>
              <Button variant="ghost" trailingIcon={<Icon name="caret-right" />}>Next</Button>
            </Group>
            <Group label="Icon only">
              <IconButton aria-label="Add" icon={<Icon name="plus" />} />
              <IconButton aria-label="Notifications" variant="secondary" icon={<Icon name="bell" />} />
              <IconButton aria-label="Filters" variant="outline" icon={<Icon name="sliders-horizontal" />} />
              <IconButton aria-label="Edit" variant="ghost" icon={<Icon name="pencil-simple" />} />
              <IconButton aria-label="Delete" variant="destructive" icon={<Icon name="trash" />} />
            </Group>
          </CardContent>
        </Panel>

        <Panel title="Revenue" description="Last six months."><BarChart /></Panel>

        <Panel title="Team" description="Open a menu to see overlays in this theme.">
          <ul className="flex flex-col gap-4">
            {team.map((person) => (
              <li key={person.name} className="flex items-center gap-3">
                <Avatar alt={person.name} initials={person.initials} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="type-label-medium">{person.name}</span>
                  <span className="type-caption-regular text-muted-foreground">{person.role}</span>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" aria-label={`Manage ${person.name}`}>Manage</Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem icon={<Icon name="pencil-simple" />}>Change role</DropdownMenuItem>
                    <DropdownMenuItem icon={<Icon name="envelope-simple" />}>Send message</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" icon={<Icon name="trash" />}>Remove</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
          <CardFooter>
            <Dialog>
              <DialogTrigger asChild><Button variant="outline" leadingIcon={<Icon name="user-plus" />}>Invite</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite a team member</DialogTitle>
                  <DialogDescription>They get an email with a link to join.</DialogDescription>
                </DialogHeader>
                <Field label="Email"><Input type="email" placeholder="name@store.com" /></Field>
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <DialogClose asChild><Button>Send invite</Button></DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardFooter>
        </Panel>

        <Panel title="Orders by channel" description="Share of total orders."><CardContent><DonutChart /></CardContent></Panel>
      </div>
      <div className="grid min-w-0 content-start gap-6 @2xl:col-span-2 @2xl:grid-cols-2 @5xl:col-span-1 @5xl:grid-cols-1">
        <Panel title="Feedback" description="Radio group and textarea.">
          <CardContent className="gap-4">
            <RadioGroup defaultValue="card" aria-label="Payment method">
              <RadioGroupItem value="card" label="Card" /><RadioGroupItem value="cash" label="Cash" />
            </RadioGroup>
            <Field label="Message"><Textarea placeholder="Type your message here." /></Field>
          </CardContent>
        </Panel>

        <Panel title="Recent orders">
          <Table>
            <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.id}</TableCell>
                  <TableCell><Badge variant={order.variant}>{order.status}</Badge></TableCell>
                  <TableCell className="text-right">{order.total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>

        <Panel title="Visitors" description="Desktop (solid) and mobile (dashed)."><AreaChart /></Panel>

        <Panel title="Navigation" description="Breadcrumb, pagination and loading.">
          <div className="flex flex-col gap-4">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="#inventory">Inventory</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Items</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Separator />
            <Pagination>
              <PaginationContent>
                <PaginationItem><PaginationPrevious href="#page-1" /></PaginationItem>
                <PaginationItem><PaginationLink href="#page-1">1</PaginationLink></PaginationItem>
                <PaginationItem><PaginationLink href="#page-2" isActive>2</PaginationLink></PaginationItem>
                <PaginationItem><PaginationNext href="#page-3" /></PaginationItem>
              </PaginationContent>
            </Pagination>
            <Separator />
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" /><div className="flex flex-1 flex-col gap-2"><Skeleton /><Skeleton shape="line-short" /></div>
            </div>
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Alert title="Heads up" description="Theme changes apply to the whole preview." />
          <Alert variant="success" title="Saved" description="Your changes were saved." />
          <Alert variant="destructive" title="Something went wrong" description="Please try again." />
        </div>
      </div>
    </div>
  );
}
