import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { ThemeProvider } from "@betterone/ui";
import { CheckoutPage, validateCheckout, type CheckoutPageProps } from "./CheckoutPage";
import { CartProvider, DEMO_CART } from "./cart";
import { storeHomeData } from "./data/store";

function renderCheckout(props: Partial<CheckoutPageProps> = {}, initial = DEMO_CART) {
  return render(
    <ThemeProvider storageKey={null}>
      <CartProvider initial={initial} persist={false}>
        <CheckoutPage data={storeHomeData} placeOrder={async () => ({ number: "SM-12345" })} {...props} />
      </CartProvider>
    </ThemeProvider>,
  );
}

const summary = () => screen.getByRole("heading", { name: "Order summary" }).parentElement!;

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("textbox", { name: /Full name/ }), "Su Myat");
  await user.type(screen.getByRole("textbox", { name: /Phone/ }), "09 791 234 567");
  await user.type(screen.getByRole("textbox", { name: /Delivery address/ }), "12 Bogyoke Rd, Kyauktada");
}

describe("Checkout", () => {
  it("shows the cart with totals; over 30,000 Ks ships free", () => {
    renderCheckout();
    expect(screen.getByRole("heading", { level: 1, name: "Checkout" })).toBeInTheDocument();
    const s = summary();
    expect(within(s).getAllByRole("listitem")).toHaveLength(3);
    // 2 × 4,000 + 2 × 1,500 + 2 × 18,500 = 48,000
    expect(within(s).getByText("Subtotal").nextElementSibling).toHaveTextContent("48,000 Ks");
    expect(within(s).getByText("Delivery").nextElementSibling).toHaveTextContent("Free");
    expect(within(s).getByText("Total").nextElementSibling).toHaveTextContent("48,000 Ks");
  });

  it("charges delivery under 30,000 Ks and says how much more is needed", () => {
    renderCheckout({}, [{ slug: "butter-bun", qty: 2 }]);
    const s = summary();
    expect(within(s).getByText("Delivery").nextElementSibling).toHaveTextContent("2,000 Ks");
    expect(within(s).getByText("Total").nextElementSibling).toHaveTextContent("5,000 Ks");
    expect(within(s).getByText("Add 27,000 Ks more for free delivery.")).toBeInTheDocument();
  });

  it("quantity is limited by Inventory stock; items can be removed", async () => {
    const user = userEvent.setup();
    renderCheckout();
    const more = screen.getByRole("button", { name: "Increase quantity of Paw San Rice 5kg" });
    await user.click(more); // stock is 3
    expect(within(screen.getByRole("group", { name: "Quantity of Paw San Rice 5kg" })).getByText("3")).toBeInTheDocument();
    expect(more).toBeDisabled();
    expect(screen.getByText("Only 3 in stock")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Butter Bun" }));
    expect(within(summary()).getAllByRole("listitem")).toHaveLength(2);
  });

  it("validates on submit and focuses the first problem", async () => {
    const user = userEvent.setup();
    const placeOrder = vi.fn();
    renderCheckout({ placeOrder });
    await user.type(screen.getByRole("textbox", { name: /Phone/ }), "12345");
    await user.click(screen.getByRole("button", { name: "Place order" }));
    expect(placeOrder).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: /Full name/ })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: /Full name/ })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/Enter a Myanmar mobile number/)).toBeInTheDocument();
    expect(screen.getAllByText("This field is required")).toHaveLength(2);
  });

  it("places the order with the chosen payment and clears the cart", async () => {
    const user = userEvent.setup();
    const placeOrder = vi.fn().mockResolvedValue({ number: "SM-12345" });
    renderCheckout({ placeOrder });
    await fillValid(user);
    await user.click(screen.getByRole("radio", { name: "KBZPay" }));
    await user.click(screen.getByRole("button", { name: "Place order" }));
    expect(placeOrder).toHaveBeenCalledWith({ name: "Su Myat", phone: "09 791 234 567", address: "12 Bogyoke Rd, Kyauktada", payment: "kbzpay" });
    expect(await screen.findByText("Order SM-12345 placed")).toBeInTheDocument();
    expect(screen.getByText(/Total 48,000 Ks, paid by KBZPay/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cart, empty" })).toBeInTheDocument();
  });

  it("keeps the cart and explains when placing fails", async () => {
    const user = userEvent.setup();
    renderCheckout({ placeOrder: vi.fn().mockRejectedValue(new Error("offline")) });
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Place order" }));
    expect(await screen.findByText("Your order wasn't placed")).toBeInTheDocument();
    expect(within(summary()).getAllByRole("listitem")).toHaveLength(3);
  });

  it("empty cart: no order button, link back to shop", () => {
    renderCheckout({}, []);
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Place order" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Continue shopping" })).toHaveAttribute("href", "/store");
  });

  it("phone rule accepts Myanmar mobiles only", () => {
    const base = { name: "A", address: "B" };
    expect(validateCheckout({ ...base, phone: "09791234567" }).phone).toBeUndefined();
    expect(validateCheckout({ ...base, phone: "+95 9 791 234 567" }).phone).toBeUndefined();
    expect(validateCheckout({ ...base, phone: "0123" }).phone).toMatch(/Myanmar/);
  });

  it("has no accessibility violations", async () => {
    const { container } = renderCheckout();
    expect(await axe(container)).toHaveNoViolations();
  });
});

