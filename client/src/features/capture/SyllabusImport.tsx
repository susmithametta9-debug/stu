/**
 * SYLLABUS IMPORT
 * Paste a syllabus (or just its schedule table) → every line with a date is
 * listed → tick what you want → it all goes to Assignments, the Calendar or
 * To-dos in one go. Deadlines and exams come pre-ticked; class topics don't.
 */
import CourseSelect from "@/components/common/CourseSelect";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useCourses } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { extractSyllabusDates, matchCourse, type ItemKind } from "@shared/textDates";
import { format } from "date-fns";
import { ArrowLeft, FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { KIND_LABEL, saveItems } from "./saveItem";

interface Row {
  id: number;
  checked: boolean;
  title: string;
  kind: ItemKind;
  date: Date;
  hasTime: boolean;
}

const KINDS: ItemKind[] = ["assignment", "exam", "quiz", "event"];

export default function SyllabusImport({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: courses = [] } = useCourses();
  const [text, setText] = useState("");
  const [courseId, setCourseId] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setText("");
    setRows(null);
    setCourseId(null);
  };
  const close = () => {
    reset();
    onOpenChange(false);
  };

  const findDates = () => {
    const found = extractSyllabusDates(text);
    if (!found.length) {
      toast.error("No dates found", { description: "Paste the part of the syllabus with the schedule or due dates." });
      return;
    }
    setRows(found.map((item, id) => ({ id, checked: item.suggested, title: item.title, kind: item.kind, date: item.date, hasTime: item.hasTime })));
    // The syllabus usually names its course near the top.
    if (courseId === null) setCourseId(matchCourse(text.slice(0, 400), courses)?.course.id ?? null);
  };

  const update = (id: number, patch: Partial<Row>) => setRows(rs => rs!.map(r => (r.id === id ? { ...r, ...patch } : r)));
  const chosen = rows?.filter(r => r.checked && r.title.trim()) ?? [];

  const addAll = async () => {
    setSaving(true);
    const failed = await saveItems(chosen.map(r => ({ kind: r.kind, title: r.title.trim(), courseId, date: r.date })));
    setSaving(false);
    if (failed) toast.error(`${failed} item${failed === 1 ? "" : "s"} couldn't be saved`);
    else toast.success(`Added ${chosen.length} item${chosen.length === 1 ? "" : "s"}`, { description: courseId ? undefined : "Saved as to-dos, since no course was picked." });
    if (!failed) close();
  };

  return (
    <Dialog open={open} onOpenChange={o => (o ? onOpenChange(true) : close())}>
      <DialogContent className="flex max-h-[88vh] flex-col sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>Import from a syllabus</DialogTitle>
          <DialogDescription>
            {rows
              ? `Found ${rows.length} dated line${rows.length === 1 ? "" : "s"}. Deadlines and exams are ticked; check the rest and fix anything that looks off.`
              : "Paste your syllabus, or just its schedule. Every line with a date becomes something you can add."}
          </DialogDescription>
        </DialogHeader>

        {!rows ? (
          <>
            <Textarea
              autoFocus
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={"Week 3 | Sep 15 | Chapter 2\nHW1 due 9/22 at 11:59 PM\nQuiz 1 – Tue, Sep 29\nMidterm 1: Oct 14\nFinal Exam: December 10, 8:00am"}
              className="min-h-[300px] font-mono text-[12.5px] leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <FileText className="h-3.5 w-3.5" /> From a PDF: open it, select all (Ctrl+A), copy, paste here.
              </p>
              <Button onClick={findDates} disabled={!text.trim()}>
                Find dates
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="text-[13px] text-muted-foreground">Course</span>
              <CourseSelect value={courseId} onChange={setCourseId} allowNone noneLabel="No course (to-dos)" className="w-[280px]" />
            </div>

            <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
              <div className="divide-y divide-border/50 rounded-xl border border-border/60">
                {rows.map(row => (
                  <div key={row.id} className={cn("flex items-center gap-3 px-3 py-2 transition-opacity", !row.checked && "opacity-55")}>
                    <Checkbox checked={row.checked} onCheckedChange={v => update(row.id, { checked: v === true })} aria-label={`Include ${row.title}`} />
                    <span className="w-[118px] shrink-0 text-[12.5px] tabular-nums text-muted-foreground">
                      {format(row.date, "EEE, MMM d")}
                      {row.hasTime && <span className="block text-[11px]">{format(row.date, "h:mm a")}</span>}
                    </span>
                    <input
                      value={row.title}
                      onChange={e => update(row.id, { title: e.target.value })}
                      aria-label="Title"
                      className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-[13.5px] outline-none hover:bg-foreground/[0.04] focus:bg-foreground/[0.06]"
                    />
                    <select
                      value={row.kind}
                      onChange={e => update(row.id, { kind: e.target.value as ItemKind })}
                      aria-label="Kind"
                      className={cn(
                        "h-7 rounded-full border-0 px-2.5 text-[12px] font-medium outline-none",
                        row.kind === "exam" || row.kind === "quiz" ? "bg-shu/15 text-shu" : row.kind === "assignment" ? "bg-primary/15 text-primary" : "bg-foreground/[0.06] text-muted-foreground"
                      )}
                    >
                      {KINDS.map(k => (
                        <option key={k} value={k} className="bg-popover text-foreground">
                          {KIND_LABEL[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button variant="ghost" onClick={() => setRows(null)}>
                <ArrowLeft /> Back to text
              </Button>
              <Button onClick={addAll} disabled={!chosen.length || saving}>
                {saving ? "Adding…" : `Add ${chosen.length} item${chosen.length === 1 ? "" : "s"}`}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
