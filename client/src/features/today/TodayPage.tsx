/**
 * TODAY
 * =====
 * The home screen. Answers "what should I do right now?" at a glance:
 *   - headline numbers (due this week, overdue, cards to review, focus, GPA)
 *   - the next 7 days of deadlines, tickable in place
 *   - exam countdowns
 *   - a 14-day workload strip to spot crunch weeks early
 *   - quick-add for a to-do
 */
import CourseTag from "@/components/common/CourseTag";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { daysUntil, formatDue, formatMinutes } from "@/lib/dates";
import {
  keys,
  refresh,
  useAssignments,
  useDecks,
  useEvents,
  useFocusSessions,
  useGradeSummary,
  useProfile,
  useQuizzes,
  useTodos,
} from "@/lib/queries";
import { cn } from "@/lib/utils";
import { computeFocusStats } from "@shared/focusStats";
import type { DueItem } from "@shared/models";
import { addDays, format } from "date-fns";
import { AlarmClock, CalendarClock, GraduationCap, Layers, Plus, Timer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";
import { collectDueItems } from "./collectDueItems";

export default function TodayPage() {
  const { data: profile } = useProfile();
  const { data: assignments = [] } = useAssignments();
  const { data: quizzes = [] } = useQuizzes();
  const { data: todos = [] } = useTodos();
  const { data: events = [] } = useEvents();
  const { data: decks = [] } = useDecks();
  const { data: sessions = [] } = useFocusSessions();
  const { data: grades } = useGradeSummary();

  const all = collectDueItems({ assignments, quizzes, todos, events });
  const open = all.filter(item => !item.done);
  const overdue = open.filter(item => daysUntil(item.dueDate!) < 0 && item.kind !== "exam");
  const nextWeek = open.filter(item => {
    const d = daysUntil(item.dueDate!);
    return d >= 0 && d <= 7;
  });
  const exams = all.filter(item => item.kind === "exam" && daysUntil(item.dueDate!) >= 0).slice(0, 4);
  const cardsDue = decks.reduce((total, deck) => total + deck.dueCount, 0);
  const focus = computeFocusStats(sessions);
  const goal = profile?.dailyFocusGoal ?? 120;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${profile?.name ?? "Student"}`}
        description={
          <>
            {format(new Date(), "EEEE, MMMM d")}
            <span className="mx-2 text-primary/50">·</span>
            <span className="font-serif italic">{quietThoughtForToday()}</span>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Due this week" value={nextWeek.length} icon={CalendarClock} />
        <StatCard label="Overdue" value={overdue.length} icon={AlarmClock} hint={overdue.length ? "Catch up first" : "All clear"} />
        <StatCard label="Cards to review" value={cardsDue} icon={Layers} />
        <StatCard
          label="Focus today"
          value={formatMinutes(focus.todayMinutes)}
          hint={`Goal ${formatMinutes(goal)} · ${focus.streakDays}-day streak`}
          icon={Timer}
        />
        <StatCard
          label="GPA"
          value={grades?.gpa != null ? grades.gpa.toFixed(2) : "—"}
          hint={grades?.gpa != null ? "From grades you entered" : "Add grades to see it"}
          icon={GraduationCap}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Next 7 days</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <QuickAddTodo />
            {[...overdue, ...nextWeek].length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">Nothing due this week. Nice.</p>
            )}
            {[...overdue, ...nextWeek].map(item => (
              <DueRow key={`${item.kind}-${item.id}`} item={item} />
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Exam countdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {exams.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No exams scheduled. Add them on the <Link href="/calendar" className="underline">Calendar</Link>.
                </p>
              )}
              {exams.map(exam => (
                <div key={exam.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{exam.title}</p>
                    <CourseTag courseId={exam.courseId} />
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-semibold">{daysUntil(exam.dueDate!)}</p>
                    <p className="text-[11px] text-muted-foreground">days</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workload, next 14 days</CardTitle>
            </CardHeader>
            <CardContent>
              <WorkloadStrip items={open} />
            </CardContent>
          </Card>

          {cardsDue > 0 && (
            <Button asChild className="w-full">
              <Link href="/flashcards">Review {cardsDue} flashcards</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

const KIND_LABEL: Record<DueItem["kind"], string> = {
  assignment: "Assignment",
  quiz: "Quiz",
  todo: "To-do",
  exam: "Exam",
};

function DueRow({ item }: { item: DueItem }) {
  const overdue = daysUntil(item.dueDate!) < 0;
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
    <div className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/60">
      {canTick ? (
        <Checkbox checked={!!item.done} onCheckedChange={v => toggleDone(v === true)} />
      ) : (
        <span className="h-4 w-4" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.title}</p>
        <div className="flex items-center gap-2">
          <CourseTag courseId={item.courseId} />
          <Badge variant="outline" className="h-4 px-1 text-[10px]">
            {KIND_LABEL[item.kind]}
          </Badge>
        </div>
      </div>
      <span className={cn("whitespace-nowrap text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
        {overdue ? "Overdue · " : ""}
        {formatDue(item.dueDate)}
      </span>
    </div>
  );
}

function QuickAddTodo() {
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
      className="mb-2 flex gap-2"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Quick add a to-do for today..." />
      <Button type="submit" size="icon" variant="secondary" aria-label="Add to-do">
        <Plus className="h-4 w-4" />
      </Button>
    </form>
  );
}

/** One bar per day; taller and darker means more is due. */
function WorkloadStrip({ items }: { items: DueItem[] }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));
  const counts = days.map(day => items.filter(item => daysUntil(item.dueDate!, day) === 0).length);
  const max = Math.max(1, ...counts);
  return (
    <div>
      <div className="flex h-24 items-end gap-1">
        {counts.map((count, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end" title={`${format(days[i], "EEE MMM d")}: ${count} due`}>
            <div
              className="w-full rounded-sm bg-primary"
              style={{ height: `${Math.max(4, (count / max) * 100)}%`, opacity: count === 0 ? 0.15 : 0.35 + 0.65 * (count / max) }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
        {days.map((day, i) => (
          <span key={i} className="flex-1 text-center">
            {format(day, "EEEEE")}
          </span>
        ))}
      </div>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * One calm line for the day. Same line all day, a new one tomorrow.
 * Written for this app; add your own.
 */
const QUIET_THOUGHTS = [
  "One page at a time.",
  "Slow is smooth, smooth is steady.",
  "Breathe in. Begin.",
  "The blossoms don't hurry, and still they bloom.",
  "Small steps, every day.",
  "Rest is part of the work.",
  "Begin where you are.",
  "Clear the desk, clear the mind.",
  "A little understanding beats a lot of memorizing.",
  "Be gentle with yourself today.",
  "Water, a stretch, then the next task.",
  "Focus on the one thing in front of you.",
];

function quietThoughtForToday() {
  const dayNumber = Math.floor(Date.now() / 86_400_000);
  return QUIET_THOUGHTS[dayNumber % QUIET_THOUGHTS.length];
}
