# Training Tracker

Training Tracker is a device-local strength training log. Choose Create profile on the dashboard, then browse 14 editable programs by training goal and weekly schedule or create your own. New profiles start with an empty history and no selected program. The in-app user guide covers setup, logging, sharing and backups.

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
