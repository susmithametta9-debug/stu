/**
 * PAGE HEADER
 * ===========
 * The title row at the top of every page:
 *
 *   課題 ── kadai                  <- the page's kanji and its reading (from routes.tsx)
 *   Assignments                   <- title, in the Mincho serif
 *   Every deadline, in one place. <- optional description
 *                                     [buttons on the right]
 *
 * The kanji mark is found automatically from the current URL.
 */
import { ROUTES } from "@/app/routes";
import type { ReactNode } from "react";
import { useLocation } from "wouter";

export default function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const [location] = useLocation();
  const route = ROUTES.find(r => (r.path === "/" ? location === "/" : location.startsWith(r.path)));

  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div>
        {route && (
          <div className="mb-2 flex items-center gap-3">
            <span className="font-serif text-[15px] font-semibold tracking-[0.18em] text-shu">{route.kanji}</span>
            <span className="h-px w-7 bg-shu/35" />
            <span className="text-[10.5px] uppercase tracking-[0.28em] text-muted-foreground">{route.reading}</span>
          </div>
        )}
        <h1 className="font-serif text-[2.1rem] font-medium leading-tight tracking-wide">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
