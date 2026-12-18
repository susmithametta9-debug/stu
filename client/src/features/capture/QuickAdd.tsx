/**
 * QUICK ADD
 * One line of plain English → the right kind of item in the right place.
 *   "calc hw 5 due fri 11:59pm"  → Assignment · Calculus · Fri 11:59 PM
 *   "stats midterm oct 14"       → Exam on the calendar
 *   "buy printer ink"            → To-do
 * Opens with Ctrl+Shift+Space (also from outside the app, in the desktop
 * version), or the + button in the top bar.
 */
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useCourses } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { parseQuickAdd } from "@shared/textDates";
import { format, isThisYear } from "date-fns";
import { BookOpen, CalendarDays, CornerDownLeft, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { destinationOf, KIND_LABEL, saveItem } from "./saveItem";

const EXAMPLES = ["calc hw 5 due fri 11:59pm", "stats midterm oct 14 9am", "psych essay draft tomorrow", "email advisor"];

export default function QuickAdd({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: courses = [] } = useCourses();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  // Re-read on every keystroke; "now" is fresh each time so "today" stays right.
  const parsed = useMemo(() => (text.trim() ? parseQuickAdd(text.trim(), courses, new Date()) : null), [text, courses]);
  const course = parsed?.courseId ? courses.find(c => c.id === parsed.courseId) : undefined;

  const close = () => {
    setText("");
    onOpenChange(false);
  };

  const save = async () => {
    if (!parsed || saving) return;
    setSaving(true);
    try {
      await saveItem(parsed);
      toast.success(`${KIND_LABEL[parsed.kind]} added to ${destinationOf(parsed)}`, { description: parsed.title });
      close();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save that");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={o => (o ? onOpenChange(true) : close())}>
      <DialogContent className="top-[22%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[600px]" showCloseButton={false}>
        <DialogTitle className="sr-only">Quick add</DialogTitle>
        <DialogDescription className="sr-only">Type a task, assignment or exam in plain English and press Enter.</DialogDescription>

        <div className="flex items-center gap-3 px-5 pt-5">
          <Sparkles className="h-[18px] w-[18px] shrink-0 text-primary icon-glow" strokeWidth={1.6} />
          <input
            autoFocus
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && (e.preventDefault(), save())}
            placeholder="calc hw 5 due fri 11:59pm"
            aria-label="Quick add"
            className="h-10 flex-1 bg-transparent font-serif text-[19px] tracking-wide outline-none placeholder:text-muted-foreground/45"
          />
        </div>

        {/* What it understood */}
        <div className="flex min-h-[52px] flex-wrap items-center gap-2 px-5 pb-4 pt-3">
          {parsed ? (
            <>
              <Chip tone={parsed.kind === "exam" || parsed.kind === "quiz" ? "shu" : parsed.kind === "todo" ? "muted" : "primary"}>
                {KIND_LABEL[parsed.kind]}
              </Chip>
              <Chip icon={<BookOpen />} tone={course ? "plain" : "muted"}>
                {course ? course.courseCode || course.title : "No course"}
              </Chip>
              <Chip icon={<CalendarDays />} tone={parsed.date ? "plain" : "muted"}>
                {parsed.date ? formatWhen(parsed.date, parsed.hasTime) : "No date"}
              </Chip>
              <span className="ml-auto truncate pl-2 text-[12.5px] text-muted-foreground">
                “{parsed.title}” → {destinationOf(parsed)}
              </span>
            </>
          ) : (
            <p className="text-[12.5px] text-muted-foreground">
              Try{" "}
              {EXAMPLES.map(ex => (
                <button
                  key={ex}
                  onClick={() => setText(ex)}
                  className="mx-0.5 rounded-md bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[11.5px] text-foreground/80 transition-colors hover:bg-foreground/[0.1]"
                >
                  {ex}
                </button>
              ))}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border/60 bg-muted/30 px-5 py-2.5 text-[11.5px] text-muted-foreground">
          <span>Course names, codes and nicknames work: “calc”, “MATH 2043”, “dsa”.</span>
          <span className="flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" /> {saving ? "Saving…" : "to add"}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatWhen(date: Date, hasTime: boolean) {
  const day = format(date, isThisYear(date) ? "EEE, MMM d" : "EEE, MMM d, yyyy");
  return hasTime || date.getHours() !== 23 ? `${day} · ${format(date, "h:mm a")}` : `${day} · end of day`;
}

function Chip({
  children,
  icon,
  tone,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  tone: "primary" | "shu" | "plain" | "muted";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium [&_svg]:h-3.5 [&_svg]:w-3.5",
        tone === "primary" && "bg-primary/15 text-primary",
        tone === "shu" && "bg-shu/15 text-shu",
        tone === "plain" && "bg-foreground/[0.07] text-foreground/85",
        tone === "muted" && "bg-foreground/[0.04] text-muted-foreground"
      )}
    >
      {icon}
      {children}
    </span>
  );
}
