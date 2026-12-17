/**
 * TODAY
 * =====
 * The home screen. Answers "what should I do right now?" at a glance.
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ TodayHero: painted landscape + greeting       │
 *   ├──────────────────────────────────────────────┤
 *   │ TodayStats: due · overdue · cards · focus · GPA│
 *   ├────────────────────────────┬─────────────────┤
 *   │ WeekAhead (timeline,       │ ExamCountdown   │
 *   │  tick things off,          │ WorkloadStrip   │
 *   │  quick add)                │ ReviewInvite    │
 *   └────────────────────────────┴─────────────────┘
 *
 * This file only gathers the data; each piece has its own file.
 */
import { daysUntil, formatMinutes } from "@/lib/dates";
import {
  useAssignments,
  useDecks,
  useEvents,
  useFocusSessions,
  useGradeSummary,
  useProfile,
  useQuizzes,
  useTodos,
} from "@/lib/queries";
import { computeFocusStats } from "@shared/focusStats";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { collectDueItems } from "./collectDueItems";
import ExamCountdown from "./ExamCountdown";
import TodayHero from "./TodayHero";
import TodayStats from "./TodayStats";
import WeekAhead from "./WeekAhead";
import WorkloadStrip from "./WorkloadStrip";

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
  const upcoming = all.filter(item => {
    const days = daysUntil(item.dueDate!);
    return days >= 0 && days <= 7;
  });
  const openUpcoming = upcoming.filter(item => !item.done);
  const dueToday = openUpcoming.filter(item => daysUntil(item.dueDate!) === 0);
  const exams = all.filter(item => item.kind === "exam" && daysUntil(item.dueDate!) >= 0).slice(0, 4);
  const cardsDue = decks.reduce((total, deck) => total + deck.dueCount, 0);
  const focus = computeFocusStats(sessions);
  const goal = profile?.dailyFocusGoal ?? 120;

  return (
    <div className="space-y-6">
      <TodayHero
        name={profile?.name ?? "Student"}
        summary={daySummary(dueToday.length, overdue.length, cardsDue)}
      />

      <TodayStats
        stats={[
          { label: "This week", value: openUpcoming.length, hint: "still to do", href: "/assignments" },
          {
            label: "Overdue",
            value: overdue.length,
            hint: overdue.length ? "catch up first" : "all clear",
            href: "/assignments",
            alert: overdue.length > 0,
          },
          { label: "Cards due", value: cardsDue, hint: cardsDue ? "ready to review" : "all reviewed", href: "/flashcards" },
          {
            label: "Focus today",
            value: formatMinutes(focus.todayMinutes),
            hint: `of ${formatMinutes(goal)} · ${focus.streakDays}-day streak`,
            href: "/focus",
          },
          {
            label: "GPA",
            value: grades?.gpa != null ? grades.gpa.toFixed(2) : "—",
            hint: grades?.gpa != null ? "this semester" : "add grades to see it",
            href: "/grades",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <WeekAhead overdue={overdue} upcoming={upcoming} />
        <div className="space-y-6">
          <ExamCountdown exams={exams} />
          <WorkloadStrip items={open} />
          {cardsDue > 0 && <ReviewInvite count={cardsDue} />}
        </div>
      </div>
    </div>
  );
}

/** A gentle invitation to review flashcards. */
function ReviewInvite({ count }: { count: number }) {
  return (
    <Link
      href="/flashcards"
      className="group flex items-center justify-between gap-4 rounded-[22px] bg-secondary px-6 py-5 text-secondary-foreground ring-1 ring-border/50 transition-all duration-300 hover:shadow-[0_12px_30px_-18px_hsl(var(--foreground)/0.4)]"
    >
      <div>
        <p className="font-serif text-lg font-medium">
          {count} {count === 1 ? "card is" : "cards are"} ready
        </p>
        <p className="text-xs opacity-75">A few minutes of review keeps them fresh.</p>
      </div>
      <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );
}

/** One plain sentence about the day, shown in the hero. */
function daySummary(dueToday: number, overdue: number, cardsDue: number) {
  const parts: string[] = [];
  if (overdue) parts.push(`${overdue} overdue`);
  parts.push(dueToday ? `${dueToday} due today` : "nothing due today");
  if (cardsDue) parts.push(`${cardsDue} ${cardsDue === 1 ? "card" : "cards"} to review`);
  const sentence = parts.join(" · ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}
