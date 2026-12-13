import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Card, Field, Input } from "@betterone/ui";
import type { StoreHomeData } from "./data/store";
import { useCart } from "./cart";
import { AnnouncementBar, StoreHeader } from "./components/StoreHeader";
import { StoreFooter } from "./components/StoreSections";
import { OrderSummary, OrderTimeline, PaymentOptions, PAYMENT_METHODS, type PaymentMethod } from "./components/CheckoutParts";
import { formatKs } from "../lib/format";
import { STORE_CHECKOUT_URL, STORE_URL } from "../../../shared/links";

export interface CheckoutDetails {
  name: string;
  phone: string;
  address: string;
  payment: PaymentMethod;
}

export interface PlacedOrder {
  /** Order number shown to the shopper, e.g. "SM-48213". */
  number: string;
}

type Errors = Partial<Record<"name" | "phone" | "address", string>>;

/** Myanmar mobile: 09… or +959…, 9–11 digits after the 9. Spaces and dashes are ignored. */
const MM_MOBILE = /^(?:\+?95|0)9\d{7,9}$/;

export function validateCheckout(d: Pick<CheckoutDetails, "name" | "phone" | "address">): Errors {
  const errors: Errors = {};
  if (!d.name.trim()) errors.name = "This field is required";
  const phone = d.phone.replace(/[\s-]/g, "");
  if (!phone) errors.phone = "This field is required";
  else if (!MM_MOBILE.test(phone)) errors.phone = "Enter a Myanmar mobile number, e.g. 09 7xx xxx xxx";
  if (!d.address.trim()) errors.address = "This field is required";
  return errors;
}

/** Mock order request. Replace with a POST to your orders API. */
export function submitOrder(details: CheckoutDetails, delayMs = 800): Promise<PlacedOrder> {
  void details;
  return new Promise((resolve) => setTimeout(() => resolve({ number: `SM-${Math.floor(10000 + Math.random() * 90000)}` }), delayMs));
}

export interface CheckoutPageProps {
  data: Pick<StoreHomeData, "storeName" | "companyName" | "announcement" | "nav" | "paymentMethods">;
  onSearch?: (query: string) => void;
  /** Sends the order. Defaults to the mock `submitOrder`. */
  placeOrder?: (details: CheckoutDetails) => Promise<PlacedOrder>;
}

/**
 * Store checkout (Figma: Store / Checkout, node 29:3423): contact & address, payment method and
 * order status on the left; the cart with quantity steppers and totals on the right.
 * Reached from the header cart button. Validates on submit and moves focus to the first problem.
 */
export function CheckoutPage({ data, onSearch, placeOrder = submitOrder }: CheckoutPageProps) {
  const cart = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ name: "", phone: "", address: "" });
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [placed, setPlaced] = useState<(PlacedOrder & { total: number; payment: PaymentMethod; phone: string }) | null>(null);

  useEffect(() => {
    document.title = `Checkout · ${data.storeName}`;
  }, [data.storeName]);

  const update = (key: keyof typeof values) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    // Clear a field's error once the shopper fixes it.
    if (errors[key]) setErrors((e) => ({ ...e, [key]: validateCheckout({ ...values, [key]: value })[key] }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateCheckout(values);
    setErrors(found);
    const first = (["name", "phone", "address"] as const).find((k) => found[k]);
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    setFailed(false);
    try {
      const order = await placeOrder({ ...values, payment });
      setPlaced({ ...order, total: cart.total, payment, phone: values.phone });
      cart.clear();
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const paymentLabel = (p: PaymentMethod) => PAYMENT_METHODS.find((m) => m.value === p)?.label ?? p;

  return (
    <div className="flex min-h-dvh flex-col bg-muted text-foreground">
      {data.announcement ? <AnnouncementBar>{data.announcement}</AnnouncementBar> : null}
      <StoreHeader storeName={data.storeName} nav={data.nav} cartCount={cart.count} cartHref={STORE_CHECKOUT_URL} onSearch={onSearch} />

      <main id="main" className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col items-start gap-6 p-4 md:p-6 lg:flex-row">
        <Card className="w-full min-w-0 flex-1 gap-5 p-6 shadow-none">
          <h1 className="type-heading-h2 text-foreground">{placed ? "Thank you!" : "Checkout"}</h1>

          {placed ? (
            <>
              <Alert
                variant="success"
                title={`Order ${placed.number} placed`}
                description={`Total ${formatKs(placed.total)}, paid by ${paymentLabel(placed.payment)}. We'll call ${placed.phone} to confirm delivery.`}
              />
              <h2 className="type-heading-h4 text-foreground">Order status</h2>
              <OrderTimeline current={0} />
              <Button variant="outline" asChild className="self-start">
                <a href={STORE_URL}>Continue shopping</a>
              </Button>
            </>
          ) : (
            <form id="checkout-form" ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-5">
              <Alert variant="info" title="Delivery within Yangon only" description="Orders over 30,000 Ks ship free." />
              {failed ? (
                <Alert variant="destructive" title="Your order wasn't placed" description="Check your connection and try again. You haven't been charged." />
              ) : null}

              <fieldset className="flex flex-col gap-4">
                <legend className="mb-4 type-heading-h4 text-foreground">Contact &amp; address</legend>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Field label="Full name" error={errors.name} required>
                    <Input name="name" autoComplete="name" value={values.name} onChange={(e) => update("name")(e.target.value)} />
                  </Field>
                  <Field label="Phone" hint="We'll call to confirm delivery." error={errors.phone} required>
                    <Input
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="09 7xx xxx xxx"
                      value={values.phone}
                      onChange={(e) => update("phone")(e.target.value)}
                    />
                  </Field>
                  <Field label="Delivery address" hint="House no., street and township in Yangon." error={errors.address} required>
                    <Input
                      name="address"
                      autoComplete="street-address"
                      value={values.address}
                      onChange={(e) => update("address")(e.target.value)}
                    />
                  </Field>
                </div>
              </fieldset>

              <div className="flex flex-col gap-4">
                <h2 id="payment-heading" className="type-heading-h4 text-foreground">
                  Payment method
                </h2>
                <PaymentOptions value={payment} onValueChange={setPayment} labelledBy="payment-heading" />
                {payment !== "cod" ? (
                  <p className="type-body-small text-muted-foreground">
                    You'll get a {paymentLabel(payment)} payment request on your phone after the order is confirmed.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-4">
                <h2 className="type-heading-h4 text-foreground">Order status</h2>
                <OrderTimeline current={0} />
              </div>
            </form>
          )}
        </Card>

        {placed ? null : <OrderSummary formId="checkout-form" submitting={submitting} />}
      </main>

      <StoreFooter storeName={data.storeName} companyName={data.companyName} paymentMethods={data.paymentMethods} />
    </div>
  );
}
