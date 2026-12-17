# client/

The screens, written in React with Tailwind CSS.

* `src/main.tsx` → `src/app/App.tsx` → the page chosen in `src/app/routes.tsx`.
* `src/features/<name>/`: one folder per page.
* `src/lib/api.ts`: the only place that talks to the server.
* `src/lib/queries.ts`: data hooks such as `useCourses()`.
* `src/components/common/`: small pieces shared by pages.
* `src/components/ui/`: the [shadcn/ui](https://ui.shadcn.com) kit. These are
  generic building blocks (Button, Dialog, Select...); you rarely edit them.

See [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for conventions.
