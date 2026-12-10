# Training Tracker

Training Tracker is a device-local strength training log. The demonstration profile opens with twelve weeks of synthetic training. Open Settings → Athlete profiles to create or switch named local profiles. The original personal profile keeps its existing records. The searchable Help section covers setup, logging, sharing and backups.

## Run

Use Node.js 24 and npm. Run `npm ci` followed by `npm run dev`. Open the printed URL under `/training-tracker/`. Run `npm run build` and `npx vite preview` to exercise the production service worker.

## Included

- Six editable schedules, 161 exercises, a set-by-set workout logger, prior performance, effort targets, editable recommendations and automatic rest timing.
- Session history, filtered charts, muscle maps, personal records, daily recovery, body measurements and cardio.
- Nutrition diary with portion-scaled calories and macros, plus supplement routines and intake history.
- Nine gym tools, gym profiles, program exchange, local backups and CSV exports.
- Responsive layouts, two themes, keyboard support and an installable offline shell.

The project targets GitHub Pages at the repository subpath. The presence of deployment configuration in this repository does not establish a successful deployment.

See [user guide](docs/USER-GUIDE.md), [architecture](docs/ARCHITECTURE.md), [data model](docs/DATA-MODEL.md), [testing](docs/TESTING.md), [deployment](docs/DEPLOYMENT.md), [limitations](docs/KNOWN-LIMITATIONS.md) and [roadmap](docs/ROADMAP.md).
