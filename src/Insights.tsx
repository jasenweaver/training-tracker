import { useState } from "react";
import { useApp, useExercises } from "./store";
import { type RecordRow, type Session, ago } from "./model";
import { convert, volume, work, load, readiness } from "./domain";
import { Chart, Empty, fmt, short } from "./ui";
export function CardioRecords({ rows }: { rows: RecordRow[] }) {
  const { db } = useApp(),
    activities = [...new Set(rows.map((r) => r.note.split("\n")[0]))];
  return (
    <article>
      <h2>Cardio records</h2>
      {activities.map((a) => {
        const rr = rows.filter((r) => r.note.split("\n")[0] === a),
          factor = db.units === "kg" ? 1.609344 : 1,
          longest = Math.max(
            0,
            ...rr.map((r) => (r.values.Distance || 0) * factor),
          ),
          paces = rr
            .filter((r) => r.values.Duration && r.values.Distance)
            .map((r) => r.values.Duration / (r.values.Distance * factor));
        return (
          <div className="listrow" key={a}>
            <strong>{a || "Cardio"}</strong>
            <span>
              {fmt(longest)} {factor === 1 ? "mi" : "km"} longest ·{" "}
              {paces.length ? fmt(Math.min(...paces)) : "—"} min/
              {factor === 1 ? "mi" : "km"} best pace
            </span>
          </div>
        );
      })}
      {!rows.length && (
        <Empty>Record distance and duration to compare performances.</Empty>
      )}
    </article>
  );
}
export function RecoveryPerformance({ rows }: { rows: RecordRow[] }) {
  const { db } = useApp();
  const data = rows
    .map((r) => ({
      r,
      score: readiness(r),
      sessions: db.sessions.filter((s) => s.date === r.date),
    }))
    .filter((x) => x.score !== null && x.sessions.length)
    .slice(-8)
    .reverse();
  return (
    <article>
      <h2>Recovery on training days</h2>
      <small>
        Same-day observations. Differences in load can also reflect the workout
        selected.
      </small>
      {data.map(({ r, score, sessions }) => (
        <div className="listrow" key={r.id}>
          <span>
            {short(r.date)} · {sessions.map((s) => s.title).join(", ")}
          </span>
          <b>
            {score}/100{" "}
            <small>
              {fmt(
                convert(
                  sessions.reduce((a, s) => a + volume(s), 0),
                  db.units,
                ),
              )}{" "}
              {db.units}
            </small>
          </b>
        </div>
      ))}
      {!data.length && (
        <Empty>
          Record a check-in and a workout on the same date to compare them.
        </Empty>
      )}
    </article>
  );
}
export function MuscleTrend({
  sessions,
  group,
}: {
  sessions: Session[];
  group: string;
}) {
  const lib = useExercises(),
    dates = new Map<string, number>();
  for (const s of [...sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    const n = s.entries
      .filter((e) => lib.find((x) => x.name === e.name)?.primary === group)
      .flatMap(work).length;
    if (n) dates.set(s.date, (dates.get(s.date) || 0) + n);
  }
  return (
    <details>
      <summary>{group} training history</summary>
      <Chart
        label="Direct working sets per day"
        data={[...dates].map(([x, y]) => ({ x: short(x), y }))}
      />
      <p>
        {sessions
          .filter(
            (s) =>
              s.date >= ago(6) &&
              s.entries.some(
                (e) =>
                  lib.find((x) => x.name === e.name)?.primary === group &&
                  work(e).length,
              ),
          )
          .map((s) => s.title + " · " + short(s.date))
          .join(" / ") || "No direct training this week."}
      </p>
    </details>
  );
}
export function Breakdown({ rows }: { rows: Session[] }) {
  const { db } = useApp(),
    lib = useExercises(),
    [by, set] = useState("Muscle");
  const summary = new Map<
    string,
    { sets: number; volume: number; days: Set<string> }
  >();
  for (const s of rows)
    for (const e of s.entries) {
      const key =
        by === "Muscle"
          ? lib.find((x) => x.name === e.name)?.primary || "Unclassified"
          : e.name;
      const a = summary.get(key) || {
        sets: 0,
        volume: 0,
        days: new Set<string>(),
      };
      const ss = work(e);
      if (!ss.length) continue;
      a.sets += ss.length;
      a.volume += ss.reduce((n, x) => n + load(x), 0);
      a.days.add(s.date);
      summary.set(key, a);
    }
  return (
    <article>
      <div className="pagehead">
        <h2>Volume distribution</h2>
        <select
          aria-label="Breakdown by"
          value={by}
          onChange={(e) => set(e.target.value)}
        >
          <option>Muscle</option>
          <option>Exercise</option>
        </select>
      </div>
      {[...summary]
        .sort((a, b) => b[1].sets - a[1].sets)
        .map(([k, v]) => (
          <div className="listrow" key={k}>
            <b>{k}</b>
            <span>
              {v.sets} sets · {v.days.size} days ·{" "}
              {fmt(convert(v.volume, db.units))} {db.units}
            </span>
          </div>
        ))}
      {!summary.size && (
        <Empty>No completed working sets in this period.</Empty>
      )}
    </article>
  );
}
