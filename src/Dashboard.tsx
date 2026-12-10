import {
  ArrowRight,
  Play,
  BookOpen,
  CalendarDays,
  Activity,
  Dumbbell,
  Layers,
  Clock3,
} from "lucide-react";
import { useApp } from "./store";
import { ago, start, today, phaseAt, type DB } from "./model";
import { weekdays, weekStart } from "./data";
import { volume, sets, records, readiness, convert, max, work } from "./domain";
import { Chart, fmt, short, go, Empty } from "./ui";
import { MuscleMap } from "./Map";
export const blocks = [
  "Weekly totals",
  "Strength trend",
  "Muscle activity",
  "Recent workouts",
  "Goals",
  "Recovery & body weight",
  "Personal records",
];
export function goalValue(db: DB, metric: string) {
  if (metric === "Weekly workouts")
    return db.sessions.filter((s) => s.date >= weekStart()).length;
  if (["Weight", "Body fat"].includes(metric))
    return db.records
      .filter(
        (r) => r.kind === "Body Metrics" && r.values[metric] !== undefined,
      )
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.values[metric];
  if (metric === "Running pace") {
    const rows = db.records.filter(
      (r) =>
        r.kind === "Cardio" &&
        /^running/i.test(r.note) &&
        r.values.Distance > 0 &&
        r.values.Duration > 0,
    );
    return rows.length
      ? Math.min(...rows.map((r) => r.values.Duration / r.values.Distance))
      : undefined;
  }
  if (metric === "Weekly training days")
    return new Set(
      db.sessions.filter((s) => s.date >= weekStart()).map((s) => s.date),
    ).size;
  if (metric === "Running distance")
    return db.records
      .filter(
        (r) =>
          r.kind === "Cardio" &&
          r.date >= weekStart() &&
          /^running/i.test(r.note),
      )
      .reduce((a, r) => a + (r.values.Distance || 0), 0);
  const loads = db.sessions
    .flatMap((s) => s.entries.filter((e) => e.name === metric).flatMap(work))
    .map((s) => s.weight ?? 0);
  return loads.length ? Math.max(...loads) : undefined;
}
function EquipmentArt() {
  return (
    <svg className="equipment-art" viewBox="0 0 320 180" aria-hidden="true">
      <g
        transform="rotate(-23 160 90)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        {[0, 1, 2].map((j) => (
          <g key={j} transform={"translate(" + j * 6 + " 0)"}>
            <ellipse cx="65" cy="88" rx="16" ry={38 + j * 6} />
            <ellipse cx="221" cy="88" rx="18" ry={50 - j * 5} />
          </g>
        ))}
        <path d="M84 84H202 M84 92H202 M43 84H22Q18 88 22 92H44 M250 84H274Q280 88 274 92H250" />
        {[...Array(17)].map((_, i) => (
          <path key={i} d={"M" + (100 + i * 5) + " 91l4 -6"} />
        ))}
      </g>
    </svg>
  );
}
export function Dashboard() {
  const { db, change, activeAthlete } = useApp(),
    p = db.programs.find((p) => p.id === db.active),
    dw = (new Date().getDay() + 6) % 7;
  const idx = [...(p?.days ?? [])].sort(
      (a, b) => ((a.day - dw + 7) % 7) - ((b.day - dw + 7) % 7),
    )[0],
    recent = [...db.sessions].sort(
      (a, b) => b.date.localeCompare(a.date) || b.started - a.started,
    ),
    week = recent.filter((s) => s.date >= weekStart()),
    latest = recent[0],
    wk = Math.min(
      p?.weeks ?? 1,
      Math.max(
        1,
        1 + Math.floor((+new Date(today()) - +new Date(db.anchor)) / 604800000),
      ),
    );
  const show = (b: string) => !db.hidden.includes(b);
  const trend = recent
    .slice()
    .reverse()
    .flatMap((s) => {
      const n = Math.max(
        0,
        ...s.entries
          .filter((e) => e.name === "Barbell Bench Press")
          .flatMap(work)
          .map((v) => max(v.weight || 0, v.reps || 0)),
      );
      return n ? [{ x: short(s.date), y: convert(n, db.units) }] : [];
    });
  const r = db.records
      .filter((x) => x.kind === "Recovery")
      .sort((a, b) => b.date.localeCompare(a.date))[0],
    body = db.records
      .filter((x) => x.kind === "Body Metrics" && x.values.Weight)
      .sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  const dates = new Set(recent.map((s) => s.date));
  for (let i = dates.has(today()) ? 0 : 1; dates.has(ago(i)); i++) streak++;
  const prs = records(db.sessions)
    .filter((x) => x.metric === "Heaviest set")
    .slice(0, 3);
  return (
    <section>
      <div className="pagehead dashhead">
        <div>
          <p className="date">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <h1>Training overview</h1>
        </div>
        <div className="dashboard-actions">
          <a href="#/Create-profile" className="header-help">
            Create profile
          </a>
          <a href="#/Help" className="header-help">
            <BookOpen aria-hidden="true" />
            User guide
          </a>
          <button onClick={() => go("History?calendar")}>
            <CalendarDays />
            Calendar
          </button>
        </div>
      </div>
      {!p && !db.draft ? (
        <div className="hero">
          <div>
            <h2>No program selected</h2>
            <p>
              Choose a training goal and weekly split, or create your own
              program.
            </p>
            <button onClick={() => go("Programs")}>Choose a program</button>
          </div>
          <EquipmentArt />
        </div>
      ) : (
        <div className="hero">
          <div>
            <span className="tag">
              <i />
              {db.draft
                ? "Session in progress"
                : idx?.day === dw
                  ? "Scheduled today"
                  : "Next scheduled workout"}
            </span>
            <h2>{db.draft?.title || idx?.title || "Unplanned workout"}</h2>
            <p>
              {p
                ? p.name + " / Week " + wk + " of " + p.weeks
                : db.draft?.program || "Unplanned workout"}
            </p>
            <div className="heroline">
              {idx?.items.length || 0} exercises <b>·</b>{" "}
              {idx?.items.reduce((n, x) => n + x.count, 0) || 0} planned sets{" "}
              <b>·</b> {idx ? weekdays[idx.day] : "Any day"}
            </div>
            <button
              onClick={() => {
                if (!db.draft && idx)
                  change((b) => (b.draft = start(idx, p, wk)));
                go("Workout");
              }}
            >
              <Play size={15} fill="currentColor" />
              {db.draft ? "Resume workout" : "Start workout"}
            </button>
          </div>
          <EquipmentArt />
        </div>
      )}
      {p && (
        <div className="weekstrip">
          {weekdays.map((w, i) => {
            const day = p.days.find((d) => d.day === i);
            return (
              <div key={w} className={i === dw ? "current" : ""}>
                <b>{w.slice(0, 3)}</b>
                <span>{day?.title || "Recovery"}</span>
              </div>
            );
          })}
        </div>
      )}
      {show(blocks[0]) && (
        <>
          <div className="subhead">
            <h2>This week</h2>
            <small>
              {short(weekStart())} – {short(today())}
            </small>
          </div>
          <div className="stats">
            {[
              [
                CalendarDays,
                "Workouts",
                p ? week.length + " / " + p.days.length : week.length,
                p ? "scheduled sessions" : "logged this week",
              ],
              [
                Dumbbell,
                "Training volume",
                fmt(
                  Math.round(
                    convert(
                      week.reduce((n, s) => n + volume(s), 0),
                      db.units,
                    ),
                  ),
                ),
                db.units + " lifted",
              ],
              [
                Layers,
                "Working sets",
                week.reduce((n, s) => n + sets(s), 0),
                "completed sets",
              ],
              [
                Clock3,
                "Training time",
                Math.round(week.reduce((n, s) => n + s.elapsed, 0) / 60000),
                "minutes trained",
              ],
            ].map(([Icon, label, value, sub]) => {
              const I = Icon as typeof Activity;
              return (
                <div key={String(label)}>
                  <small>
                    <I />
                    {String(label)}
                  </small>
                  <strong>{String(value)}</strong>
                  <span>{String(sub)}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
      <div className="panels">
        {show(blocks[1]) && (
          <article>
            <div className="pagehead">
              <h2>Strength progression</h2>
              <button
                className="icon"
                aria-label="View analytics"
                onClick={() => go("Analytics")}
              >
                <ArrowRight />
              </button>
            </div>
            <small>Barbell bench press · estimated 1RM</small>
            <Chart data={trend} label="Estimated maximum" unit={db.units} />
          </article>
        )}
        {show(blocks[2]) && <MuscleMap sessions={db.sessions} />}
      </div>
      {show(blocks[3]) && (
        <article>
          <div className="pagehead">
            <h2>Recent workouts</h2>
            <button className="textbtn" onClick={() => go("History")}>
              View history <ArrowRight />
            </button>
          </div>
          {recent.slice(0, 4).map((s) => (
            <div className="listrow" key={s.id}>
              <strong>
                {s.title}
                <small>
                  {short(s.date)} · {s.program}
                </small>
              </strong>
              <span>
                {sets(s)} sets · {Math.round(s.elapsed / 60000)} min
              </span>
            </div>
          ))}
          {!latest && <Empty>Completed sessions appear here.</Empty>}
          <p className="hint">
            {recent.length} total sessions · {streak}-day training streak ·{" "}
            {new Set(week.map((s) => s.date)).size} training days this week
          </p>
        </article>
      )}
      <div className="panels">
        {show(blocks[4]) && (
          <article>
            <div className="pagehead">
              <h2>Goals</h2>
              <button onClick={() => go("Settings")}>Manage</button>
            </div>
            {db.goals.map((g) => (
              <p key={g.id}>
                <b>{g.name}</b>
                <small>
                  {goalValue(db, g.metric) ?? "—"} / {g.target} · {g.metric}
                </small>
              </p>
            ))}
            {!db.goals.length && <Empty>Add a goal in Settings.</Empty>}
          </article>
        )}
        {show(blocks[5]) && (
          <article>
            <h2>Recovery & body weight</h2>
            <p>
              Readiness · {readiness(r) ?? "—"}{" "}
              {r ? " / 100 · " + short(r.date) : ""}
            </p>
            <Chart
              data={body.map((r) => ({
                x: short(r.date),
                y: convert(r.values.Weight, db.units),
              }))}
              label="Body weight"
              unit={db.units}
            />
          </article>
        )}
        {show(blocks[6]) && (
          <article>
            <h2>Personal records</h2>
            {prs.map((x, i) => (
              <p key={i}>
                {x.name} · {fmt(convert(x.value, db.units))} {db.units}
                <small>{short(x.date)} · Heaviest set</small>
              </p>
            ))}
            {!prs.length && (
              <Empty>Log weighted sets to establish records.</Empty>
            )}
          </article>
        )}
      </div>
      <footer>
        {activeAthlete.name}
        {p && " · " + phaseAt(p, wk) + " block"}
      </footer>
    </section>
  );
}
