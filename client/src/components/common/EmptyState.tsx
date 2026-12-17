/**
 * EMPTY STATE
 * ===========
 * What a page shows before it has anything in it. Every page uses this one
 * component, so "nothing here yet" always looks the same: a faint brush
 * circle around the page's icon, a serif line, a short hint, and
 * (optionally) the button that fixes it.
 *
 *   <EmptyState icon={Layers} title="No decks yet" action={<Button>...</Button>}>
 *     Make a deck per course or per exam.
 *   </EmptyState>
 */
import Enso from "@/components/art/Enso";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export default function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("surface flex flex-col items-center px-8 py-16 text-center", className)}>
      <div className="relative grid h-[88px] w-[88px] place-items-center">
        <Enso className="absolute inset-0 h-full w-full opacity-30" />
        {Icon && <Icon className="relative h-6 w-6 text-foreground/70" strokeWidth={1.4} />}
      </div>
      <p className="mt-6 font-serif text-[1.35rem] font-medium tracking-wide">{title}</p>
      {children && <div className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
