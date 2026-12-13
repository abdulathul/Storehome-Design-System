import { useId } from "react";
import { Button, Card, IconButton, RadioGroup, RadioGroupItem, Spinner, cn } from "@betterone/ui";
import { Icon, type IconName } from "@betterone/ui/icons";
import { useCart, FREE_DELIVERY_MIN, type CartLine } from "../cart";
import { formatKs } from "../../lib/format";
import { STORE_URL } from "../../../../shared/links";

/*
 * Checkout building blocks from the Figma Store app (Molecules/Radio Card, Molecules/Order Timeline,
 * Molecules/Store Cart Line, Molecules/Quantity Stepper, Molecules/Total Row). Built only from
 * @betterone/ui components and tokens; they move to `@betterone/product` later.
 */

export type PaymentMethod = "cod" | "kbzpay" | "wavepay";

export const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: IconName }[] = [
  { value: "cod", label: "Cash on delivery", icon: "money" },
  { value: "kbzpay", label: "KBZPay", icon: "credit-card" },
  { value: "wavepay", label: "Wave Pay", icon: "credit-card" },
];

/** Payment choice as selectable cards (Figma: Molecules/Radio Card) on the library RadioGroup. */
export function PaymentOptions({
  value,
  onValueChange,
  labelledBy,
}: {
  value: PaymentMethod;
  onValueChange: (v: PaymentMethod) => void;
  labelledBy: string;
}) {
  const id = useId();
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onValueChange(v as PaymentMethod)}
      aria-labelledby={labelledBy}
      className="flex flex-wrap gap-3"
    >
      {PAYMENT_METHODS.map((m) => (
        <label
          key={m.value}
          htmlFor={`${id}-${m.value}`}
          className={cn(
            "group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors sm:w-50",
            "hover:border-input has-[[data-state=checked]]:border-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:p-2.5",
            "has-focus-visible:outline-2 has-focus-visible:outline-ring",
          )}
        >
          <RadioGroupItem id={`${id}-${m.value}`} value={m.value} className="sr-only" />
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-foreground group-has-[[data-state=checked]]:bg-primary group-has-[[data-state=checked]]:text-primary-foreground">
            <Icon name={m.icon} />
          </span>
          <span className="type-label-medium text-foreground">{m.label}</span>
        </label>
      ))}
    </RadioGroup>
  );
}

export const ORDER_STEPS = ["Pending", "Confirmed", "Packed", "Delivered"] as const;

/** Order progress (Figma: Molecules/Order Timeline). Steps up to `current` are done/active. */
export function OrderTimeline({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label="Order status">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} aria-current={i === current ? "step" : undefined} className="flex min-w-0 flex-col gap-1.5">
          <span aria-hidden="true" className={cn("h-1.5 rounded-full", i <= current ? "bg-success" : "bg-muted")} />
          <span className={cn("truncate type-caption-regular", i <= current ? "text-foreground" : "text-muted-foreground")}>
            {step}
            {i < current ? <span className="sr-only"> (done)</span> : i === current ? <span className="sr-only"> (current)</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** − / qty / + (Figma: Molecules/Quantity Stepper). Max is the stock on hand. */
export function QuantityStepper({ name, qty, max, onChange }: { name: string; qty: number; max: number; onChange: (qty: number) => void }) {
  return (
    <div role="group" aria-label={`Quantity of ${name}`} className="flex w-fit items-center rounded-md border border-input">
      <IconButton
        variant="ghost"
        size="sm"
        icon={<Icon name="minus" size="xs" />}
        aria-label={`Decrease quantity of ${name}`}
        disabled={qty <= 1}
        onClick={() => onChange(qty - 1)}
      />
      <output aria-live="polite" className="w-8 text-center type-label-semibold text-foreground tabular-nums">
        {qty}
      </output>
      <IconButton
        variant="ghost"
        size="sm"
        icon={<Icon name="plus" size="xs" />}
        aria-label={`Increase quantity of ${name}`}
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
      />
    </div>
  );
}

function CartLineRow({ line }: { line: CartLine }) {
  const { setQty, remove } = useCart();
  const { item, qty } = line;
  return (
    <li className="flex items-center gap-3 border-b border-border py-3">
      <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-secondary text-secondary-foreground">
        {item.image ? <img src={item.image} alt="" className="size-full object-cover" /> : <Icon name="package" size="lg" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate type-label-medium text-foreground">{item.name}</span>
        <span className="type-caption-regular text-muted-foreground">{formatKs(item.price)}</span>
        <QuantityStepper name={item.name} qty={qty} max={item.qty} onChange={(n) => setQty(item.slug, n)} />
        {qty >= item.qty ? <span className="type-caption-regular text-muted-foreground">Only {item.qty} in stock</span> : null}
      </div>
      <IconButton variant="ghost" icon={<Icon name="trash" />} aria-label={`Remove ${item.name}`} onClick={() => remove(item.slug)} />
    </li>
  );
}

/** Cart lines, totals and the submit button (Figma: Order summary). */
export function OrderSummary({ formId, submitting, disabled }: { formId: string; submitting?: boolean; disabled?: boolean }) {
  const { lines, subtotal, delivery, total } = useCart();
  const toFree = FREE_DELIVERY_MIN - subtotal;
  return (
    <Card className="gap-3 p-6 shadow-none lg:sticky lg:top-6 lg:w-105 lg:shrink-0">
      <h2 id="summary-heading" className="type-heading-h4 text-foreground">
        Order summary
      </h2>
      {lines.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-3">
          <p className="type-body-small text-muted-foreground">Your cart is empty.</p>
          <Button variant="outline" asChild>
            <a href={STORE_URL}>Continue shopping</a>
          </Button>
        </div>
      ) : (
        <ul>
          {lines.map((line) => (
            <CartLineRow key={line.item.slug} line={line} />
          ))}
        </ul>
      )}
      <dl className="flex flex-col">
        <div className="flex items-center justify-between py-1 type-body-small">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-foreground tabular-nums">{formatKs(subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between py-1 type-body-small">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="text-foreground tabular-nums">{delivery === 0 && subtotal > 0 ? "Free" : formatKs(delivery)}</dd>
        </div>
        {subtotal > 0 && toFree > 0 ? (
          <p className="pb-1 type-caption-regular text-muted-foreground">Add {formatKs(toFree)} more for free delivery.</p>
        ) : null}
        <div className="flex items-center justify-between py-1 text-foreground">
          <dt className="type-label-semibold">Total</dt>
          <dd className="type-heading-h3 tabular-nums">{formatKs(total)}</dd>
        </div>
      </dl>
      <Button
        type="submit"
        form={formId}
        size="lg"
        className="w-full"
        disabled={disabled || submitting || lines.length === 0}
        leadingIcon={submitting ? <Spinner size="sm" aria-hidden="true" /> : undefined}
      >
        {submitting ? "Placing order…" : "Place order"}
      </Button>
    </Card>
  );
}
