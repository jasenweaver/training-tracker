import { useState } from "react";
import { useApp } from "./store";
import { ago, today } from "./model";
import { convert } from "./domain";
import { Field, fmt } from "./ui";
import { periodSummary, type measurements } from "./stackAnalysis";
type Observation = ReturnType<typeof measurements>;
function trend(obs: Observation, factor: number, unit: string) {
  if (!obs) return "No measurements";
  const value = (n: number) => fmt(n * factor) + " " + unit;
  const change = (n: number) => (n > 0 ? "+" : "") + value(n);
  if (obs.delta === null)
    return (
      value(obs.first.value) + " on " + obs.first.date + " · one measured day"
    );
  return (
    value(obs.first.value) +
    " → " +
    value(obs.last.value) +
    " (" +
    change(obs.delta) +
    ", " +
    change(obs.weekly!) +
    " per week) · " +
    obs.first.date +
    " to " +
    obs.last.date
  );
}
export function StackComparison() {
  const { db } = useApp(),
    [ranges, setRanges] = useState([
      { from: ago(55), to: ago(28), stack: "" },
      { from: ago(27), to: today(), stack: "" },
    ]);
  const lifts = [
    ...new Set(db.sessions.flatMap((s) => s.entries.map((e) => e.name))),
  ].sort();
  const [lift, setLift] = useState(
    lifts.includes("Barbell Bench Press")
      ? "Barbell Bench Press"
      : (lifts[0] ?? ""),
  );
  const invalid = ranges.some(
    (p) => !p.from || !p.to || p.from > p.to || p.to > today(),
  );
  const overlap =
    ranges[0].from <= ranges[1].to && ranges[1].from <= ranges[0].to;
  const summaries =
    invalid || overlap
      ? []
      : ranges.map((r) =>
          periodSummary(
            db,
            r.from,
            r.to,
            db.diary.stacks.find((s) => s.id === r.stack),
            lift,
          ),
        );
  function patch(i: number, k: keyof (typeof ranges)[number], value: string) {
    setRanges((r) => r.map((p, j) => (i === j ? { ...p, [k]: value } : p)));
  }
  const weight = convert(1, db.units);
  return (
    <section>
      <a href="#/Analytics">← Analytics</a>
      <h1>Compare stacks</h1>
      <p>
        Compare training outcomes alongside recorded supplement use in two
        separate periods. Changes in training, diet and recovery can also affect
        your results.
      </p>
      <p>
        <a href="#/Supplements">Manage supplement stacks</a>
      </p>
      <div className="fields">
        {ranges.map((p, i) => (
          <article key={i}>
            <h2>Period {"AB"[i]}</h2>
            <Field label={"Stack " + "AB"[i]}>
              <select
                value={p.stack}
                onChange={(e) => patch(i, "stack", e.target.value)}
              >
                <option value="">All logged intake (baseline)</option>
                {db.diary.stacks.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            {(["from", "to"] as const).map((k) => (
              <Field key={k} label={"Period " + "AB"[i] + " " + k}>
                <input
                  type="date"
                  value={p[k]}
                  max={today()}
                  onChange={(e) => patch(i, k, e.target.value)}
                />
              </Field>
            ))}
          </article>
        ))}
      </div>
      <Field label="Lift to compare">
        <select value={lift} onChange={(e) => setLift(e.target.value)}>
          {!lifts.length && (
            <option value="">Log a lift to compare strength</option>
          )}
          {lifts.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </Field>
      {invalid || overlap ? (
        <p role="alert">
          {invalid
            ? "Enter valid dates ending today or earlier."
            : "Choose periods that do not overlap."}
        </p>
      ) : (
        <>
          <article>
            <h2>Training outcomes</h2>
            <div className="stack-table">
              <table>
                <thead>
                  <tr>
                    <th>Measure</th>
                    <th>Period A</th>
                    <th>Period B</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [
                      "Estimated 1RM",
                      ...summaries.map((s) =>
                        trend(s.strength, weight, db.units),
                      ),
                    ],
                    [
                      "Heaviest completed set",
                      ...summaries.map((s) =>
                        s.bestLoad
                          ? fmt(s.bestLoad * weight) + " " + db.units
                          : "—",
                      ),
                    ],
                    [
                      "Body weight",
                      ...summaries.map((s) =>
                        trend(s.weight, weight, db.units),
                      ),
                    ],
                    [
                      "Waist",
                      ...summaries.map((s) =>
                        trend(
                          s.waist,
                          db.units === "kg" ? 2.54 : 1,
                          db.units === "kg" ? "cm" : "in",
                        ),
                      ),
                    ],
                    [
                      "Workouts",
                      ...summaries.map(
                        (s) => s.workouts + " in " + s.days + " days",
                      ),
                    ],
                    [
                      "Working sets per week",
                      ...summaries.map((s) => fmt(s.weeklySets)),
                    ],
                    [
                      "Programs and blocks",
                      ...summaries.map((s) => s.programs.join(", ") || "—"),
                    ],
                    [
                      "Logged calories / day",
                      ...summaries.map((s) =>
                        s.calories === null
                          ? "—"
                          : fmt(s.calories) +
                            " kcal · " +
                            s.foodDays +
                            " logged days",
                      ),
                    ],
                    [
                      "Logged protein / day",
                      ...summaries.map((s) =>
                        s.protein === null
                          ? "—"
                          : fmt(s.protein) +
                            " g · " +
                            s.proteinDays +
                            " logged days",
                      ),
                    ],
                    [
                      "Sleep per check-in",
                      ...summaries.map((s) =>
                        s.sleep === null
                          ? "—"
                          : fmt(s.sleep) +
                            " h · " +
                            s.sleepCount +
                            " check-ins",
                      ),
                    ],
                  ].map(([label, a, b]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{a}</td>
                      <td>{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
          <article>
            <h2>Recorded intake</h2>
            {summaries.map((s, i) => (
              <div key={i}>
                <h3>
                  Period {"AB"[i]} ·{" "}
                  {db.diary.stacks.find((x) => x.id === ranges[i].stack)
                    ?.name || "All logged intake"}
                </h3>
                {ranges[i].stack && s.items.length > 0 && (
                  <p>
                    All stack products marked taken on {s.full} of {s.days}{" "}
                    days.
                  </p>
                )}
                {s.items.map((m) => (
                  <p key={m.name}>
                    <strong>{m.name}</strong> · {m.taken.size} days taken ·{" "}
                    {m.skipped.size} skipped · {m.unlogged} unlogged
                    <br />
                    {[...m.amounts]
                      .map(([u, n]) => fmt(n) + " " + u)
                      .join(" + ") || "No amount recorded"}
                    {m.amounts.size > 0 && " total"}
                  </p>
                ))}
                {ranges[i].stack ? (
                  <p>
                    Other products marked taken:{" "}
                    {s.other.join(", ") || "None recorded"}
                  </p>
                ) : (
                  !s.items.length && <p>No intake entries recorded.</p>
                )}
              </div>
            ))}
          </article>
          <p>
            Strength uses the highest daily Epley estimate from completed,
            externally loaded working sets of 1–15 reps. Weekly change uses the
            elapsed time between measurements. A blank intake day means unknown
            use. These comparisons describe associations.
          </p>
        </>
      )}
    </section>
  );
}
