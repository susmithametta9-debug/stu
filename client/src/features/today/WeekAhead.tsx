/**
 * THE WEEK AHEAD
 * ==============
 * Everything due in the next 7 days, laid out as a quiet timeline:
 *
 *   ● Overdue        (vermilion, only if something is late)
 *   ● Today
 *   ● Tomorrow
 *   ● Friday  Dec 19
 *
 * Assignments and to-dos can be ticked off right here.
 */
import Enso from "@/components/art/Enso";
import CourseTag from "@/components/common/CourseTag";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import { daysUntil } from "@/lib/dates";
import { keys, refresh } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { DueItem } from "@shared/models";
import { addDays, format } from "date-fns";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const KIND_LABEL: Record<DueItem["kind"], string> = {
  assignment: "Assignment",
  quiz: "Quiz",
  todo: "To-do",
  exam: "Exam",
};

export default function WeekAhead({ overdue, upcoming }: { overdue: DueItem[]; upcoming: DueItem[] }) {
  const groups = groupByDay(overdue, upcoming);

  return (
    <section className="rounded-[22px] bg-card p-6 ring-1 ring-border/70 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-xl font-medium tracking-wide">The week ahead</h2>
        <span className="text-xs text-muted-foreground">
          {upcoming.length + overdue.length === 0 ? "Nothing due" : `${upcoming.length + overdue.length} to do`}
        </span>
      </div>

      <QuickAdd />

      {groups.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Enso className="h-14 w-14 opacity-70" />
          <p className="mt-4 font-serif text-lg">A clear week.</p>
          <p className="mt-1 text-sm text-muted-foreground">Enjoy the quiet, or get ahead on something.</p>
        </div>
      ) : (
        <ol className="relative mt-4">
          {/* the timeline's thread */}
          <span className="absolute bottom-3 left-[5px] top-3 w-px bg-border" aria-hidden />
          {groups.map(group => (
            <li key={group.key} className="relative pb-5 pl-8 last:pb-0">
              <span
                className={cn(
                  "absolute left-0 top-[7px] h-[11px] w-[11px] rounded-full ring-4 ring-card",
                  group.overdue ? "bg-shu" : group.isToday ? "bg-primary" : "bg-border"
                )}
              />
              <p className="flex items-baseline gap-2">
                <span className={cn("font-serif text-[15px] font-semibold", group.overdue && "text-shu")}>{group.title}</span>
                {group.date && <span className="text-xs text-muted-foreground">{group.date}</span>}
              </p>
              <div className="mt-1.5 space-y-0.5">
                {group.items.map(item => (
                  <DueRow key={`${item.kind}-${item.id}`} item={item} overdue={group.overdue} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function DueRow({ item, overdue }: { item: DueItem; overdue: boolean }) {
  const canTick = item.kind === "assignment" || item.kind === "todo";

  const toggleDone = async (done: boolean) => {
    if (item.kind === "assignment") {
      await api.patch(`/assignments/${item.id}`, { isGraded: done });
      await refresh(keys.assignments);
    } else {
      await api.patch(`/todos/${item.id}`, { isCompleted: done });
      await refresh(keys.todos);
    }
  };

  return (
    <div className="group -mx-3 flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-muted/50">
      {canTick ? (
        <Checkbox className="rounded-full" checked={!!item.done} onCheckedChange={v => toggleDone(v === true)} />
      ) : (
        <span className="h-4 w-4" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm", item.done && "text-muted-foreground line-through")}>{item.title}</p>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
          <CourseTag courseId={item.courseId} />
          <span>{KIND_LABEL[item.kind]}</span>
        </div>
      </div>
      <span className={cn("whitespace-nowrap text-xs tabular-nums", overdue ? "text-shu" : "text-muted-foreground")}>
        {format(new Date(item.dueDate!), overdue ? "MMM d" : "h:mm a")}
      </span>
    </div>
  );
}

function QuickAdd() {
  const [title, setTitle] = useState("");
  const add = async () => {
    if (!title.trim()) return;
    await api.post("/todos", { title, dueDate: new Date(new Date().setHours(23, 59, 0, 0)).toISOString() });
    setTitle("");
    await refresh(keys.todos);
    toast.success("Added to today");
  };
  return (
    <form
      className="mt-5 flex items-center gap-3 border-b border-border/70 pb-2 focus-within:border-primary/60"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Plus className="h-4 w-4 text-muted-foreground" />
      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Add something for today..."
        className="flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground/70"
        aria-label="Quick add a to-do for today"
      />
      {title && <span className="text-[11px] text-muted-foreground">Enter</span>}
    </form>
  );
}

// ---------------------------------------------------------------------------

interface DayGroup {
  key: string;
  title: string;
  date?: string;
  overdue: boolean;
  isToday: boolean;
  items: DueItem[];
}

function groupByDay(overdue: DueItem[], upcoming: DueItem[]): DayGroup[] {
  const groups: DayGroup[] = [];
  if (overdue.length) groups.push({ key: "overdue", title: "Overdue", overdue: true, isToday: false, items: overdue });
  for (let offset = 0; offset <= 7; offset++) {
    const items = upcoming.filter(item => daysUntil(item.dueDate!) === offset);
    if (!items.length) continue;
    const day = addDays(new Date(), offset);
    groups.push({
      key: String(offset),
      title: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : format(day, "EEEE"),
      date: offset > 1 ? format(day, "MMM d") : undefined,
      overdue: false,
      isToday: offset === 0,
      items,
    });
  }
  return groups;
}
