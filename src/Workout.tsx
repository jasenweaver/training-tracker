import { customProgram } from "./data";
import { weekAt, ago } from "./model";
import { useEffect, useState } from "react";
import {
  Check,
  Plus,
  Timer,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
} from "lucide-react";
import { useApp, useExercises } from "./store";
import {
  start,
  preset,
  types,
  blankSet,
  duration,
  uid,
  type Entry,
  type Session,
  type SetLog,
} from "./model";
import {
  work,
  volume,
  convert,
  pounds,
  prior,
  recommend,
  readiness,
  sets,
} from "./domain";
import { Field, fmt, go, Modal } from "./ui";
export function Workout() {
  const { db, change, notice } = useApp(),
    all = useExercises(),
    p = db.programs.find((p) => p.id === db.active),
    s = db.draft;
  const [day, setDay] = useState(0),
    [picker, pick] = useState<number | null>(null),
    [query, search] = useState(""),
    [saveName, nameRoutine] = useState(""),
    [routine, setRoutine] = useState(false),
    [, tick] = useState(0);
  const gym = db.gyms[db.gym];
  const patch = (fn: (s: Session) => void) =>
    change((db) => {
      if (db.draft) fn(db.draft);
    });
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!s?.restEnd) return;
    const ms = s.restEnd - Date.now();
    if (ms < -2000) return;
    const t = setTimeout(
      () => {
        if (db.vibration) navigator.vibrate?.(180);
        if (db.sound)
          try {
            const a = new AudioContext(),
              o = a.createOscillator(),
              g = a.createGain();
            o.connect(g);
            g.connect(a.destination);
            g.gain.value = 0.06;
            o.start();
            o.stop(a.currentTime + 0.2);
            o.onended = () => void a.close();
          } catch {
            /* unavailable */
          }
        if (
          db.notifications &&
          "Notification" in window &&
          Notification.permission === "granted"
        )
          navigator.serviceWorker?.ready
            .then((r) => r.showNotification("Rest interval complete"))
            .catch(() => {});
        notice("Rest interval complete");
      },
      Math.max(0, ms),
    );
    return () => clearTimeout(t);
  }, [s?.restEnd, db.sound, db.vibration, db.notifications, notice]);
  if (!s)
    return (
      <section>
        <h1>Workout</h1>
        <article>
          <h2>Start a session</h2>
          <p>{p?.name || "No program selected"}</p>
          {!p && (
            <p>
              <a href="#/Programs">Choose a program</a> or log an unplanned
              workout.
            </p>
          )}
          <Field label="Workout template">
            <select
              value={p ? day : -1}
              onChange={(e) => setDay(+e.target.value)}
            >
              {p?.days.map((d, i) => (
                <option key={i} value={i}>
                  {d.title}
                </option>
              ))}
              <option value="-1">Unplanned workout</option>
            </select>
          </Field>
          <button
            className="primary"
            onClick={() =>
              change((b) => {
                b.draft = start(
                  p?.days[day] || {
                    title: "Unplanned workout",
                    day: 0,
                    items: [],
                  },
                  day < 0 ? undefined : p,
                  weekAt(db.anchor),
                );
              })
            }
          >
            Start workout
          </button>
        </article>
      </section>
    );
  const edit = (i: number, fn: (e: Entry) => void) =>
    patch((x) => fn(x.entries[i]));
  const changedSet = (i: number, j: number, fn: (a: SetLog) => void) =>
    edit(i, (e) => fn(e.sets[j]));
  const finish = () => {
    if (
      !sets(s) &&
      !s.entries.some((e) => e.sets.some((v) => v.done)) &&
      !confirm("Save a session with no completed sets?")
    )
      return;
    change((b) => {
      const finished = {
        ...s,
        elapsed: duration(s),
        runningSince: null,
        restEnd: 0,
      };
      b.sessions = [...b.sessions.filter((v) => v.id !== s.id), finished];
      b.draft = null;
    });
    go("History");
    notice("Workout saved");
  };
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>{s.title}</h1>
          <p>
            {s.program || "Unplanned session"} ·{" "}
            {Math.floor(duration(s) / 60000)} min · {sets(s)} working sets ·{" "}
            {fmt(convert(volume(s), db.units))} {db.units}
          </p>
        </div>
        <button className="primary" onClick={finish}>
          Finish workout
        </button>
      </div>
      <div className="toolbar">
        <button
          onClick={() =>
            patch((x) => {
              x.elapsed = duration(x);
              x.runningSince = x.runningSince === null ? Date.now() : null;
            })
          }
        >
          {s.runningSince ? "Pause" : "Resume"}
        </button>
        <button
          onClick={() => {
            pick(-1);
            search("");
          }}
        >
          <Plus />
          Add exercise
        </button>
        <button onClick={() => setRoutine(true)}>Save routine</button>
        <span>
          <Timer size={16} />{" "}
          {s.restEnd > Date.now()
            ? Math.ceil((s.restEnd - Date.now()) / 1000) + "s rest"
            : "Rest timer ready"}
        </span>
      </div>
      {s.entries.map((e, i) => {
        const ex = all.find((a) => a.name === e.name),
          prev = prior(
            db.sessions.filter((h) => h.id !== s.id),
            e.name,
          )[0],
          rec = recommend(
            e,
            db.sessions.filter((h) => h.id !== s.id),
            ex?.equipment === "Machine" ? gym.machine : gym.dumbbell,
            readiness(
              db.records
                .filter((r) => r.kind === "Recovery" && r.date >= ago(2))
                .sort((a, b) => b.date.localeCompare(a.date))[0],
            ),
          );
        return (
          <article key={i} className={e.skip ? "muted" : ""}>
            <div className="pagehead">
              <div>
                <h2>{e.name}</h2>
                <small>
                  {ex?.primary}
                  {ex?.secondary ? " / " + ex.secondary : ""} · {ex?.equipment}{" "}
                  · {e.count} × {e.low}–{e.high} · {e.rest}s rest
                </small>
              </div>
              <b>
                {e.skip
                  ? "Skipped"
                  : e.sets.every((s) => s.done)
                    ? "Complete"
                    : e.sets.filter((s) => s.done).length + "/" + e.sets.length}
              </b>
            </div>
            <p className="hint">
              Previous ·{" "}
              {prev
                ? work(prev)
                    .map(
                      (v) =>
                        fmt(convert(v.weight || 0, db.units)) + " × " + v.reps,
                    )
                    .join(", ")
                : "First logged session"}
            </p>
            {!e.skip && (
              <div className="loggrid">
                <b>Set</b>
                <b>{db.units}</b>
                <b>Reps / sec</b>
                <b>RIR</b>
                <b>Done</b>
                {e.sets.map((v, j) => (
                  <div className="logrow" key={j}>
                    <span>{j + 1}</span>
                    {(["weight", "reps", "rir"] as const).map((k) => (
                      <input
                        key={k}
                        aria-label={e.name + " set " + (j + 1) + " " + k}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max={k === "rir" ? 10 : 100000}
                        step="any"
                        value={
                          v[k] === null
                            ? ""
                            : k === "weight"
                              ? +convert(v[k]!, db.units).toFixed(2)
                              : v[k]!
                        }
                        onChange={(ev) => {
                          const n = ev.target.value;
                          changedSet(i, j, (a) => {
                            a[k] =
                              n === ""
                                ? null
                                : Math.min(
                                    k === "rir" ? 10 : 100000,
                                    Math.max(
                                      0,
                                      k === "weight"
                                        ? pounds(+n, db.units)
                                        : +n,
                                    ),
                                  );
                          });
                        }}
                      />
                    ))}
                    <button
                      aria-label={"Complete " + e.name + " set " + (j + 1)}
                      aria-pressed={v.done}
                      className={v.done ? "checked" : ""}
                      onClick={() => {
                        if (!v.done && !(v.reps && v.reps > 0)) {
                          notice("Enter repetitions or seconds first");
                          return;
                        }
                        patch((x) => {
                          x.entries[i].sets[j].done = !v.done;
                          x.restEnd = v.done ? 0 : Date.now() + e.rest * 1000;
                        });
                      }}
                    >
                      <Check size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() =>
                edit(i, (a) => a.sets.push(blankSet(a.sets.at(-1)?.kind)))
              }
            >
              <Plus />
              Add set
            </button>
            <details>
              <summary>Set details & exercise options</summary>
              <p>{rec.reason}</p>
              {rec.weight !== null && (
                <button
                  onClick={() =>
                    edit(i, (a) =>
                      a.sets
                        .filter((v) => !v.done)
                        .forEach((v) => (v.weight = rec.weight)),
                    )
                  }
                >
                  Use {fmt(convert(rec.weight, db.units))} {db.units}
                </button>
              )}
              <div className="fields">
                {(["low", "high", "rest", "tempo", "note"] as const).map(
                  (k) => (
                    <Field
                      key={k}
                      label={
                        {
                          low: "Minimum reps",
                          high: "Maximum reps",
                          rest: "Rest (seconds)",
                          tempo: "Tempo",
                          note: "Exercise notes",
                        }[k]
                      }
                    >
                      <input
                        value={e[k]}
                        type={k === "tempo" || k === "note" ? "text" : "number"}
                        min="0"
                        onChange={(ev) =>
                          edit(i, (a) => {
                            if (k === "tempo" || k === "note")
                              a[k] = ev.target.value;
                            else a[k] = Math.max(0, +ev.target.value);
                          })
                        }
                      />
                    </Field>
                  ),
                )}
              </div>
              {e.sets.map((v, j) => (
                <div className="toolbar" key={j}>
                  <b>Set {j + 1}</b>
                  <select
                    aria-label="Set type"
                    value={v.kind}
                    onChange={(ev) =>
                      changedSet(
                        i,
                        j,
                        (a) => (a.kind = ev.target.value as SetLog["kind"]),
                      )
                    }
                  >
                    {types.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <input
                    aria-label="Set RPE"
                    placeholder="RPE"
                    type="number"
                    min="0"
                    max="10"
                    value={v.rpe ?? ""}
                    onChange={(ev) =>
                      changedSet(
                        i,
                        j,
                        (a) =>
                          (a.rpe =
                            ev.target.value === ""
                              ? null
                              : Math.min(10, Math.max(0, +ev.target.value))),
                      )
                    }
                  />
                  <input
                    aria-label="Set note"
                    placeholder="Set notes"
                    value={v.note}
                    onChange={(ev) =>
                      changedSet(i, j, (a) => (a.note = ev.target.value))
                    }
                  />
                  <button
                    aria-label="Duplicate set"
                    onClick={() =>
                      edit(i, (a) =>
                        a.sets.splice(j + 1, 0, { ...v, done: false }),
                      )
                    }
                  >
                    <Copy />
                  </button>
                  <button
                    aria-label="Remove set"
                    onClick={() => edit(i, (a) => a.sets.splice(j, 1))}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <div className="toolbar">
                <button
                  onClick={() => {
                    pick(i);
                    search("");
                  }}
                >
                  Substitute
                </button>
                <button onClick={() => edit(i, (a) => (a.skip = !a.skip))}>
                  {e.skip ? "Include" : "Skip"} exercise
                </button>
                {[-1, 1].map((n) => (
                  <button
                    key={n}
                    disabled={!s.entries[i + n]}
                    aria-label={n < 0 ? "Move up" : "Move down"}
                    onClick={() =>
                      patch((a) => {
                        [a.entries[i], a.entries[i + n]] = [
                          a.entries[i + n],
                          a.entries[i],
                        ];
                      })
                    }
                  >
                    {n < 0 ? <ArrowUp /> : <ArrowDown />}
                  </button>
                ))}
              </div>
            </details>
          </article>
        );
      })}
      <Field label="Workout notes">
        <textarea
          value={s.note}
          onChange={(e) => patch((x) => (x.note = e.target.value))}
        />
      </Field>
      <button
        onClick={() => {
          if (confirm("Discard this open workout?"))
            change((b) => (b.draft = null));
        }}
      >
        Discard draft
      </button>
      {picker !== null && (
        <Modal
          title={picker < 0 ? "Add exercise" : "Substitute exercise"}
          close={() => pick(null)}
        >
          <input
            autoFocus
            placeholder="Search exercises"
            aria-label="Search exercises"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="picklist">
            {all
              .filter(
                (x) =>
                  gym.equipment
                    .split(",")
                    .map((a) => a.trim())
                    .includes(x.equipment) &&
                  x.name.toLowerCase().includes(query.toLowerCase()),
              )
              .map((x) => (
                <button
                  key={x.name}
                  onClick={() => {
                    patch((a) => {
                      const base = { ...preset(x.name), rest: gym.rest };
                      const made = start({
                        day: 0,
                        title: "Exercise",
                        items: [base],
                      }).entries[0];
                      if (picker < 0) a.entries.push(made);
                      else a.entries[picker] = made;
                    });
                    pick(null);
                  }}
                >
                  {x.name}
                  <small>{x.equipment}</small>
                </button>
              ))}
          </div>
        </Modal>
      )}
      {routine && (
        <Modal title="Save reusable routine" close={() => setRoutine(false)}>
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              change((b) => {
                b.programs.push({
                  ...customProgram(),
                  id: uid(),
                  name: saveName,
                  days: [
                    {
                      day: 0,
                      title: s.title,
                      items: s.entries.map((e) => ({
                        ...e,
                        count: Math.max(1, e.sets.length),
                      })),
                    },
                  ],
                  version: 1,
                });
              });
              setRoutine(false);
              notice("Routine saved to Programs");
            }}
          >
            <Field label="Routine name">
              <input
                required
                maxLength={120}
                value={saveName}
                onChange={(e) => nameRoutine(e.target.value)}
              />
            </Field>
            <button className="primary">Save routine</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
