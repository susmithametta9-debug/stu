/** Dropdown to pick a course. `allowNone` adds a "No course" option. */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCourses } from "@/lib/queries";

const NONE = "none";

export default function CourseSelect({
  value,
  onChange,
  allowNone = false,
  placeholder = "Choose a course",
}: {
  value: number | null;
  onChange: (courseId: number | null) => void;
  allowNone?: boolean;
  placeholder?: string;
}) {
  const { data: courses = [] } = useCourses();
  return (
    <Select
      value={value === null ? (allowNone ? NONE : "") : String(value)}
      // Radix can report "" while options mount; ignore it.
      onValueChange={v => v && onChange(v === NONE ? null : Number(v))}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowNone && <SelectItem value={NONE}>No course</SelectItem>}
        {courses.map(course => (
          <SelectItem key={course.id} value={String(course.id)}>
            {course.courseCode ? `${course.courseCode} · ${course.title}` : course.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
