/**
 * DIALOGS
 * =======
 * The app's own "Are you sure?" and "Name this..." boxes, styled to match
 * the rest of the app. Use them instead of the browser's confirm() and
 * prompt(): those look out of place, and the desktop app (Electron) does
 * not support prompt() at all.
 *
 * Usage, anywhere inside <DialogsProvider> (set up in app/App.tsx):
 *
 *   const dialogs = useDialogs();
 *
 *   if (!(await dialogs.confirm({ title: "Delete this note?", danger: true }))) return;
 *
 *   const answer = await dialogs.ask({ title: "New notebook", label: "Name" });
 *   if (answer) save(answer.text);
 *
 * Both return a Promise, so the calling code reads top to bottom.
 */
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  /** Text on the main button. Defaults to "Delete" when danger, else "OK". */
  confirmLabel?: string;
  /** Red main button, for things that can't be undone. */
  danger?: boolean;
}

export interface AskOptions {
  title: string;
  description?: ReactNode;
  label?: string;
  placeholder?: string;
  initialValue?: string;
  confirmLabel?: string;
  /** Offer a row of color swatches as well (e.g. for notebooks). */
  colors?: string[];
  initialColor?: string;
  /** Allow submitting an empty box (e.g. to remove a link). */
  allowEmpty?: boolean;
}

export interface AskResult {
  text: string;
  color?: string;
}

interface Dialogs {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  ask: (options: AskOptions) => Promise<AskResult | null>;
}

type Pending =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (ok: boolean) => void }
  | { kind: "ask"; options: AskOptions; resolve: (result: AskResult | null) => void };

// ---------------------------------------------------------------------------
// Provider and hook
// ---------------------------------------------------------------------------

const DialogsContext = createContext<Dialogs | null>(null);

export function useDialogs(): Dialogs {
  const dialogs = useContext(DialogsContext);
  if (!dialogs) throw new Error("useDialogs() must be used inside <DialogsProvider>");
  return dialogs;
}

export function DialogsProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);
  // Settles the current promise exactly once, however the box is closed.
  const settle = useRef<(() => void) | null>(null);

  const show = useCallback((next: Pending) => {
    settle.current?.(); // a new box replaces an unanswered one (as "cancel")
    settle.current = () => (next.kind === "confirm" ? next.resolve(false) : next.resolve(null));
    setPending(next);
    setOpen(true);
  }, []);

  const dialogs = useMemo<Dialogs>(
    () => ({
      confirm: options => new Promise(resolve => show({ kind: "confirm", options, resolve })),
      ask: options => new Promise(resolve => show({ kind: "ask", options, resolve })),
    }),
    [show]
  );

  const close = (answer?: () => void) => {
    if (answer) answer();
    else settle.current?.();
    settle.current = null;
    setOpen(false); // keep `pending` so the closing animation still has content
  };

  return (
    <DialogsContext.Provider value={dialogs}>
      {children}
      <Dialog open={open} onOpenChange={isOpen => !isOpen && close()}>
        <DialogContent className="sm:max-w-[440px]" showCloseButton={false}>
          {pending?.kind === "confirm" && (
            <ConfirmBody options={pending.options} onCancel={() => close()} onConfirm={() => close(() => pending.resolve(true))} />
          )}
          {pending?.kind === "ask" && (
            <AskBody
              key={pending.options.title}
              options={pending.options}
              onCancel={() => close()}
              onSubmit={result => close(() => pending.resolve(result))}
            />
          )}
        </DialogContent>
      </Dialog>
    </DialogsContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// The two kinds of box
// ---------------------------------------------------------------------------

function ConfirmBody({
  options,
  onCancel,
  onConfirm,
}: {
  options: ConfirmOptions;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { title, description, danger, confirmLabel = danger ? "Delete" : "OK" } = options;
  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      <DialogFooter className="pt-1">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant={danger ? "destructive" : "default"} onClick={onConfirm} autoFocus>
          {confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
}

function AskBody({
  options,
  onCancel,
  onSubmit,
}: {
  options: AskOptions;
  onCancel: () => void;
  onSubmit: (result: AskResult) => void;
}) {
  const { title, description, label, placeholder, colors, allowEmpty, confirmLabel = "Save" } = options;
  const [text, setText] = useState(options.initialValue ?? "");
  const [color, setColor] = useState(options.initialColor ?? colors?.[0]);
  const canSubmit = allowEmpty || text.trim().length > 0;

  return (
    <form
      className="grid gap-5"
      onSubmit={event => {
        event.preventDefault();
        if (canSubmit) onSubmit({ text: text.trim(), color });
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>

      <label className="grid gap-2">
        {label && <span className="text-[12px] font-medium tracking-wide text-muted-foreground">{label}</span>}
        <Input autoFocus value={text} onChange={e => setText(e.target.value)} placeholder={placeholder} className="h-11 text-[15px]" />
      </label>

      {colors && (
        <div className="grid gap-2">
          <span className="text-[12px] font-medium tracking-wide text-muted-foreground">Color</span>
          <div className="flex flex-wrap gap-2.5">
            {colors.map(swatch => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Color ${swatch}`}
                aria-pressed={color === swatch}
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full transition-transform duration-200 hover:scale-110",
                  color === swatch && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-popover"
                )}
                style={{ backgroundColor: swatch }}
              >
                {color === swatch && <Check className="h-3.5 w-3.5 text-white/95" strokeWidth={2.5} />}
              </button>
            ))}
          </div>
        </div>
      )}

      <DialogFooter className="pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          {confirmLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
