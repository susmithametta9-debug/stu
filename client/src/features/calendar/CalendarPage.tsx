/**
 * CALENDAR
 * ========
 * A month view of every due date, quiz, exam and dated to-do, colored by
 * course. Add exams here (they feed the Today page countdown), and export
 * everything to Google / Apple / Outlook calendar as an .ics file.
 */
import { useDialogs } from "@/components/common/Dialogs";
import CourseSelect from "@/components/common/CourseSelect";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { courseColor } from "@/lib/courseColors";
import { fromDateTimeInput } from "@/lib/dates";
import { keys, refresh, useAssignments, useCourseMap, useEvents, useQuizzes, useTodos } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { DueItem } from "@shared/models";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { CalendarPlus, ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { collectDueItems } from "../today/collectDueItems";

export default function CalendarPage() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [adding, setAdding] = useState(false);
  const { data: assignments = [] } = useAssignments();
  const { data: quizzes = [] } = useQuizzes();
  const { data: todos = [] } = useTodos();
  const { data: events = [] } = useEvents();
  const courseById = useCourseMap();

  const items = collectDueItems({ assignments, quizzes, todos, events });
  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Every deadline and exam in one place."
        actions={
          <>
            <Button variant="outline" asChild>
              <a href={api.url("/calendar/export.ics")} download>
                <Download className="h-4 w-4" /> Export (.ics)
              </a>
            </Button>
            <Button onClick={() => setAdding(true)}>
              <CalendarPlus className="h-4 w-4" /> Add exam
            </Button>
          </>
        }
      />

      <div className="surface overflow-hidden">
        <div className="flex items-center gap-1 border-b border-border/50 px-5 py-4">
          <h2 className="mr-3 font-serif text-[1.45rem] font-medium tracking-wide">
            {format(month, "MMMM")} <span className="text-muted-foreground">{format(month, "yyyy")}</span>
          </h2>
          <div className="flex-1" />
          <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="rounded-full px-4" onClick={() => setMonth(startOfMonth(new Date()))}>
            Today
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-7 border-b border-border/40">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
            <div key={d} className="eyebrow py-2.5 text-center text-[9.5px]">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const dayItems = items.filter(item => isSameDay(new Date(item.dueDate!), day));
            const inMonth = isSameMonth(day, month);
            const weekend = day.getDay() === 0 || day.getDay() === 6;
            const lastRow = i >= days.length - 7;
            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[112px] p-2 transition-colors duration-200 hover:bg-foreground/[0.02]",
                  i % 7 !== 6 && "border-r border-border/40",
                  !lastRow && "border-b border-border/40",
                  weekend && "bg-foreground/[0.012]",
                  !inMonth && "opacity-40"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full text-[12.5px] tabular-nums",
                    isToday(day) ? "bg-primary font-semibold text-primary-foreground" : "text-foreground/75"
                  )}
                >
                  {format(day, "d")}
                </span>
                <div className="mt-1 space-y-1">
                  {dayItems.map(item => (
                    <CalendarChip key={`${item.kind}-${item.id}`} item={item} color={courseColor(courseById.get(item.courseId ?? -1))} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AddExamDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function CalendarChip({ item, color }: { item: DueItem; color: string }) {
  const dialogs = useDialogs();
  const removeExam = async () => {
    if (!(await dialogs.confirm({ title: `Delete “${item.title}”?`, danger: true }))) return;
    await api.del(`/calendar/events/${item.id}`);
    await refresh(keys.events);
  };
  return (
    <div
      className={cn(
        "group flex items-center gap-1.5 truncate rounded-md px-1.5 py-[3px] text-[11px] leading-tight",
        item.kind === "exam" ? "font-medium text-white shadow-sm" : "text-foreground/85",
        item.done && "line-through opacity-60"
      )}
      style={{ backgroundColor: item.kind === "exam" ? color : `${color}26` }}
      title={`${item.title} · ${format(new Date(item.dueDate!), "h:mm a")}`}
    >
      {item.kind !== "exam" && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />}
      <span className="flex-1 truncate">{item.title}</span>
      {item.kind === "exam" && (
        <button onClick={removeExam} className="hidden group-hover:block" aria-label="Delete exam">
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function AddExamDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [courseId, setCourseId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const save = async () => {
    try {
      await api.post("/calendar/events", { courseId, title, startDate: fromDateTimeInput(start), eventType: "exam" });
      await refresh(keys.events);
      setTitle("");
      setStart("");
      onClose();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an exam</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <CourseSelect value={courseId} onChange={setCourseId} />
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Midterm 2" />
          </div>
          <div className="space-y-1.5">
            <Label>Date and time</Label>
            <Input type="datetime-local" value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <Button className="w-full" onClick={save} disabled={!courseId || !title.trim() || !start}>
            Add exam
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
