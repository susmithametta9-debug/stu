/**
 * COURSE GRADEBOOK
 * ================
 * One course's grading setup and scores:
 *   1. Settings     credits and the grade you're aiming for
 *   2. Categories   name + weight + "drop lowest N" (e.g. Exams 50%)
 *   3. Scores       each graded item; leave the score empty if not graded yet
 *   4. What-if      type pretend scores for ungraded items and watch the
 *                   projected grade move; see the score needed for each letter
 */
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { keys, refresh, useGrades } from "@/lib/queries";
import { computeCourseGrade, LETTER_SCALE, letterFor, requiredScoreForTarget } from "@shared/grades";
import type { Course, GradeCategory, GradeItem } from "@shared/models";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const refreshGrades = () => refresh(keys.grades, keys.gradeSummary);

export default function CourseGradebook({ course }: { course: Course }) {
  const { data } = useGrades();
  const categories = (data?.categories ?? []).filter(c => c.courseId === course.id);
  const items = (data?.items ?? []).filter(i => i.courseId === course.id);

  // Pretend scores typed into the what-if boxes (never saved).
  const [whatIf, setWhatIf] = useState<Record<number, string>>({});
  const projectedItems = items.map(item =>
    item.score === null && whatIf[item.id] !== undefined && whatIf[item.id] !== ""
      ? { ...item, score: Number(whatIf[item.id]) }
      : item
  );

  const current = computeCourseGrade(categories, items);
  const projected = computeCourseGrade(categories, projectedItems);
  const weightTotal = categories.reduce((t, c) => t + c.weight, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="text-xl">{course.title}</CardTitle>
            <CardDescription>{course.courseCode}</CardDescription>
          </div>
          <div className="flex gap-6 text-right">
            <GradeFigure label="Current" percent={current.percent} />
            {Object.keys(whatIf).length > 0 && <GradeFigure label="What-if" percent={projected.percent} />}
          </div>
        </CardHeader>
        <CardContent>
          <CourseSettings course={course} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>
            Copy these from your syllabus. Weights don't need to add to 100; they are scaled.
            {categories.length > 0 && ` Current total: ${weightTotal}.`}
            {categories.length === 0 && " With no categories, the grade is total points earned / possible."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {categories.length > 0 && (
            <div className="grid grid-cols-[1fr_90px_110px_70px_32px] gap-2 px-1 text-xs text-muted-foreground">
              <span>Category</span>
              <span>Weight</span>
              <span>Drop lowest</span>
              <span className="text-right">Average</span>
              <span />
            </div>
          )}
          {categories.map(category => (
            <CategoryRow
              key={category.id}
              category={category}
              percent={current.categories.find(c => c.categoryId === category.id)?.percent ?? null}
            />
          ))}
          <AddCategoryForm courseId={course.id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Scores</CardTitle>
          <CardDescription>
            Leave the score empty for anything not graded yet, then try what-if numbers.
            {categories.length > 0 && " Scores without a category are not counted."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length > 0 && (
            <div className="grid grid-cols-[1fr_140px_80px_80px_90px_32px] gap-2 px-1 text-xs text-muted-foreground">
              <span>Item</span>
              <span>Category</span>
              <span>Score</span>
              <span>Out of</span>
              <span>What-if</span>
              <span />
            </div>
          )}
          {items.map(item => (
            <ItemRow
              key={item.id}
              item={item}
              categories={categories}
              whatIf={whatIf[item.id] ?? ""}
              onWhatIf={value => setWhatIf(prev => ({ ...prev, [item.id]: value }))}
            />
          ))}
          <AddItemForm courseId={course.id} categories={categories} />
          {Object.keys(whatIf).length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setWhatIf({})}>
              Clear what-if scores
            </Button>
          )}
        </CardContent>
      </Card>

      <TargetsCard categories={categories} items={items} target={course.targetGrade} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Course settings (credits, target)
// ---------------------------------------------------------------------------

function CourseSettings({ course }: { course: Course }) {
  const save = async (patch: Partial<Course>) => {
    await api.patch(`/courses/${course.id}`, patch);
    await refresh(keys.courses, keys.gradeSummary);
  };
  return (
    <div className="flex flex-wrap gap-4">
      <label className="text-sm">
        <span className="mb-1 block text-xs text-muted-foreground">Credits</span>
        <Input
          type="number"
          min={0}
          step={0.5}
          defaultValue={course.credits ?? 3}
          className="w-24"
          onBlur={e => save({ credits: Number(e.target.value) })}
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-xs text-muted-foreground">Goal</span>
        <Select
          value={course.targetGrade != null ? String(course.targetGrade) : ""}
          onValueChange={v => v && save({ targetGrade: Number(v) })}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Pick a goal" />
          </SelectTrigger>
          <SelectContent>
            {LETTER_SCALE.filter(s => s.min > 0).map(step => (
              <SelectItem key={step.letter} value={String(step.min)}>
                {step.letter} ({step.min}%+)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
    </div>
  );
}

function GradeFigure({ label, percent }: { label: string; percent: number | null }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-serif text-[2.3rem] font-medium leading-none">{percent === null ? "—" : letterFor(percent).letter}</p>
      <p className="text-sm text-muted-foreground">{percent === null ? "no scores" : `${percent.toFixed(2)}%`}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

function CategoryRow({ category, percent }: { category: GradeCategory; percent: number | null }) {
  const save = async (patch: Partial<GradeCategory>) => {
    await api.patch(`/grades/categories/${category.id}`, patch);
    await refreshGrades();
  };
  const remove = async () => {
    await api.del(`/grades/categories/${category.id}`);
    await refreshGrades();
  };
  return (
    <div className="grid grid-cols-[1fr_90px_110px_70px_32px] items-center gap-2">
      <Input defaultValue={category.name} onBlur={e => e.target.value.trim() && save({ name: e.target.value })} />
      <Input type="number" defaultValue={category.weight} onBlur={e => save({ weight: Number(e.target.value) })} title="Weight" />
      <Input
        type="number"
        min={0}
        defaultValue={category.dropLowest ?? 0}
        onBlur={e => save({ dropLowest: Number(e.target.value) })}
        title="Drop lowest N scores"
      />
      <span className="text-right text-sm font-medium">{percent === null ? "—" : `${percent.toFixed(1)}%`}</span>
      <Button variant="ghost" size="icon" onClick={remove} aria-label="Delete category">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

function AddCategoryForm({ courseId }: { courseId: number }) {
  const [name, setName] = useState("");
  const [weight, setWeight] = useState("");
  const add = async () => {
    try {
      await api.post("/grades/categories", { courseId, name, weight });
      setName("");
      setWeight("");
      await refreshGrades();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <form
      className="grid grid-cols-[1fr_90px_auto] gap-2 pt-2"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Input value={name} onChange={e => setName(e.target.value)} placeholder="New category, e.g. Exams" />
      <Input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="Weight" />
      <Button type="submit" variant="secondary">
        <Plus className="h-4 w-4" /> Add
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Score items
// ---------------------------------------------------------------------------

const NO_CATEGORY = "none";

function CategoryPicker({
  categories,
  value,
  onChange,
}: {
  categories: GradeCategory[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  return (
    <Select value={value === null ? NO_CATEGORY : String(value)} onValueChange={v => v && onChange(v === NO_CATEGORY ? null : Number(v))}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_CATEGORY}>None</SelectItem>
        {categories.map(c => (
          <SelectItem key={c.id} value={String(c.id)}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ItemRow({
  item,
  categories,
  whatIf,
  onWhatIf,
}: {
  item: GradeItem;
  categories: GradeCategory[];
  whatIf: string;
  onWhatIf: (value: string) => void;
}) {
  const save = async (patch: Partial<GradeItem>) => {
    await api.patch(`/grades/items/${item.id}`, patch);
    await refreshGrades();
  };
  const remove = async () => {
    await api.del(`/grades/items/${item.id}`);
    await refreshGrades();
  };
  const needsCategory = categories.length > 0 && item.categoryId === null;
  return (
    <div className="grid grid-cols-[1fr_140px_80px_80px_90px_32px] items-center gap-2">
      <Input defaultValue={item.title} onBlur={e => e.target.value.trim() && save({ title: e.target.value })} />
      <div className={needsCategory ? "rounded-md ring-2 ring-destructive" : ""} title={needsCategory ? "Pick a category, or this score is not counted" : undefined}>
        <CategoryPicker categories={categories} value={item.categoryId} onChange={categoryId => save({ categoryId })} />
      </div>
      <Input
        type="number"
        defaultValue={item.score ?? ""}
        placeholder="—"
        onBlur={e => save({ score: e.target.value === "" ? null : Number(e.target.value) })}
      />
      <Input type="number" defaultValue={item.maxScore} onBlur={e => save({ maxScore: Number(e.target.value) })} />
      {item.score === null ? (
        <Input
          type="number"
          value={whatIf}
          placeholder="try..."
          className="border-dashed"
          onChange={e => onWhatIf(e.target.value)}
        />
      ) : (
        <Badge variant="secondary" className="justify-center">
          {((item.score / item.maxScore) * 100).toFixed(0)}%
        </Badge>
      )}
      <Button variant="ghost" size="icon" onClick={remove} aria-label="Delete score">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

function AddItemForm({ courseId, categories }: { courseId: number; categories: GradeCategory[] }) {
  const [title, setTitle] = useState("");
  // undefined = "not chosen yet": use the first category, so scores land in one by default.
  const [chosenCategoryId, setCategoryId] = useState<number | null | undefined>(undefined);
  const categoryId = chosenCategoryId === undefined ? (categories[0]?.id ?? null) : chosenCategoryId;
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const add = async () => {
    try {
      await api.post("/grades/items", { courseId, categoryId, title, score, maxScore });
      setTitle("");
      setScore("");
      await refreshGrades();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  return (
    <form
      className="grid grid-cols-[1fr_140px_80px_80px_auto] gap-2 pt-2"
      onSubmit={e => {
        e.preventDefault();
        add();
      }}
    >
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Midterm 1" />
      <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} />
      <Input type="number" value={score} onChange={e => setScore(e.target.value)} placeholder="Score" />
      <Input type="number" value={maxScore} onChange={e => setMaxScore(e.target.value)} placeholder="Out of" />
      <Button type="submit" variant="secondary">
        <Plus className="h-4 w-4" /> Add
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// "What do I need?"
// ---------------------------------------------------------------------------

function TargetsCard({
  categories,
  items,
  target,
}: {
  categories: GradeCategory[];
  items: GradeItem[];
  target: number | null;
}) {
  const ungraded = items.filter(i => i.score === null);
  const targets = LETTER_SCALE.filter(s => ["A", "A-", "B+", "B", "B-", "C+", "C"].includes(s.letter));

  return (
    <Card>
      <CardHeader>
        <CardTitle>What do I need?</CardTitle>
        <CardDescription>
          {ungraded.length === 0
            ? "Add the items you haven't taken yet (with an empty score) to see what you need on them."
            : `The average you need across the ${ungraded.length} ungraded item${ungraded.length > 1 ? "s" : ""} to finish with each grade.`}
        </CardDescription>
      </CardHeader>
      {ungraded.length > 0 && (
        <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {targets.map(step => {
            const needed = requiredScoreForTarget(categories, items, step.min);
            const reachable = needed !== null && needed <= 100;
            return (
              <div
                key={step.letter}
                className={`rounded-lg border p-3 text-center ${target === step.min ? "ring-2 ring-ring" : ""} ${reachable ? "" : "opacity-50"}`}
              >
                <p className="text-lg font-semibold">{step.letter}</p>
                <p className="text-sm">
                  {needed === null ? "—" : needed === 0 ? "secured" : needed === Infinity || needed > 100 ? "out of reach" : `${needed.toFixed(1)}%`}
                </p>
              </div>
            );
          })}
        </CardContent>
      )}
    </Card>
  );
}
