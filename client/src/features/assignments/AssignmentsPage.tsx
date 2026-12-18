/**
 * ASSIGNMENTS & QUIZZES
 * =====================
 * Everything with a deadline from your courses, grouped by when it's due:
 * Overdue, This week, Next week, Later, No date. Filter by course; tick
 * assignments off when submitted.
 */
import { useDialogs } from "@/components/common/Dialogs";
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { daysUntil, formatDue, relativeDays } from "@/lib/dates";
import { keys, refresh, useAssignments, useQuizzes } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { ClipboardList, FileText, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import AddAssignmentDialog from "./AddAssignmentDialog";
import { openSyllabusImport } from "@/features/capture/openCapture";

interface Row {
  kind: "assignments" | "quizzes";
  id: number;
  courseId: number;
  title: string;
  dueDate: string | null;
  points: number | null;
  done: boolean;
}

const GROUPS = ["Overdue", "This week", "Next week", "Later", "No date"] as const;

function groupOf(row: Row): (typeof GROUPS)[number] {
  if (!row.dueDate) return "No date";
  const d = daysUntil(row.dueDate);
  if (d < 0) return "Overdue";
  if (d <= 7) return "This week";
  if (d <= 14) return "Next week";
  return "Later";
}

export default function AssignmentsPage() {
  const { data: assignments = [] } = useAssignments();
  const { data: quizzes = [] } = useQuizzes();
  const [courseId, setCourseId] = useState<number | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [adding, setAdding] = useState(false);

  const rows: Row[] = [
    ...assignments.map(a => ({
      kind: "assignments" as const,
      id: a.id,
      courseId: a.courseId,
      title: a.title,
      dueDate: a.dueDate,
      points: a.pointsPossible,
      done: a.isGraded === 1,
    })),
    ...quizzes.map(q => ({
      kind: "quizzes" as const,
      id: q.id,
      courseId: q.courseId,
      title: q.title,
      dueDate: q.dueDate,
      points: q.pointsPossible,
      done: false,
    })),
  ]
    .filter(r => courseId === null || r.courseId === courseId)
    .filter(r => showDone || !r.done)
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Homework, projects and quizzes from all your courses."
        actions={
          <>
            <Button variant="outline" onClick={openSyllabusImport}>
              <FileText className="h-4 w-4" /> Import syllabus
            </Button>
            <Button onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-72">
          <CourseSelect value={courseId} onChange={setCourseId} allowNone noneLabel="All courses" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={showDone} onCheckedChange={setShowDone} /> Show finished
        </label>
      </div>

      {rows.length === 0 && (
        <EmptyState icon={ClipboardList} title="Nothing here">
          Import a course from Canvas or add assignments by hand.
        </EmptyState>
      )}

      {GROUPS.map(group => {
        const inGroup = rows.filter(r => groupOf(r) === group);
        if (inGroup.length === 0) return null;
        return (
          <Card key={group}>
            <CardHeader>
              <CardTitle className={cn(group === "Overdue" && "text-destructive")}>
                {group} <span className="text-sm font-normal text-muted-foreground">({inGroup.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              {inGroup.map(row => (
                <AssignmentRow key={`${row.kind}-${row.id}`} row={row} />
              ))}
            </CardContent>
          </Card>
        );
      })}

      <AddAssignmentDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function AssignmentRow({ row }: { row: Row }) {
  const dialogs = useDialogs();
  const toggle = async (done: boolean) => {
    await api.patch(`/assignments/${row.id}`, { isGraded: done });
    await refresh(keys.assignments);
  };
  const remove = async () => {
    if (!(await dialogs.confirm({ title: `Delete “${row.title}”?`, danger: true }))) return;
    await api.del(`/${row.kind}/${row.id}`);
    await refresh(keys.assignments, keys.quizzes);
  };
  return (
    <div className="group -mx-3 flex items-center gap-3.5 rounded-xl px-3 py-3 transition-colors duration-200 hover:bg-foreground/[0.025]">
      {row.kind === "assignments" ? (
        <Checkbox checked={row.done} onCheckedChange={v => toggle(v === true)} />
      ) : (
        <span className="h-[18px] w-[18px]" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-[14.5px]", row.done && "text-muted-foreground line-through")}>{row.title}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <CourseTag courseId={row.courseId} />
          {row.kind === "quizzes" && (
            <Badge variant="outline" className="h-4 px-1 text-[10px]">
              Quiz
            </Badge>
          )}
          {row.points ? <span className="text-xs text-muted-foreground">{row.points} pts</span> : null}
        </div>
      </div>
      <div className="text-right">
        <p className="text-[12.5px] tabular-nums">{formatDue(row.dueDate)}</p>
        {row.dueDate && <p className="text-[11px] text-muted-foreground">{relativeDays(row.dueDate)}</p>}
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={remove}
        aria-label="Delete"
        className="h-8 w-8 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Trash2 className="h-[15px] w-[15px]" />
      </Button>
    </div>
  );
}
