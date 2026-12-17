/**
 * Dropdown to pick a course. `allowNone` adds an option for "none", labelled
 * `noneLabel` (e.g. "All courses" when the dropdown is a filter).
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCourses } from "@/lib/queries";
import { cn } from "@/lib/utils";

const NONE = "none";

export default function CourseSelect({
  value,
  onChange,
  allowNone = false,
  noneLabel = "No course",
  placeholder = "Choose a course",
  className,
}: {
  value: number | null;
  onChange: (courseId: number | null) => void;
  allowNone?: boolean;
  noneLabel?: string;
  placeholder?: string;
  className?: string;
}) {
  const { data: courses = [] } = useCourses();
  return (
    <Select
      value={value === null ? (allowNone ? NONE : "") : String(value)}
      // Radix can report "" while options mount; ignore it.
      onValueChange={v => v && onChange(v === NONE ? null : Number(v))}
    >
      <SelectTrigger className={cn("w-full", className)} aria-label="Course">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowNone && <SelectItem value={NONE}>{noneLabel}</SelectItem>}
        {courses.map(course => (
          <SelectItem key={course.id} value={String(course.id)}>
            {course.courseCode ? `${course.courseCode} · ${course.title}` : course.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
