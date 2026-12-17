# server/

The local API and database. Runs on the student's computer at `127.0.0.1`.

* `main.ts`: starts the server.
* `app.ts`: **the list of every API URL**; start reading here.
* `database/`: the SQLite file, its tables and setup.
* `http/`: helpers every route uses, and the safety guard.
* `features/<name>/<name>.routes.ts`: one file per area of the app. Each lists
  its URLs in the comment at the top.

See [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for conventions.
