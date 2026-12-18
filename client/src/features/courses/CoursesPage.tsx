/**
 * COURSES
 * =======
 * Every class you're taking. Create one by hand or import from Canvas.
 * Each card shows what's inside the course; edit code, credits and color.
 */
import { useDialogs } from "@/components/common/Dialogs";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { COURSE_PALETTE, courseColor } from "@/lib/courseColors";
import { keys, refresh, useAssignments, useCourses, useFiles, useQuizzes } from "@/lib/queries";
import type { Course } from "@shared/models";
import { BookOpen, ChevronDown, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ImportCanvasCard from "./ImportCanvasCard";
import { openSyllabusImport } from "@/features/capture/openCapture";

export default function CoursesPage() {
  const { data: courses = [] } = useCourses();
  const [editing, setEditing] = useState<Course | "new" | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description="Your classes this semester."
        actions={
          <>
            <Button variant="outline" onClick={openSyllabusImport}>
              <FileText className="h-4 w-4" /> Import syllabus
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> New course
            </Button>
          </>
        }
      />
      <ImportCanvasCard />
      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses yet">
          Create a course by hand, or import a Canvas export above. Then use “Import syllabus” to add every deadline at once.
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map(course => (
            <CourseCard key={course.id} course={course} onEdit={() => setEditing(course)} />
          ))}
        </div>
      )}
      <CourseDialog course={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function CourseCard({ course, onEdit }: { course: Course; onEdit: () => void }) {
  const dialogs = useDialogs();
  const { data: assignments = [] } = useAssignments();
  const { data: quizzes = [] } = useQuizzes();
  const { data: files = [] } = useFiles();
  const count = <T extends { courseId: number | null }>(list: T[]) => list.filter(x => x.courseId === course.id).length;

  const remove = async () => {
    if (!(await dialogs.confirm({ title: `Delete ${course.title}?`, description: "Its assignments, quizzes, files and grades are deleted too.", danger: true }))) return;
    await api.del(`/courses/${course.id}`);
    await refresh(keys.courses, keys.assignments, keys.quizzes, keys.files, keys.grades, keys.gradeSummary);
  };

  return (
    <Card className="group relative overflow-hidden">
      {/* the course's color, as a soft wash in the corner */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full opacity-[0.16] blur-2xl"
        style={{ backgroundColor: courseColor(course) }}
      />
      <CardHeader className="relative flex flex-row items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: courseColor(course) }} />
            {course.courseCode || "Course"}
          </p>
          <CardTitle className="mt-2 text-[1.3rem] leading-snug">{course.title}</CardTitle>
        </div>
        <div className="flex opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={onEdit} aria-label="Edit course">
            <Pencil className="h-[15px] w-[15px]" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={remove} aria-label="Delete course">
            <Trash2 className="h-[15px] w-[15px]" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative grid grid-cols-4 gap-2 border-t border-border/50 pt-4">
          {[
            [count(assignments), "assignments"],
            [count(quizzes), "quizzes"],
            [count(files), "files"],
            [course.credits ?? 3, "credits"],
          ].map(([n, label]) => (
            <div key={label as string}>
              <p className="font-serif text-xl leading-none tabular-nums">{n}</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        {(course.description || course.outline) && (
          <Collapsible>
            <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium text-primary">
              Details <ChevronDown className="h-4 w-4" />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap text-sm text-muted-foreground">
              {course.description}
              {course.outline && `\n\n${course.outline}`}
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}

/** Create (course === "new") or edit a course. */
function CourseDialog({ course, onClose }: { course: Course | "new" | null; onClose: () => void }) {
  const isNew = course === "new";
  const existing = course && course !== "new" ? course : null;
  const [form, setForm] = useState({ title: "", courseCode: "", credits: "3", color: "" });

  // Fill the form each time the dialog opens.
  const [openedFor, setOpenedFor] = useState<unknown>(null);
  if (course !== openedFor) {
    setOpenedFor(course);
    setForm({
      title: existing?.title ?? "",
      courseCode: existing?.courseCode ?? "",
      credits: String(existing?.credits ?? 3),
      color: existing?.color ?? "",
    });
  }

  const save = async () => {
    try {
      const body = { ...form, credits: Number(form.credits), color: form.color || null };
      if (isNew) await api.post("/courses", body);
      else if (existing) await api.patch(`/courses/${existing.id}`, body);
      await refresh(keys.courses, keys.gradeSummary);
      onClose();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <Dialog open={course !== null} onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? "New course" : "Edit course"}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={e => {
            e.preventDefault();
            save();
          }}
        >
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Basic Concepts in Probability" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input value={form.courseCode} onChange={e => setForm({ ...form, courseCode: e.target.value })} placeholder="CIS 2033" />
            </div>
            <div className="space-y-1.5">
              <Label>Credits</Label>
              <Input type="number" step={0.5} value={form.credits} onChange={e => setForm({ ...form, credits: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {COURSE_PALETTE.map(color => (
                <button
                  type="button"
                  key={color}
                  onClick={() => setForm({ ...form, color })}
                  className="h-7 w-7 rounded-full ring-offset-2 ring-offset-background"
                  style={{ backgroundColor: color, boxShadow: form.color === color ? `0 0 0 2px ${color}` : undefined }}
                  aria-label={`Color ${color}`}
                />
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full">
            {isNew ? "Create course" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
