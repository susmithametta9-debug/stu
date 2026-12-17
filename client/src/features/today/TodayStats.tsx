/**
 * TODAY STATS
 * The headline numbers in one calm strip. Each one opens its page.
 */
import StatStrip, { type Stat } from "@/components/common/StatStrip";

export type TodayStat = Stat & { href: string };

export default function TodayStats({ stats }: { stats: TodayStat[] }) {
  return <StatStrip stats={stats} />;
}
