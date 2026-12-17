/**
 * GRADES & GPA
 * ============
 * Left: every course with its current grade, and the credit-weighted GPA.
 * Right: the gradebook for the selected course (./CourseGradebook.tsx).
 *
 * All maths comes from shared/grades.ts.
 */
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { courseColor } from "@/lib/courseColors";
import { useCourses, useGradeSummary } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { GraduationCap } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import CourseGradebook from "./CourseGradebook";

export default function GradesPage() {
  const { data: courses = [] } = useCourses();
  const { data: summary } = useGradeSummary();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = courses.find(c => c.id === selectedId) ?? courses[0];

  if (courses.length === 0) {
    return (
      <>
        <PageHeader title="Grades & GPA" />
        <EmptyState icon={GraduationCap} title="Add a course first">
          Create or import a course on the <Link href="/courses" className="underline">Courses</Link> page, then track
          its grades here.
        </EmptyState>
      </>
    );
  }

  return (
    <div>
      <PageHeader
        title="Grades & GPA"
        description="Weighted categories, dropped scores, and exactly what you need on what's left."
      />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Card className="py-4">
            <CardContent className="px-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Semester GPA</p>
              <p className="mt-2 font-serif text-[2.6rem] font-medium leading-none">{summary?.gpa != null ? summary.gpa.toFixed(2) : "—"}</p>
              <p className="text-xs text-muted-foreground">4.0 scale, weighted by credits</p>
            </CardContent>
          </Card>
          {courses.map(course => {
            const row = summary?.courses.find(r => r.courseId === course.id);
            return (
              <button
                key={course.id}
                onClick={() => setSelectedId(course.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted",
                  selected?.id === course.id && "ring-2 ring-ring"
                )}
              >
                <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: courseColor(course) }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{course.courseCode || course.title}</p>
                  <p className="text-xs text-muted-foreground">{course.credits ?? 3} credits</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{row?.letter ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    {row?.percent != null ? `${row.percent.toFixed(1)}%` : "no grades"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        {selected && <CourseGradebook key={selected.id} course={selected} />}
      </div>
    </div>
  );
}
