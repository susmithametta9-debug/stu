/**
 * TODAY STATS
 * The headline numbers in one calm strip. Each one opens its page.
 */
import { cn } from "@/lib/utils";
import { Link } from "wouter";

export interface TodayStat {
  label: string;
  value: string | number;
  hint?: string;
  href: string;
  /** Draw the number in vermilion (e.g. something is overdue). */
  alert?: boolean;
}

export default function TodayStats({ stats }: { stats: TodayStat[] }) {
  return (
    <section className="grid grid-cols-2 overflow-hidden rounded-[22px] bg-card ring-1 ring-border/70 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map((stat, i) => (
        <Link
          key={stat.label}
          href={stat.href}
          className={cn(
            "group px-6 py-5 transition-colors duration-300 hover:bg-muted/50",
            i > 0 && "lg:border-l lg:border-border/60"
          )}
        >
          <p className="text-[10.5px] uppercase tracking-[0.2em] text-muted-foreground">{stat.label}</p>
          <p className={cn("mt-2 font-serif text-[1.9rem] font-medium leading-none", stat.alert && "text-shu")}>
            {stat.value}
          </p>
          {stat.hint && <p className="mt-2 text-xs text-muted-foreground">{stat.hint}</p>}
        </Link>
      ))}
    </section>
  );
}
