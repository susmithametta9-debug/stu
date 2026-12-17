/**
 * EXAM COUNTDOWN
 * The next few exams, with the days left in large numerals. Under three
 * days the number turns vermilion, as a gentle nudge.
 */
import CourseTag from "@/components/common/CourseTag";
import { daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DueItem } from "@shared/models";
import { format } from "date-fns";
import { Link } from "wouter";

export default function ExamCountdown({ exams }: { exams: DueItem[] }) {
  return (
    <section className="rounded-[22px] bg-card p-6 ring-1 ring-border/70">
      <h2 className="font-serif text-lg font-medium tracking-wide">Exams</h2>
      {exams.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          None scheduled. Add them on the{" "}
          <Link href="/calendar" className="underline decoration-border underline-offset-4 hover:decoration-foreground">
            Calendar
          </Link>
          .
        </p>
      ) : (
        <div className="mt-4 divide-y divide-border/60">
          {exams.map(exam => {
            const days = daysUntil(exam.dueDate!);
            return (
              <div key={exam.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{exam.title}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <CourseTag courseId={exam.courseId} />
                    <span>{format(new Date(exam.dueDate!), "EEE, MMM d")}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("font-serif text-[2rem] font-medium leading-none", days <= 3 && "text-shu")}>
                    {days === 0 ? "今日" : days}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {days === 0 ? "today" : days === 1 ? "day" : "days"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
