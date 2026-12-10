import { CardioRecords, RecoveryPerformance } from "./Insights";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "./store";
import { today, uid, type RecordRow } from "./model";
import { readiness, convert, pounds, round } from "./domain";
import { Chart, Field, Modal, short, fmt, Empty } from "./ui";
export const measures: Record<string, string[]> = {
  Recovery: [
    "Sleep hours",
    "Sleep quality",
    "Energy",
    "Soreness",
    "Fatigue",
    "Stress",
    "Motivation",
    "Resting HR",
    "HRV",
    "Workout quality",
  ],
  "Body Metrics": [
    "Weight",
    "Body fat",
    "Waist",
    "Chest",
    "Shoulders",
    "Neck",
    "Upper arms",
    "Forearms",
    "Thighs",
    "Calves",
    "Hips",
  ],
  Cardio: [
    "Duration",
    "Distance",
    "Average HR",
    "Maximum HR",
    "Elevation",
    "Incline",
    "Resistance",
    "Perceived exertion",
  ],
};
export function Tracking({ kind }: { kind: string }) {
  const { db, change, notice } = useApp();
  const [metric, select] = useState(measures[kind][0]),
    [entry, set] = useState<RecordRow | null>(null),
    [activity, act] = useState("Running"),
    [muscle, mus] = useState("Quads");
  const rows = db.records
    .filter((r) => r.kind === kind)
    .sort((a, b) => a.date.localeCompare(b.date));
  const kg = db.units === "kg";
  const factor = (k: string) =>
    k === "Weight"
      ? convert(1, db.units)
      : kind === "Body Metrics" && k !== "Body fat"
        ? kg
          ? 2.54
          : 1
        : k === "Distance"
          ? kg
            ? 1.609344
            : 1
          : k === "Elevation"
            ? kg
              ? 0.3048
              : 1
            : 1;
  const unit = (k: string) =>
    k === "Weight"
      ? db.units
      : k === "Body fat" || k === "Incline"
        ? "%"
        : kind === "Body Metrics"
          ? kg
            ? "cm"
            : "in"
          : k === "Distance"
            ? kg
              ? "km"
              : "mi"
            : k === "Duration"
              ? "min"
              : k === "Sleep hours"
                ? "h"
                : k.includes("HR") && k !== "HRV"
                  ? "bpm"
                  : k === "HRV"
                    ? "ms"
                    : k === "Elevation"
                      ? kg
                        ? "m"
                        : "ft"
                      : "";
  const oneToFive = (k: string) =>
    kind === "Recovery" && !["Sleep hours", "Resting HR", "HRV"].includes(k);
  const trend = rows
    .filter((r) => r.values[metric] !== undefined)
    .map((r) => ({
      x: short(r.date),
      y: round(r.values[metric] * factor(metric)),
    }));
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>{kind}</h1>
          <p>
            {kind === "Recovery"
              ? "Sleep, effort and daily readiness."
              : kind === "Body Metrics"
                ? "Measurements and body composition over time."
                : "Distance, pace and aerobic training."}
          </p>
        </div>
        <button
          className="primary"
          onClick={() =>
            set({
              id: uid(),
              date: today(),
              kind,
              values: {},
              note: "",
              sessionId: "",
            })
          }
        >
          <Plus />
          {kind === "Recovery" ? "Check in" : "Add entry"}
        </button>
      </div>
      <article>
        <div className="pagehead">
          <h2>Trend</h2>
          <select
            aria-label="Chart metric"
            value={metric}
            onChange={(e) => select(e.target.value)}
          >
            {measures[kind].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        <Chart label={metric} unit={unit(metric)} data={trend} />
        {trend.length > 0 && (
          <p>
            Latest 7-entry average ·{" "}
            {fmt(
              trend.slice(-7).reduce((s, d) => s + d.y, 0) /
                Math.min(7, trend.length),
            )}{" "}
            {unit(metric)}
          </p>
        )}
      </article>
      {kind === "Cardio" && <CardioRecords rows={rows} />}{" "}
      {kind === "Recovery" && <RecoveryPerformance rows={rows} />}
      <article>
        <h2>Entry history</h2>
        {!rows.length && <Empty>No entries recorded.</Empty>}
        {rows
          .slice()
          .reverse()
          .map((r) => (
            <div className="listrow" key={r.id}>
              <div>
                <strong>
                  {short(r.date)}{" "}
                  {kind === "Cardio" && " · " + r.note.split("\n")[0]}
                </strong>
                <small>
                  {Object.entries(r.values)
                    .map(
                      ([k, v]) => k + " " + fmt(v * factor(k)) + " " + unit(k),
                    )
                    .join(" · ")}
                </small>
                {kind === "Recovery" && readiness(r) !== null && (
                  <small>Readiness estimate · {readiness(r)}/100</small>
                )}
                {kind === "Body Metrics" &&
                r.values.Weight &&
                r.values["Body fat"] !== undefined ? (
                  <small>
                    Estimated fat mass{" "}
                    {fmt(
                      convert(
                        (r.values.Weight * r.values["Body fat"]) / 100,
                        db.units,
                      ),
                    )}{" "}
                    {db.units} · Estimated lean mass{" "}
                    {fmt(
                      convert(
                        r.values.Weight * (1 - r.values["Body fat"] / 100),
                        db.units,
                      ),
                    )}{" "}
                    {db.units}
                  </small>
                ) : null}
                {kind === "Cardio" &&
                  r.values.Distance > 0 &&
                  r.values.Duration > 0 && (
                    <small>
                      {fmt(
                        r.values.Duration /
                          (r.values.Distance * factor("Distance")),
                      )}{" "}
                      min/{unit("Distance")} ·{" "}
                      {fmt(
                        (r.values.Distance * factor("Distance") * 60) /
                          r.values.Duration,
                      )}{" "}
                      {unit("Distance")}/h
                    </small>
                  )}
                {r.note && <small>{r.note}</small>}
              </div>
              <button
                onClick={() => {
                  if (confirm("Delete this entry?"))
                    change(
                      (b) =>
                        (b.records = b.records.filter((x) => x.id !== r.id)),
                    );
                }}
              >
                Delete
              </button>
            </div>
          ))}
      </article>
      {kind === "Recovery" && (
        <p className="hint">
          Readiness averages the available energy, sleep quality, motivation,
          stress, fatigue and soreness ratings. Stress, fatigue and soreness are
          inverted. The score is a training estimate.
        </p>
      )}
      {entry && (
        <Modal
          title={
            kind === "Recovery"
              ? "Daily check-in"
              : "New " + kind.toLowerCase() + " entry"
          }
          close={() => set(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!Object.keys(entry.values).length) {
                notice("Enter at least one measurement");
                return;
              }
              const r = structuredClone(entry);
              if (kind === "Cardio") r.note = activity + "\n" + r.note;
              change((b) => b.records.push(r));
              set(null);
              notice("Entry saved");
            }}
          >
            <Field label="Date">
              <input
                type="date"
                required
                max={today()}
                value={entry.date}
                onChange={(e) => set({ ...entry, date: e.target.value })}
              />
            </Field>
            {kind === "Cardio" && (
              <>
                <Field label="Activity">
                  <input
                    list="activities"
                    required
                    value={activity}
                    onChange={(e) => act(e.target.value)}
                  />
                  <datalist id="activities">
                    {"Walking,Running,Treadmill,Cycling,Stationary bike,Rowing,Elliptical,Stair climber,Swimming"
                      .split(",")
                      .map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                  </datalist>
                </Field>
                <Field label="Associated workout">
                  <select
                    value={entry.sessionId}
                    onChange={(e) =>
                      set({ ...entry, sessionId: e.target.value })
                    }
                  >
                    <option value="">Independent session</option>
                    {[...(db.draft ? [db.draft] : []), ...db.sessions].map(
                      (s) => (
                        <option key={s.id} value={s.id}>
                          {s.date} · {s.title}
                        </option>
                      ),
                    )}
                  </select>
                </Field>
              </>
            )}
            <div className="fields">
              {measures[kind].map((k) => (
                <Field
                  key={k}
                  label={k + " " + (oneToFive(k) ? "(1–5)" : unit(k))}
                >
                  <input
                    type="number"
                    step="any"
                    min={oneToFive(k) ? 1 : 0}
                    max={
                      oneToFive(k)
                        ? 5
                        : k === "Body fat"
                          ? 100
                          : k === "Sleep hours"
                            ? 24
                            : k === "Perceived exertion"
                              ? 10
                              : 100000
                    }
                    value={
                      entry.values[k] === undefined
                        ? ""
                        : round(entry.values[k] * factor(k), 3)
                    }
                    onChange={(e) => {
                      const v = { ...entry.values };
                      if (e.target.value === "") delete v[k];
                      else
                        v[k] =
                          k === "Weight"
                            ? pounds(+e.target.value, db.units)
                            : +e.target.value / factor(k);
                      set({ ...entry, values: v });
                    }}
                  />
                </Field>
              ))}
            </div>
            {kind === "Recovery" && (
              <div className="fields">
                <Field label="Soreness location">
                  <select value={muscle} onChange={(e) => mus(e.target.value)}>
                    {[
                      "Quads",
                      "Hamstrings",
                      "Glutes",
                      "Chest",
                      "Back",
                      "Shoulders",
                      "Arms",
                      "Calves",
                      "Core",
                    ].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Local soreness (1–5)">
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={entry.values[muscle + " soreness"] ?? ""}
                    onChange={(e) => {
                      const v = { ...entry.values };
                      if (e.target.value)
                        v[muscle + " soreness"] = +e.target.value;
                      else delete v[muscle + " soreness"];
                      set({ ...entry, values: v });
                    }}
                  />
                </Field>
              </div>
            )}
            <Field label="Notes">
              <textarea
                value={entry.note}
                onChange={(e) => set({ ...entry, note: e.target.value })}
              />
            </Field>
            <button className="primary">Save entry</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
