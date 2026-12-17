/**
 * TO-DOS
 * ======
 * Personal tasks with a priority, optional due date and course.
 * Filters: Open / Done / All. Overdue tasks are highlighted.
 */
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { daysUntil, formatDue, fromDateInputEndOfDay } from "@/lib/dates";
import { keys, refresh, useTodos } from "@/lib/queries";
import { cn } from "@/lib/utils";
import type { Todo } from "@shared/models";
import { CheckSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Filter = "open" | "done" | "all";
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as Record<string, number>;

export default function TodosPage() {
  const { data: todos = [] } = useTodos();
  const [filter, setFilter] = useState<Filter>("open");

  const visible = todos
    .filter(t => (filter === "all" ? true : filter === "done" ? t.isCompleted === 1 : t.isCompleted !== 1))
    .sort(
      (a, b) =>
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
        PRIORITY_ORDER[a.priority ?? "medium"] - PRIORITY_ORDER[b.priority ?? "medium"]
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="To-dos"
        description={`Small things, written down so they stop living in your head. ${todos.filter(t => t.isCompleted !== 1).length} open.`}
      />
      <NewTodoForm />
      <Tabs value={filter} onValueChange={v => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      {visible.length === 0 ? (
        <EmptyState icon={CheckSquare} title={filter === "done" ? "Nothing finished yet" : "Nothing on your list"}>
          {filter === "done" ? "Tick something off and it lands here." : "Type a task above and press Enter. Small steps count."}
        </EmptyState>
      ) : (
        <Card>
          <CardContent className="divide-y divide-border/50 px-3 py-0">
            {visible.map(todo => (
              <TodoRow key={todo.id} todo={todo} />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TodoRow({ todo }: { todo: Todo }) {
  const done = todo.isCompleted === 1;
  const overdue = !done && todo.dueDate && daysUntil(todo.dueDate) < 0;
  const update = async (patch: Partial<Todo> | Record<string, unknown>) => {
    await api.patch(`/todos/${todo.id}`, patch);
    await refresh(keys.todos);
  };
  return (
    <div className="group flex items-center gap-3.5 px-3 py-3.5">
      <Checkbox checked={done} onCheckedChange={v => update({ isCompleted: v === true })} />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[14.5px]", done && "text-muted-foreground line-through")}>{todo.title}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <CourseTag courseId={todo.courseId} />
          {todo.dueDate && (
            <span className={cn("text-xs", overdue ? "text-shu" : "text-muted-foreground")}>
              {formatDue(todo.dueDate)}
            </span>
          )}
        </div>
      </div>
      <PriorityMark priority={todo.priority} />
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        aria-label="Delete to-do"
        onClick={async () => {
          await api.del(`/todos/${todo.id}`);
          await refresh(keys.todos);
        }}
      >
        <Trash2 className="h-[15px] w-[15px]" />
      </Button>
    </div>
  );
}

/** Priority as a quiet word with a dot: vermilion for high, faint for low. */
function PriorityMark({ priority }: { priority: string | null }) {
  const level = priority ?? "medium";
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 text-[11px] capitalize",
        level === "high" ? "text-shu" : level === "low" ? "text-muted-foreground/60" : "text-muted-foreground"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", level === "high" ? "bg-shu" : level === "low" ? "bg-muted-foreground/30" : "bg-muted-foreground/60")} />
      {level}
    </span>
  );
}

function NewTodoForm() {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [courseId, setCourseId] = useState<number | null>(null);
  const add = async () => {
    try {
      await api.post("/todos", { title, dueDate: fromDateInputEndOfDay(dueDate), priority, courseId });
      setTitle("");
      setDueDate("");
      await refresh(keys.todos);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <form
      className="surface grid items-center gap-1.5 p-2 md:grid-cols-[1fr_150px_110px_190px_auto]"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="What needs doing?"
        className="h-10 border-0 bg-transparent text-[15px] shadow-none focus-visible:ring-0 dark:bg-transparent"
      />
      <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} aria-label="Due date" className="h-9 border-0 bg-muted/60 text-[13px] text-muted-foreground shadow-none dark:bg-muted/60" />
      <Select value={priority} onValueChange={setPriority}>
        <SelectTrigger className="h-9 w-full border-0 bg-muted/60 text-[13px] shadow-none dark:bg-muted/60" aria-label="Priority">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>
      <CourseSelect
        value={courseId}
        onChange={setCourseId}
        allowNone
        className="h-9 border-0 bg-muted/60 text-[13px] shadow-none dark:bg-muted/60"
      />
      <Button type="submit" className="h-9 rounded-xl px-5" disabled={!title.trim()}>Add</Button>
    </form>
  );
}
