import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Spinner,
  Textarea,
  toast,
} from "@betterone/ui";
import { Icon } from "@betterone/ui/icons";

/**
 * Feedback from users of either app ("what's broken?"). Reports are POSTed as JSON to
 * `VITE_FEEDBACK_URL`; any 2xx response counts as received. Until that is set, development builds
 * use a mock that logs the report, and production builds hide the button (so nobody is told
 * "thanks" for a report that went nowhere).
 */

export type FeedbackKind = "bug" | "idea" | "other";
export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = {
  bug: "Something's broken",
  idea: "Idea or request",
  other: "Other",
};

export const FEEDBACK_MAX = 2000;

export interface FeedbackReport {
  kind: FeedbackKind;
  message: string;
  /** Only when the user gives it, for a reply. */
  email?: string;
  /** Which app sent it, e.g. "inventory" or "store". */
  app: string;
  /** Page and browser details; only when the user leaves "Include page details" on. */
  context?: { page: string; userAgent: string; viewport: string; theme: string | null; language: string };
  createdAt: string;
}

export type FeedbackSender = (report: FeedbackReport) => Promise<void>;

const env = import.meta.env as Record<string, string | boolean | undefined>;
export const FEEDBACK_URL = typeof env.VITE_FEEDBACK_URL === "string" && env.VITE_FEEDBACK_URL ? env.VITE_FEEDBACK_URL : null;

/** POST the report as JSON; rejects on network errors, timeouts and non-2xx answers. */
export function createFeedbackSender(url: string, { timeoutMs = 10_000, fetchImpl = fetch } = {}): FeedbackSender {
  return async (report) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Feedback endpoint answered ${res.status}`);
    } finally {
      clearTimeout(timer);
    }
  };
}

/** Development stand-in: logs the report so you can see exactly what would be sent. */
export const mockFeedbackSender: FeedbackSender = (report) =>
  new Promise((resolve) =>
    setTimeout(() => {
      console.info("[feedback] VITE_FEEDBACK_URL is not set; this report was not sent anywhere:", report);
      resolve();
    }, 400),
  );

/** The sender this build should use, or `null` when feedback can't reach anyone (production without a URL). */
export function defaultFeedbackSender(): FeedbackSender | null {
  if (FEEDBACK_URL) return createFeedbackSender(FEEDBACK_URL);
  return env.DEV ? mockFeedbackSender : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function collectContext(): FeedbackReport["context"] {
  return {
    page: window.location.href,
    userAgent: navigator.userAgent,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    theme: document.documentElement.dataset.theme ?? null,
    language: navigator.language,
  };
}

export interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  app: string;
  send: FeedbackSender;
}

/** The feedback form, in a Dialog. Keeps what was typed if sending fails. */
export function FeedbackDialog({ open, onOpenChange, app, send }: FeedbackDialogProps) {
  const id = useId();
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [errors, setErrors] = useState<{ message?: string; email?: string }>({});
  const [status, setStatus] = useState<"idle" | "sending" | "failed">("idle");

  const reset = () => {
    setKind("bug");
    setMessage("");
    setEmail("");
    setIncludeContext(true);
    setErrors({});
    setStatus("idle");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!message.trim()) found.message = "Tell us what happened";
    else if (message.length > FEEDBACK_MAX) found.message = `Keep it under ${FEEDBACK_MAX.toLocaleString("en")} characters`;
    if (email.trim() && !EMAIL.test(email.trim())) found.email = "Enter a valid email, or leave it empty";
    setErrors(found);
    if (found.message) return messageRef.current?.focus();
    if (found.email) return emailRef.current?.focus();

    setStatus("sending");
    try {
      await send({
        kind,
        message: message.trim(),
        email: email.trim() || undefined,
        app,
        context: includeContext ? collectContext() : undefined,
        createdAt: new Date().toISOString(),
      });
      toast.success("Thanks — your feedback was sent");
      reset();
      onOpenChange(false);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (status === "sending") return;
        if (!o && status === "failed") setStatus("idle");
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send feedback</DialogTitle>
          <DialogDescription>Tell us what's broken or what would make this better. We read every report.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          {status === "failed" ? (
            <Alert variant="destructive" title="Your feedback wasn't sent" description="Check your connection and try again. What you wrote is still here." />
          ) : null}

          <div className="flex flex-col gap-2">
            <Label id={`${id}-kind`}>What is it about?</Label>
            <RadioGroup value={kind} onValueChange={(v) => setKind(v as FeedbackKind)} aria-labelledby={`${id}-kind`} className="flex flex-wrap gap-x-4 gap-y-2">
              {(Object.keys(FEEDBACK_KIND_LABEL) as FeedbackKind[]).map((k) => (
                <RadioGroupItem key={k} value={k} label={FEEDBACK_KIND_LABEL[k]} />
              ))}
            </RadioGroup>
          </div>

          <Field
            label={kind === "bug" ? "What went wrong?" : "Your feedback"}
            hint={kind === "bug" ? `What you did, what you expected, and what happened instead. ${message.length}/${FEEDBACK_MAX.toLocaleString("en")}` : `${message.length}/${FEEDBACK_MAX.toLocaleString("en")}`}
            error={errors.message}
            required
          >
            <Textarea ref={messageRef} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>

          <Field label="Email (optional)" hint="Only if you'd like a reply." error={errors.email}>
            <Input ref={emailRef} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>

          <div className="flex items-start gap-2">
            <Checkbox id={`${id}-ctx`} checked={includeContext} onCheckedChange={(v) => setIncludeContext(v === true)} className="mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={`${id}-ctx`}>Include page details</Label>
              <p className="type-caption-regular text-muted-foreground">The page address, browser and screen size, to help us find the problem.</p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={status === "sending"} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={status === "sending"} leadingIcon={status === "sending" ? <Spinner size="sm" aria-hidden="true" /> : undefined}>
              {status === "sending" ? "Sending…" : status === "failed" ? "Try again" : "Send feedback"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface FeedbackButtonProps {
  /** Which app is sending, stored with the report. */
  app: string;
  /** Override where reports go (tests, or a custom transport). Defaults to `defaultFeedbackSender()`. */
  send?: FeedbackSender | null;
  variant?: "ghost" | "outline";
  /** Hide the text below 640px (icon only, still labelled). */
  compact?: boolean;
  children?: ReactNode;
}

/** "Feedback" button + dialog. Renders nothing when there's nowhere to send reports. */
export function FeedbackButton({ app, send = defaultFeedbackSender(), variant = "ghost", compact, children = "Feedback" }: FeedbackButtonProps) {
  const [open, setOpen] = useState(false);
  if (!send) return null;
  return (
    <>
      <Button variant={variant} leadingIcon={<Icon name="envelope-simple" />} onClick={() => setOpen(true)} aria-label={compact ? "Send feedback" : undefined}>
        {compact ? <span className="hidden sm:inline">{children}</span> : children}
      </Button>
      <FeedbackDialog open={open} onOpenChange={setOpen} app={app} send={send} />
    </>
  );
}
