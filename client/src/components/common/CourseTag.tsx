/** Colored dot + course code, used wherever an item belongs to a course. */
import { courseColor } from "@/lib/courseColors";
import { useCourseMap } from "@/lib/queries";

export default function CourseTag({ courseId }: { courseId: number | null | undefined }) {
  const course = useCourseMap().get(courseId ?? -1);
  if (!course) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: courseColor(course) }} />
      {course.courseCode || course.title}
    </span>
  );
}
