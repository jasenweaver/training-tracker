import { useState, useEffect } from "react";
import { useApp } from "./store";
import { convert, plates, warmup, max, round } from "./domain";
import { Field, fmt } from "./ui";
export function Tools() {
  const { db } = useApp(),
    g = db.gyms[db.gym],
    u = db.units;
  const [tool, choose] = useState("Plate calculator"),
    [w, setW] = useState(0),
    [bar, setBar] = useState(round(convert(g.bar, u), 2)),
    [inventory, inv] = useState(
      g.plates
        .split(",")
        .map((n) => round(convert(+n, u), 2))
        .join(", "),
    ),
    [r, reps] = useState(8),
    [p, pct] = useState(75),
    [ps, pcts] = useState("40, 60, 80"),
    [inc, step] = useState(2.5),
    [cnt, count] = useState(3),
    [dist, distance] = useState(3),
    [mins, minutes] = useState(30),
    [sec, seconds] = useState(60),
    [rounds, cycles] = useState(4),
    [end, start] = useState(0),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(t);
  }, [end]);
  const plate = plates(w, bar, inventory.split(",").map(Number));
  const num = (label: string, v: number, fn: (n: number) => void) => (
    <Field label={label}>
      <input
        type="number"
        step="any"
        min="0"
        value={v || ""}
        onChange={(e) => fn(Math.max(0, +e.target.value))}
      />
    </Field>
  );
  const options = [
    "Plate calculator",
    "Warm-up sets",
    "Estimated 1RM",
    "Percentage load",
    "RPE / RIR",
    "Training volume",
    "Pace",
    "Unit conversion",
    "Rest timer",
    "Interval timer",
  ];
  return (
    <section>
      <h1>Training Tools</h1>
      <div className="tools-layout">
        <div className="toolnav">
          {options.map((o) => (
            <button
              key={o}
              aria-pressed={tool === o}
              onClick={() => {
                choose(o);
                start(0);
              }}
            >
              {o}
            </button>
          ))}
        </div>
        <article>
          <h2>{tool}</h2>
          <div className="fields">
            {options
              .slice(0, 4)
              .concat(["Training volume", "Unit conversion"])
              .includes(tool) && num("Weight (" + u + ")", w, setW)}
            {tool === options[0] && (
              <>
                {num("Bar weight", bar, setBar)}
                <Field label="Plate sizes per side">
                  <input
                    value={inventory}
                    onChange={(e) => inv(e.target.value)}
                  />
                </Field>
              </>
            )}
            {tool === options[1] && (
              <>
                <Field label="Warm-up percentages">
                  <input value={ps} onChange={(e) => pcts(e.target.value)} />
                </Field>
                {num("Equipment increment", inc, step)}
              </>
            )}
            {[options[2], options[5]].includes(tool) &&
              num("Repetitions", r, reps)}
            {tool === options[3] && num("Percentage", p, pct)}
            {tool === options[5] && num("Sets", cnt, count)}
            {tool === options[6] && (
              <>
                {num(
                  "Distance (" + (u === "lb" ? "mi" : "km") + ")",
                  dist,
                  distance,
                )}
                {num("Minutes", mins, minutes)}
              </>
            )}
            {tool.includes("timer") && (
              <>
                {num("Interval (seconds)", sec, seconds)}
                {tool === options[9] && num("Rounds", rounds, cycles)}
              </>
            )}
          </div>
          <div className="result">
            {tool === options[0] && (
              <>
                <strong>
                  {fmt(plate.actual)} {u} loaded
                </strong>
                <div className="barbell">
                  {plate.result.map((x) => (
                    <i
                      key={x.size}
                      style={{ height: 30 + Math.min(60, x.size) }}
                    >
                      {x.count}×{x.size}
                    </i>
                  ))}
                </div>
                <p>
                  Per side ·{" "}
                  {plate.result
                    .map((x) => x.count + " × " + x.size)
                    .join(" + ") || "Empty bar"}
                </p>
                {plate.actual !== w && (
                  <small>Requested weight cannot be loaded exactly.</small>
                )}
              </>
            )}
            {tool === options[1] &&
              ps
                .split(",")
                .filter((v) => v.trim() && +v > 0 && +v <= 100)
                .map((v, i) => (
                  <p key={i}>
                    {v}% · {fmt(warmup(w, +v, inc || 1))} {u} ×{" "}
                    {i === 0 ? 8 : i === 1 ? 5 : 3}
                  </p>
                ))}
            {tool === options[2] && (
              <>
                {["Epley", "Brzycki", "Lombardi"].map((f) => (
                  <p key={f}>
                    {f} · {fmt(max(w, r, f))} {u}
                  </p>
                ))}
                <small>
                  Estimates use sets of 1–15 reps. Accuracy varies with effort
                  and exercise.
                </small>
              </>
            )}
            {tool === options[3] && (
              <strong>
                {fmt((w * p) / 100)} {u}
              </strong>
            )}
            {tool === options[4] &&
              [10, 9, 8, 7, 6].map((v) => (
                <p key={v}>
                  RPE {v} · approximately {10 - v} reps in reserve
                </p>
              ))}
            {tool === options[5] && (
              <strong>
                {fmt(w * r * cnt)} {u} total external load
              </strong>
            )}
            {tool === options[6] && (
              <strong>
                {dist ? fmt(mins / dist) : "—"} min/{u === "lb" ? "mi" : "km"}
              </strong>
            )}
            {tool === options[7] && (
              <strong>
                {fmt(u === "lb" ? w * 0.45359237 : w / 0.45359237)}{" "}
                {u === "lb" ? "kg" : "lb"}
              </strong>
            )}
            {tool.includes("timer") && (
              <>
                <strong>
                  {end ? Math.max(0, Math.ceil((end - now) / 1000)) : sec} sec
                </strong>
                {end > now && tool === options[9] && (
                  <p>
                    Round{" "}
                    {Math.max(
                      1,
                      rounds - Math.ceil((end - now) / (sec * 1000)) + 1,
                    )}{" "}
                    of {rounds} · {Math.ceil((end - now) / 1000) % sec || sec}s
                    in interval
                  </p>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    tick(Date.now());
                    start(
                      end > now
                        ? 0
                        : Date.now() +
                            sec * 1000 * (tool === options[9] ? rounds : 1),
                    );
                  }}
                >
                  {end > now ? "Stop" : "Start timer"}
                </button>
              </>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
