# Adding a feature

A worked example: a **Habits** page (e.g. "read 20 pages", "gym") with a daily
check-off. Follow the same five steps for any feature.

## 1. Add the table

`server/database/schema.ts`, at the bottom:

```ts
export const habits = sqliteTable("habits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  createdAt: text("createdAt").notNull(),
});
export type Habit = typeof habits.$inferSelect;
```

`server/database/setup.ts`, inside `CREATE_TABLES_SQL`:

```sql
CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  createdAt TEXT NOT NULL
);
```

`shared/models.ts`: add `Habit` to the list of exported types.

## 2. Add the API

Create `server/features/habits/habits.routes.ts` (copy `todos.routes.ts` and trim it):

```ts
/**
 * HABITS API  (/api/habits)
 *   GET  /     list
 *   POST /     { title }
 */
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { habits } from "../../database/schema";
import { requireText, route } from "../../http/routeHelpers";

export const habitsRouter = Router();

habitsRouter.get("/", route(() => db.select().from(habits).all()));

habitsRouter.post(
  "/",
  route(req =>
    db.insert(habits)
      .values({ title: requireText(req.body.title, "Title"), createdAt: nowIso() })
      .returning()
      .get()
  )
);
```

Mount it in `server/app.ts`:

```ts
api.use("/habits", habitsRouter); //           habits/
```

Check it: `pnpm dev`, then open http://localhost:3000/api/habits and you should see `[]`.

## 3. Add a data hook

`client/src/lib/queries.ts`:

```ts
// in `keys`
habits: ["habits"],

// with the other hooks
export const useHabits = () =>
  useQuery({ queryKey: keys.habits, queryFn: () => api.get<Habit[]>("/habits") });
```

## 4. Build the page

`client/src/features/habits/HabitsPage.tsx`:

```tsx
/**
 * HABITS
 * Daily habits you want to keep.
 */
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { keys, refresh, useHabits } from "@/lib/queries";
import { useState } from "react";

export default function HabitsPage() {
  const { data: habits = [] } = useHabits();
  const [title, setTitle] = useState("");

  const add = async () => {
    await api.post("/habits", { title });
    setTitle("");
    await refresh(keys.habits);
  };

  return (
    <div>
      <PageHeader title="Habits" />
      <form onSubmit={e => { e.preventDefault(); add(); }} className="mb-4 flex gap-2">
        <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="New habit" />
        <Button type="submit">Add</Button>
      </form>
      {habits.map(h => <p key={h.id}>{h.title}</p>)}
    </div>
  );
}
```

## 5. Put it in the sidebar

`client/src/app/routes.tsx`: import the page and an icon at the top
(`import HabitsPage from "@/features/habits/HabitsPage";` and add `Repeat` to the
`lucide-react` import), then add one line to `ROUTES`:

```ts
{ path: "/habits", label: "Habits", icon: Repeat, section: "Study", page: HabitsPage },
```

That's it. The sidebar, the mobile menu and the Ctrl+K search pick it up automatically.

## Before you commit

```bash
pnpm check   # types
pnpm test    # logic tests
```

If you wrote logic worth testing (math, parsing, scheduling), put it in a pure
function in `shared/` and add a `.test.ts` next to it.
