/**
 * STAT STRIP
 * ==========
 * Headline numbers in one calm strip, divided by hairlines. Used by Today
 * and Focus so numbers always look the same.
 *
 *   <StatStrip stats={[{ label: "Overdue", value: 2, hint: "past due", alert: true, href: "/assignments" }]} />
 *
 * Optional per stat: `href` makes it a link, `alert` draws the number in
 * vermilion, `progress` (0..1) adds a thin line toward a goal.
 */
import { cn } from "@/lib/utils";
import { Link } from "wouter";

export interface Stat {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  alert?: boolean;
  progress?: number;
}

const COLUMNS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
};

export default function StatStrip({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <section className={cn("surface grid overflow-hidden", COLUMNS[stats.length] ?? "grid-cols-3", className)}>
      {stats.map((stat, i) => {
        const body = (
          <>
            <p className="eyebrow text-[10px]">{stat.label}</p>
            <p className={cn("mt-2.5 font-serif text-[1.85rem] font-medium leading-none tabular-nums", stat.alert && "text-shu")}>
              {stat.value}
            </p>
            {stat.progress !== undefined && (
              <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-foreground/[0.07]">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.round(Math.min(1, Math.max(0, stat.progress)) * 100)}%` }}
                />
              </div>
            )}
            {stat.hint && <p className="mt-2 text-xs text-muted-foreground">{stat.hint}</p>}
          </>
        );
        const cell = cn("px-6 py-5", i > 0 && "border-l border-border/50");
        return stat.href ? (
          <Link key={stat.label} href={stat.href} className={cn(cell, "transition-colors duration-300 hover:bg-foreground/[0.025]")}>
            {body}
          </Link>
        ) : (
          <div key={stat.label} className={cell}>
            {body}
          </div>
        );
      })}
    </section>
  );
}
