/**
 * CALENDAR
 * ========
 * A month view of every due date, quiz, exam and dated to-do, colored by
 * course. Add exams here (they feed the Today page countdown), and export
 * everything to Google / Apple / Outlook calendar as an .ics file.
 */
import CourseSelect from "@/components/common/CourseSelect";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="space-y-4">
      <PageHeader
        title="Calendar"
        description="Every deadline and exam in one place."
        actions={
          <>
            <Button variant="outline" asChild>
              <a href={api.url("/calendar/export.ics")} download>
                <Download className="h-4 w-4" /> Export to calendar app
              </a>
            </Button>
            <Button onClick={() => setAdding(true)}>
              <CalendarPlus className="h-4 w-4" /> Add exam
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => setMonth(m => addMonths(m, -1))} aria-label="Previous month">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="w-48 text-center text-xl font-semibold">{format(month, "MMMM yyyy")}</h2>
        <Button variant="ghost" size="icon" onClick={() => setMonth(m => addMonths(m, 1))} aria-label="Next month">
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setMonth(startOfMonth(new Date()))}>
          Today
        </Button>
      </div>

      <Card className="py-0">
        <CardContent className="p-0">
          <div className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map(day => {
              const dayItems = items.filter(item => isSameDay(new Date(item.dueDate!), day));
              return (
                <div
                  key={day.toISOString()}
                  className={cn("min-h-28 border-b border-r p-1.5", !isSameMonth(day, month) && "bg-muted/40 text-muted-foreground")}
                >
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isToday(day) && "bg-primary font-semibold text-primary-foreground"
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
        </CardContent>
      </Card>

      <AddExamDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function CalendarChip({ item, color }: { item: DueItem; color: string }) {
  const removeExam = async () => {
    if (!confirm(`Delete "${item.title}"?`)) return;
    await api.del(`/calendar/events/${item.id}`);
    await refresh(keys.events);
  };
  return (
    <div
      className={cn(
        "group flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px] leading-tight",
        item.kind === "exam" ? "font-semibold text-white" : "bg-muted",
        item.done && "line-through opacity-60"
      )}
      style={item.kind === "exam" ? { backgroundColor: color } : { borderLeft: `3px solid ${color}` }}
      title={`${item.title} · ${format(new Date(item.dueDate!), "h:mm a")}`}
    >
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
