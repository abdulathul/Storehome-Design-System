import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { ThemeProvider, Toaster } from "@betterone/ui";
import { FeedbackButton, createFeedbackSender, defaultFeedbackSender, mockFeedbackSender, type FeedbackReport } from "./feedback";
import { AppShell } from "../inventory-dashboard/src/components/AppShell";
import { StoreFooter } from "../inventory-dashboard/src/store/components/StoreSections";
import { PosTopbar } from "../inventory-dashboard/src/components/pos/PosTopbar";

function renderButton(send: (r: FeedbackReport) => Promise<void>) {
  render(
    <ThemeProvider storageKey={null}>
      <FeedbackButton app="store" send={send} />
      <Toaster />
    </ThemeProvider>,
  );
}

async function openAndType(user: ReturnType<typeof userEvent.setup>, message = "Checkout button does nothing on my phone") {
  await user.click(screen.getByRole("button", { name: /Feedback/ }));
  const dialog = await screen.findByRole("dialog", { name: "Send feedback" });
  if (message) await user.type(within(dialog).getByRole("textbox", { name: /What went wrong/ }), message);
  return dialog;
}

describe("Feedback button", () => {
  it("sends a bug report with page details, thanks the user and resets", async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    renderButton(send);
    const dialog = await openAndType(user);
    await user.type(within(dialog).getByRole("textbox", { name: /Email/ }), "su@example.com");
    await user.click(within(dialog).getByRole("button", { name: "Send feedback" }));

    expect(send).toHaveBeenCalledOnce();
    const report = send.mock.calls[0]![0] as FeedbackReport;
    expect(report).toMatchObject({ kind: "bug", message: "Checkout button does nothing on my phone", email: "su@example.com", app: "store" });
    expect(report.context?.page).toBe(window.location.href);
    expect(report.context?.userAgent).toBeTruthy();
    expect(Date.parse(report.createdAt)).not.toBeNaN();

    expect(await screen.findByText("Thanks — your feedback was sent")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Feedback/ }));
    expect(within(await screen.findByRole("dialog")).getByRole("textbox", { name: /What went wrong/ })).toHaveValue("");
  });

  it("requires a message and a valid email (if given), and sends nothing until fixed", async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    renderButton(send);
    const dialog = await openAndType(user, "");
    await user.click(within(dialog).getByRole("button", { name: "Send feedback" }));
    expect(within(dialog).getByText("Tell us what happened")).toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: /What went wrong/ })).toHaveFocus();

    await user.type(within(dialog).getByRole("textbox", { name: /What went wrong/ }), "Broken");
    await user.type(within(dialog).getByRole("textbox", { name: /Email/ }), "not-an-email");
    await user.click(within(dialog).getByRole("button", { name: "Send feedback" }));
    expect(within(dialog).getByText("Enter a valid email, or leave it empty")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("can leave out page details and choose another kind", async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockResolvedValue(undefined);
    renderButton(send);
    const dialog = await openAndType(user, "");
    await user.click(within(dialog).getByRole("radio", { name: "Idea or request" }));
    await user.type(within(dialog).getByRole("textbox", { name: /Your feedback/ }), "Dark mode on receipts");
    await user.click(within(dialog).getByRole("checkbox", { name: "Include page details" }));
    await user.click(within(dialog).getByRole("button", { name: "Send feedback" }));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: "idea", context: undefined, email: undefined }));
  });

  it("keeps what was typed and offers a retry when sending fails", async () => {
    const user = userEvent.setup();
    const send = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
    renderButton(send);
    const dialog = await openAndType(user);
    await user.click(within(dialog).getByRole("button", { name: "Send feedback" }));
    expect(await within(dialog).findByText("Your feedback wasn't sent")).toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: /What went wrong/ })).toHaveValue("Checkout button does nothing on my phone");
    await user.click(within(dialog).getByRole("button", { name: "Try again" }));
    expect(send).toHaveBeenCalledTimes(2);
    // Toasts from earlier tests can still be on screen, so look for at least one.
    expect((await screen.findAllByText("Thanks — your feedback was sent")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders nothing when there's nowhere to send", () => {
    render(<FeedbackButton app="store" send={null} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("has no accessibility violations with the form open", async () => {
    const user = userEvent.setup();
    renderButton(vi.fn().mockResolvedValue(undefined));
    await openAndType(user, "");
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("createFeedbackSender (VITE_FEEDBACK_URL)", () => {
  const report: FeedbackReport = { kind: "bug", message: "x", app: "store", createdAt: "2026-12-02T00:00:00.000Z" };

  it("POSTs the report as JSON", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await createFeedbackSender("https://example.test/feedback", { fetchImpl })(report);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://example.test/feedback");
    expect(init).toMatchObject({ method: "POST", headers: { "Content-Type": "application/json" } });
    expect(JSON.parse(init.body)).toEqual(report);
  });

  it("rejects on non-2xx answers and on timeouts", async () => {
    const bad = vi.fn().mockResolvedValue(new Response("nope", { status: 500 }));
    await expect(createFeedbackSender("https://example.test/f", { fetchImpl: bad })(report)).rejects.toThrow("500");

    const hang = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted")))));
    await expect(createFeedbackSender("https://example.test/f", { fetchImpl: hang as unknown as typeof fetch, timeoutMs: 20 })(report)).rejects.toThrow("aborted");
  });

  it("without a URL, development uses the logging mock", () => {
    expect(defaultFeedbackSender()).toBe(mockFeedbackSender);
  });
});

describe("Where users find it", () => {
  it("Inventory top bar", () => {
    render(
      <ThemeProvider storageKey={null}>
        <AppShell currentPath="/" breadcrumb={[{ label: "Dashboard" }]}>
          <p>page</p>
        </AppShell>
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: "Send feedback" })).toBeInTheDocument();
  });

  it("Store footer (Home and Checkout)", () => {
    render(<StoreFooter storeName="Shwe Mart" companyName="Shwe Retail Co., Ltd." paymentMethods={[]} />);
    expect(within(screen.getByRole("contentinfo")).getByRole("button", { name: "Report a problem" })).toBeInTheDocument();
  });

  it("POS '⋯' menu opens the form", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider storageKey={null}>
        <PosTopbar counter="Counter 1" shiftSince="08:30" language="en" onLanguageChange={() => {}} onRecentOrders={() => {}} recentCount={0} />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("menuitem", { name: "Send feedback" }));
    expect(await screen.findByRole("dialog", { name: "Send feedback" })).toBeInTheDocument();
  });
});
