import { Breakdown } from "./Insights";
import { useState } from "react";
import { useApp, useExercises } from "./store";
import { type Session, ago, uid, today, date } from "./model";
import { volume, sets, records, work, convert, max, load } from "./domain";
import { Chart, Empty, Field, Modal, short, fmt, go } from "./ui";
import { MuscleMap } from "./Map";
export function History() {
  const { db, change, notice } = useApp(),
    [q, search] = useState(""),
    [focus, open] = useState<Session | null>(null),
    [cal, calendar] = useState(location.hash.endsWith("?calendar")),
    [month, setMonth] = useState(today().slice(0, 7)),
    [day, setDay] = useState("");
  const rows = db.sessions
    .filter(
      (s) =>
        (s.title + " " + s.note + " " + s.program + " " + s.date)
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (!cal || (s.date.startsWith(month) && (!day || s.date === day))),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.started - a.started);
  function edit(s: Session, copy = false) {
    if (db.draft) {
      notice("Finish or discard the open workout first");
      return;
    }
    change((b) => {
      b.draft = structuredClone(s);
      if (copy)
        Object.assign(b.draft, {
          id: uid(),
          date: today(),
          started: Date.now(),
          runningSince: Date.now(),
          elapsed: 0,
          entries: s.entries.map((e) => ({
            ...e,
            sets: e.sets.map((v) => ({ ...v, done: false })),
          })),
        });
    });
    go("Workout");
  }
  const first = new Date(month + "-01T12:00"),
    days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>History</h1>
          <p>{db.sessions.length} saved sessions</p>
        </div>
        <button onClick={() => calendar(!cal)}>
          {cal ? "List view" : "Calendar view"}
        </button>
      </div>
      <input
        aria-label="Search history"
        placeholder="Search workouts, programs or dates"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {cal && (
        <article>
          <Field label="Month">
            <input
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
                setDay("");
              }}
            />
          </Field>
          <div className="calendar">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <b key={i}>{d}</b>
            ))}
            {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => (
              <span key={"s" + i} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const d = month + "-" + String(i + 1).padStart(2, "0"),
                n = db.sessions.filter((s) => s.date === d).length;
              return (
                <button
                  key={d}
                  className={n ? "trained" : undefined}
                  aria-pressed={day === d}
                  onClick={() => setDay(day === d ? "" : d)}
                >
                  {i + 1}
                  <small>{n ? n + " logged" : "—"}</small>
                </button>
              );
            })}
          </div>
        </article>
      )}
      <article>
        {rows.map((s) => (
          <div className="listrow" key={s.id}>
            <div>
              <strong>{s.title}</strong>
              <small>
                {short(s.date)} · {sets(s)} sets ·{" "}
                {fmt(convert(volume(s), db.units))} {db.units}
              </small>
            </div>
            <button onClick={() => open(s)}>Details</button>
          </div>
        ))}
        {!rows.length && <Empty>No workouts match this view.</Empty>}
      </article>
      {focus && (
        <Modal title={focus.title} close={() => open(null)}>
          <p>
            {focus.date} · {focus.program || "Unplanned"} · v{focus.version} ·{" "}
            {Math.round(focus.elapsed / 60000)} min
          </p>
          {focus.entries.map((e, i) => (
            <div key={i} className="listrow">
              <div>
                <b>{e.name}</b>
                <small>
                  {e.skip
                    ? "Skipped"
                    : e.sets
                        .filter((x) => x.done)
                        .map((x) =>
                          x.kind === "Timed"
                            ? x.reps + " sec"
                            : fmt(convert(x.weight || 0, db.units)) +
                              " " +
                              db.units +
                              " × " +
                              x.reps +
                              " (" +
                              x.kind +
                              ")",
                        )
                        .join(" · ") || "No sets logged"}
                </small>
                {e.note}
              </div>
            </div>
          ))}
          <p>{focus.note}</p>
          <small>
            {records(db.sessions).filter((r) => r.id === focus.id).length}{" "}
            record improvements ·{" "}
            {
              db.records.filter(
                (r) => r.kind === "Recovery" && r.date === focus.date,
              ).length
            }{" "}
            same-day recovery entries
          </small>
          <div className="toolbar">
            <button onClick={() => edit(focus)}>Edit workout</button>
            <button onClick={() => edit(focus, true)}>Repeat workout</button>
            <button
              onClick={() => {
                if (confirm("Delete this historical workout?")) {
                  change((b) => {
                    b.sessions = b.sessions.filter((s) => s.id !== focus.id);
                    b.records.forEach((r) => {
                      if (r.sessionId === focus.id) r.sessionId = "";
                    });
                  });
                  open(null);
                }
              }}
            >
              Delete workout
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
export function Analytics() {
  const { db } = useApp(),
    lib = useExercises(),
    [range, setRange] = useState(84),
    [filters, set] = useState<Record<string, string>>({}),
    [metric, measure] = useState("Training volume"),
    [agg, group] = useState("Week");
  const cutoff = range ? ago(range - 1) : "0000",
    options: Record<string, string[]> = {
      Exercise: lib.map((x) => x.name),
      Muscle: [...new Set(lib.map((x) => x.primary))],
      Equipment: [...new Set(lib.map((x) => x.equipment))],
      Program: db.programs.map((x) => x.name),
      Block: [...new Set(db.sessions.map((s) => s.block))],
      Workout: [...new Set(db.sessions.map((s) => s.title))],
    };
  const filtered = db.sessions
    .filter(
      (s) =>
        (!filters.Program || s.program === filters.Program) &&
        (!filters.Block || s.block === filters.Block) &&
        (!filters.Workout || s.title === filters.Workout),
    )
    .map((s) => ({
      ...s,
      entries: s.entries.filter((e) => {
        const x = lib.find((v) => v.name === e.name);
        return (
          (!filters.Exercise || filters.Exercise === e.name) &&
          (!filters.Muscle || filters.Muscle === x?.primary) &&
          (!filters.Equipment || filters.Equipment === x?.equipment)
        );
      }),
    }))
    .filter((s) => s.entries.length)
    .sort((a, b) => a.date.localeCompare(b.date));
  const rows = filtered.filter((s) => s.date >= cutoff);
  const previous = range
    ? filtered.filter((s) => s.date < cutoff && s.date >= ago(range * 2 - 1))
    : [];
  const peak = (list: Session[]) =>
    Math.max(
      0,
      ...list
        .flatMap((s) => s.entries.flatMap(work))
        .filter((v) => load(v) > 0)
        .map((v) => max(v.weight!, v.reps!)),
    );
  const total = rows.reduce((a, s) => a + volume(s), 0),
    ss = rows.flatMap((s) => s.entries.flatMap(work));
  const metrics = [
    "Training volume",
    "Working sets",
    "Heaviest set",
    "Estimated 1RM",
    "Sessions",
  ];
  const groups = new Map<string, number>();
  for (const s of rows) {
    const d = new Date(s.date + "T12:00");
    if (agg === "Week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k =
        agg === "Month"
          ? s.date.slice(0, 7)
          : agg === "Session"
            ? s.date + " " + s.title
            : date(d),
      v =
        metric === metrics[0]
          ? convert(volume(s), db.units)
          : metric === metrics[1]
            ? sets(s)
            : metric === metrics[4]
              ? 1
              : Math.max(
                  0,
                  ...s.entries
                    .flatMap(work)
                    .filter((x) => load(x) > 0)
                    .map((x) =>
                      convert(
                        metric === metrics[2]
                          ? x.weight!
                          : max(x.weight!, x.reps!),
                        db.units,
                      ),
                    ),
                );
    groups.set(
      k,
      metric === metrics[2] || metric === metrics[3]
        ? Math.max(groups.get(k) || 0, v)
        : (groups.get(k) || 0) + v,
    );
  }
  const avg = (k: "rir" | "rpe" | "reps") => {
    const a = ss.filter(
      (v) => v[k] !== null && (k !== "reps" || v.kind !== "Timed"),
    );
    return a.length ? fmt(a.reduce((s, v) => s + v[k]!, 0) / a.length) : "—";
  };
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>Analytics</h1>
          <p>Strength, volume and training frequency.</p>
          <a className="header-help" href="#/Stack-comparison">
            Compare stacks
          </a>
        </div>
        <select
          aria-label="Date range"
          value={range}
          onChange={(e) => setRange(+e.target.value)}
        >
          {[
            [7, "Week"],
            [30, "Month"],
            [84, "12 weeks"],
            [90, "Quarter"],
            [365, "Year"],
            [0, "All time"],
          ].map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="toolbar">
        {Object.entries(options).map(([k, v]) => (
          <select
            aria-label={k}
            key={k}
            value={filters[k] || ""}
            onChange={(e) => set({ ...filters, [k]: e.target.value })}
          >
            <option value="">All · {k}</option>
            {v.filter(Boolean).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ))}
      </div>
      <article>
        <div className="pagehead">
          <h2>Training trend</h2>
          <div className="toolbar">
            <select
              aria-label="Trend metric"
              value={metric}
              onChange={(e) => measure(e.target.value)}
            >
              {metrics.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Group by"
              value={agg}
              onChange={(e) => group(e.target.value)}
            >
              {["Session", "Week", "Month"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
        </div>
        <Chart
          bars={metric === metrics[0] || metric === metrics[1]}
          data={[...groups].map(([x, y]) => ({ x, y }))}
          label={metric}
          unit={
            [metrics[0], metrics[2], metrics[3]].includes(metric)
              ? db.units
              : ""
          }
        />
      </article>
      <article>
        <h2>Period summary</h2>
        {range > 0 && (
          <details>
            <summary>Compare with previous {range} days</summary>
            <p>
              Sessions · {previous.length} previous / {rows.length} selected
            </p>
            <p>
              External volume ·{" "}
              {fmt(
                convert(
                  previous.reduce((a, s) => a + volume(s), 0),
                  db.units,
                ),
              )}{" "}
              / {fmt(convert(total, db.units))} {db.units}
            </p>
            {filters.Exercise && (
              <p>
                Highest estimated 1RM · {fmt(convert(peak(previous), db.units))}{" "}
                / {fmt(convert(peak(rows), db.units))} {db.units}
              </p>
            )}
          </details>
        )}
        <p>
          {rows.length} workouts · {ss.length} working sets ·{" "}
          {fmt(convert(total, db.units))} {db.units} volume
        </p>
        <p>
          Average reps {avg("reps")} · RPE {avg("rpe")} · RIR {avg("rir")} ·{" "}
          {rows.length
            ? fmt(rows.reduce((s, x) => s + x.elapsed, 0) / rows.length / 60000)
            : "—"}{" "}
          min per workout
        </p>
      </article>
      <MuscleMap sessions={rows} />
      <Breakdown rows={rows} />
      <article>
        <h2>Record improvements in selected period</h2>
        {records(rows)
          .slice(0, 60)
          .map((r, i) => (
            <div className="listrow" key={i}>
              <div>
                {r.name}
                <small>
                  {r.metric} · {short(r.date)}
                </small>
              </div>
              <b>
                {fmt(
                  r.metric.startsWith("Reps")
                    ? r.value
                    : convert(r.value, db.units),
                )}{" "}
                {r.metric.startsWith("Reps") ? "reps" : db.units}
              </b>
            </div>
          ))}
        {!rows.length && <Empty>No recorded sessions in this range.</Empty>}
      </article>
      <details>
        <summary>Calculation methodology</summary>
        <p>
          External volume is load × repetitions. Unilateral entries use
          repetitions per side and count both sides. Timed, bodyweight and
          assisted sets contribute to set counts only. Warm-ups are excluded.
          Estimated 1RM uses Epley for 2–15 reps and the recorded load for a
          single. Heaviest set refers to actual load, independent of
          repetitions.
        </p>
      </details>
    </section>
  );
}
