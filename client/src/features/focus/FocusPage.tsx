/**
 * FOCUS TIMER
 * ===========
 * Left: the timer (./useFocusTimer.ts) with a course picker, and the door
 * into zen mode (./ZenMode.tsx): the same timer, full screen, in the garden.
 * Right: progress toward the daily goal, streak, last 7 days, time per
 * course, and recent sessions. Stats come from shared/focusStats.ts.
 */
import { cn } from "@/lib/utils";
import CourseSelect from "@/components/common/CourseSelect";
import CourseTag from "@/components/common/CourseTag";
import PageHeader from "@/components/common/PageHeader";
import StatStrip from "@/components/common/StatStrip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { courseColor } from "@/lib/courseColors";
import { formatMinutes } from "@/lib/dates";
import { keys, refresh, useCourseMap, useFocusSessions, useProfile } from "@/lib/queries";
import { computeFocusStats } from "@shared/focusStats";
import { format } from "date-fns";
import { MountainSnow, Pause, Play, RotateCcw, Square, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useFocusTimer } from "./useFocusTimer";
import ZenMode from "./ZenMode";

export default function FocusPage() {
  const { data: profile } = useProfile();
  const { data: sessions = [] } = useFocusSessions();
  const courseById = useCourseMap();
  const [courseId, setCourseId] = useState<number | null>(null);
  const [label, setLabel] = useState("");
  const [zen, setZen] = useState(false);

  const timer = useFocusTimer({
    focusMinutes: profile?.focusMinutes ?? 25,
    breakMinutes: profile?.breakMinutes ?? 5,
    onFocusComplete: async (minutes, startedAt) => {
      await api.post("/focus/sessions", { minutes, courseId, label, startedAt: startedAt.toISOString() });
      await refresh(keys.focusSessions);
      toast.success(`Logged ${minutes} minutes of focus`);
    },
  });

  const stats = computeFocusStats(sessions);
  const goal = profile?.dailyFocusGoal ?? 120;
  const maxDay = Math.max(goal, ...stats.lastSevenDays.map(d => d.minutes));
  const minutes = Math.floor(timer.remainingMs / 60_000);
  const seconds = Math.floor((timer.remainingMs % 60_000) / 1000);
  const clock = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const course = courseId ? courseById.get(courseId) : undefined;
  const zenSubtitle = [label, course?.title].filter(Boolean).join(" · ") || undefined;

  return (
    <div>
      {zen && <ZenMode timer={timer} clock={clock} subtitle={zenSubtitle} onExit={() => setZen(false)} />}
      <PageHeader title="Focus timer" description="Work in focused blocks with short breaks. Every block is logged." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardContent className="flex flex-col items-center gap-7 py-10">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              <span className="font-serif text-base tracking-[0.2em] text-shu">{timer.phase === "focus" ? "集中" : "休憩"}</span>
              {timer.phase === "focus" ? "Focus" : "Rest"}
            </p>
            <TimerRing progress={timer.progress} phase={timer.phase}>
              <span className="font-serif text-[4.2rem] font-medium tabular-nums tracking-wide">{clock}</span>
            </TimerRing>
            <div className="flex items-center gap-2">
              {timer.running ? (
                <Button size="lg" className="rounded-full px-7" onClick={timer.pause}>
                  <Pause className="h-4 w-4" /> Pause
                </Button>
              ) : (
                <Button size="lg" className="rounded-full px-7" onClick={timer.start}>
                  <Play className="h-4 w-4" /> Start
                </Button>
              )}
              {timer.phase === "focus" && timer.progress > 0 && (
                <Button size="lg" variant="secondary" className="rounded-full" onClick={timer.finishEarly}>
                  <Square className="h-4 w-4" /> Finish & log
                </Button>
              )}
              <Button size="icon" variant="ghost" className="rounded-full" onClick={timer.reset} aria-label="Reset">
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
            <button
              onClick={() => setZen(true)}
              className="group flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <MountainSnow className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5" strokeWidth={1.6} />
              Enter zen mode
            </button>
            <div className="grid w-full max-w-sm gap-2 border-t border-border/50 pt-6">
              <CourseSelect value={courseId} onChange={setCourseId} allowNone noneLabel="Any subject" />
              <Input value={label} onChange={e => setLabel(e.target.value)} placeholder="What are you working on? (optional)" />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <StatStrip
            stats={[
              {
                label: "Today",
                value: formatMinutes(stats.todayMinutes),
                hint: `of ${formatMinutes(goal)} goal`,
                progress: stats.todayMinutes / goal,
              },
              { label: "This week", value: formatMinutes(stats.weekMinutes) },
              {
                label: "Streak",
                value: `${stats.streakDays}d`,
                hint: stats.streakDays > 0 ? "keep it going" : "starts today",
              },
            ]}
          />

          <Card>
            <CardHeader className="flex items-baseline justify-between">
              <CardTitle>Last 7 days</CardTitle>
              <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="h-px w-4 border-t border-dashed border-shu/70" /> daily goal
              </span>
            </CardHeader>
            <CardContent>
              <div className="relative flex h-36 items-end gap-3">
                {/* the goal, as a faint dashed line across the chart */}
                <div
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-shu/40"
                  style={{ bottom: `calc(${(goal / maxDay) * 100}% * (144 - 22) / 144 + 22px)` }}
                />
                {stats.lastSevenDays.map((day, i) => {
                  const isToday = i === stats.lastSevenDays.length - 1;
                  return (
                    <div key={day.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={formatMinutes(day.minutes)}>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={cn("w-[10px] rounded-full transition-[height] duration-700", isToday ? "bg-primary" : "bg-primary/45")}
                          style={{ height: `${(day.minutes / maxDay) * 100}%`, minHeight: 6 }}
                        />
                      </div>
                      <span className={cn("text-[10.5px]", isToday ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {format(new Date(`${day.day}T12:00`), "EEE")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Where the time went</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {stats.minutesByCourse.size === 0 && (
                <p className="text-sm text-muted-foreground">Finish a focus block and it shows up here, by course.</p>
              )}
              {(() => {
                const rows = [...stats.minutesByCourse.entries()].sort((a, b) => b[1] - a[1]);
                const top = rows[0]?.[1] || 1;
                return rows.map(([id, total]) => {
                  const course = id === null ? undefined : courseById.get(id);
                  const color = courseColor(course);
                  return (
                    <div key={String(id)} className="text-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex-1 truncate">{course ? course.courseCode || course.title : "General"}</span>
                        <span className="tabular-nums text-muted-foreground">{formatMinutes(total)}</span>
                      </div>
                      <div className="mt-1.5 h-[3px] rounded-full bg-foreground/[0.06]">
                        <div className="h-full rounded-full" style={{ width: `${(total / top) * 100}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  );
                });
              })()}
              <p className="pt-1 text-[11px] text-muted-foreground/70">Last 60 days</p>
            </CardContent>
          </Card>

          {sessions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent sessions</CardTitle>
              </CardHeader>
              <CardContent className="-mx-2 space-y-0.5">
                {sessions.slice(0, 8).map(s => (
                  <div key={s.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-foreground/[0.03]">
                    <span className="w-28 text-[12.5px] text-muted-foreground">{format(new Date(s.startedAt), "MMM d, h:mm a")}</span>
                    <span className="flex-1 truncate">
                      {s.label || "Focus"} <CourseTag courseId={s.courseId} />
                    </span>
                    <span className="tabular-nums">{formatMinutes(s.minutes)}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Delete session"
                      onClick={async () => {
                        await api.del(`/focus/sessions/${s.id}`);
                        await refresh(keys.focusSessions);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/** Circular progress ring drawn with SVG. */
function TimerRing({ progress, phase, children }: { progress: number; phase: string; children: React.ReactNode }) {
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className={cn("relative flex h-72 w-72 items-center justify-center", phase !== "focus" && "breathe")}>
      <svg className="timer-ring absolute inset-0 -rotate-90" viewBox="0 0 280 280">
        <circle cx="140" cy="140" r={radius} fill="none" strokeWidth="3" className="stroke-muted" />
        <circle
          cx="140"
          cy="140"
          r={radius}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          className={phase === "focus" ? "stroke-primary" : "stroke-chart-2"}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, progress)))}
          style={{ transition: "stroke-dashoffset 0.25s linear" }}
        />
      </svg>
      {children}
    </div>
  );
}
