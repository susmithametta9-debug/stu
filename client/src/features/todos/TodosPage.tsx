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
import { Badge } from "@/components/ui/badge";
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
      <PageHeader title="To-dos" description={`${todos.filter(t => t.isCompleted !== 1).length} open`} />
      <NewTodoForm />
      <Tabs value={filter} onValueChange={v => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      {visible.length === 0 ? (
        <EmptyState icon={CheckSquare} title={filter === "done" ? "Nothing finished yet" : "Nothing to do"} />
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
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
    <div className="flex items-center gap-3 px-4 py-3">
      <Checkbox checked={done} onCheckedChange={v => update({ isCompleted: v === true })} />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", done && "text-muted-foreground line-through")}>{todo.title}</p>
        <div className="flex items-center gap-2">
          <CourseTag courseId={todo.courseId} />
          {todo.dueDate && (
            <span className={cn("text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
              {formatDue(todo.dueDate)}
            </span>
          )}
        </div>
      </div>
      <Badge variant={todo.priority === "high" ? "destructive" : todo.priority === "low" ? "outline" : "secondary"}>
        {todo.priority}
      </Badge>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete to-do"
        onClick={async () => {
          await api.del(`/todos/${todo.id}`);
          await refresh(keys.todos);
        }}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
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
      className="grid gap-2 md:grid-cols-[1fr_160px_120px_200px_auto]"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs doing?" />
      <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
      <Select value={priority} onValueChange={setPriority}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>
      <CourseSelect value={courseId} onChange={setCourseId} allowNone />
      <Button type="submit">Add</Button>
    </form>
  );
}
