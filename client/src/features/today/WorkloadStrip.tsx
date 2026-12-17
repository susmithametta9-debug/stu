/**
 * WORKLOAD
 * One slim bar per day for the next 14 days: taller means more is due.
 * Spot the crunch weeks early. Today is marked with a dot.
 */
import { daysUntil } from "@/lib/dates";
import type { DueItem } from "@shared/models";
import { addDays, format } from "date-fns";

export default function WorkloadStrip({ items }: { items: DueItem[] }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));
  const counts = days.map(day => items.filter(item => daysUntil(item.dueDate!, day) === 0).length);
  const max = Math.max(1, ...counts);
  const busiest = counts.indexOf(Math.max(...counts));

  return (
    <section className="rounded-[22px] bg-card p-6 ring-1 ring-border/70">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-lg font-medium tracking-wide">Next two weeks</h2>
        {counts[busiest] > 0 && (
          <span className="text-[11px] text-muted-foreground">Busiest: {format(days[busiest], "EEE d")}</span>
        )}
      </div>
      <div className="mt-5 flex h-24 items-end gap-1.5">
        {counts.map((count, i) => (
          <div
            key={i}
            className="flex h-full flex-1 flex-col items-center justify-end"
            title={`${format(days[i], "EEE MMM d")}: ${count} due`}
          >
            <div
              className="w-full max-w-[10px] rounded-full bg-primary transition-all duration-500"
              style={{
                height: `${count === 0 ? 6 : 14 + (count / max) * 86}%`,
                opacity: count === 0 ? 0.14 : 0.45 + 0.55 * (count / max),
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-[10px] text-muted-foreground">
        {days.map((day, i) => (
          <span key={i} className="relative flex-1 text-center">
            {format(day, "EEEEE")}
            {i === 0 && <span className="absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-shu" />}
          </span>
        ))}
      </div>
    </section>
  );
}
