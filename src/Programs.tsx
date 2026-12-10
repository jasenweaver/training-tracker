import { useState } from "react";
import { Copy, Plus, ChevronRight, CalendarDays } from "lucide-react";
import { useApp, useExercises } from "./store";
import { type Program, program, preset, rules, today, uid } from "./model";
import { weekdays, customProgram, programGoals } from "./data";
import { Field, Modal, download, readFile } from "./ui";
export function Programs({ coach = false }: { coach?: boolean }) {
  const { db, change, notice } = useApp(),
    lib = useExercises();
  const [edit, setEdit] = useState<Program | null>(null),
    [di, select] = useState(0),
    [show, showArchived] = useState(false);
  const [goal, setGoal] = useState(""),
    [days, setDays] = useState("");
  const active = db.programs.find((p) => p.id === db.active);
  const filtered = db.programs.filter(
    (p) =>
      (show || !p.archived) &&
      (!goal || (programGoals[p.id] ?? ["Custom"]).includes(goal)) &&
      (!days || new Set(p.days.map((d) => d.day)).size === Number(days)),
  );
  function open(p: Program) {
    setEdit(structuredClone(p));
    select(0);
  }
  function patch(fn: (p: Program) => void) {
    setEdit((p) => {
      const x = structuredClone(p!);
      fn(x);
      return x;
    });
  }
  const day = edit?.days[di];
  async function importP(file?: File) {
    try {
      const p = program.parse(await readFile(file));
      if (db.programs.some((x) => x.id === p.id && x.version >= p.version)) {
        notice("This program version or a newer revision already exists");
        return;
      }
      open({ ...p, archived: false });
      notice("Review the imported program and save it");
    } catch {
      notice("Invalid program file. Your data is unchanged.");
    }
  }
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>{coach ? "Coach" : "Programs"}</h1>
          <p>
            {coach
              ? "Exchange programs and review training notes."
              : "Training schedules and reusable routines."}
          </p>
        </div>
        <button className="primary" onClick={() => open(customProgram())}>
          <Plus />
          Create program
        </button>
      </div>
      <div className="toolbar">
        <label className="file">
          Import program
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              void importP(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button onClick={() => showArchived(!show)}>
          {show ? "Hide archived" : "Show archived"}
        </button>
        {coach && <button onClick={() => window.print()}>Print summary</button>}
      </div>
      {active && (
        <article>
          <h2>
            <CalendarDays />
            Weekly schedule
          </h2>
          <div className="schedule">
            {weekdays.map((w, i) => (
              <div key={w}>
                <b>{w.slice(0, 3)}</b>
                <span>
                  {active.days
                    .filter((d) => d.day === i)
                    .map((d) => d.title)
                    .join(", ") || "Recovery"}
                </span>
              </div>
            ))}
          </div>
          <p>
            {active.name} · {active.block} · {active.weeks} weeks ·{" "}
            {active.deload}
          </p>
          {active.phases?.map((b) => (
            <div className="listrow" key={b.week + b.name}>
              <b>
                Week {b.week} · {b.name}
              </b>
              <small>{b.notes}</small>
            </div>
          ))}
          <button
            onClick={() =>
              change(
                (b) => {
                  b.active = "";
                },
                () => notice("Program selection cleared"),
              )
            }
          >
            Clear program selection
          </button>
        </article>
      )}
      <article>
        <h2>Find a program</h2>
        <p>
          {active
            ? "Filter schedules by your goal and available days."
            : "No program selected. Browse a split below or create a program from scratch."}
        </p>
        <div className="fields">
          <Field label="Training goal">
            <select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="">All goals</option>
              {[
                "Build muscle",
                "Build strength",
                "General fitness",
                "Return to training",
                "Custom",
              ].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </Field>
          <Field label="Days per week">
            <select value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="">Any schedule</option>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "day" : "days"}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </article>
      {filtered.length === 0 && (
        <p>No matching programs. Change a filter or create your own.</p>
      )}
      {filtered.map((p) => (
        <article key={p.id}>
          <div className="pagehead">
            <div>
              <small>
                {p.id === db.active
                  ? "Active program"
                  : p.archived
                    ? "Archived"
                    : "Training program"}{" "}
                · v{p.version}
              </small>
              <h2>{p.name}</h2>
              <p>
                {(programGoals[p.id] ?? ["Custom"]).join(" / ")} ·{" "}
                {p.days.length} sessions per week · {p.weeks} weeks
              </p>
            </div>
            <button onClick={() => open(p)}>
              Edit <ChevronRight />
            </button>
          </div>
          <details>
            <summary>Preview weekly split</summary>
            {p.days.map((d, i) => (
              <p key={i}>
                <strong>
                  {weekdays[d.day]} · {d.title}
                </strong>
                <br />
                {d.items.map((x) => x.name).join(", ")}
              </p>
            ))}
          </details>
          {coach && (
            <p>
              Coach notes · {p.coach || "None recorded"}
              <br />
              Athlete notes · {p.athlete || "None recorded"}
            </p>
          )}
          <div className="toolbar">
            {p.id !== db.active && !p.archived && (
              <button
                onClick={() =>
                  change(
                    (b) => {
                      b.active = p.id;
                      b.anchor = today();
                    },
                    () => notice("Program selected"),
                  )
                }
              >
                Set active
              </button>
            )}
            <button
              onClick={() =>
                open({
                  ...p,
                  name: p.name + " copy",
                  id: uid(),
                  version: 1,
                  archived: false,
                })
              }
            >
              <Copy />
              Duplicate
            </button>
            <button onClick={() => download("training-program.json", p)}>
              Export JSON
            </button>
            {p.id !== db.active && (
              <button
                onClick={() =>
                  change((b) => {
                    b.programs.find((x) => x.id === p.id)!.archived =
                      !p.archived;
                  })
                }
              >
                {p.archived ? "Restore" : "Archive"}
              </button>
            )}
          </div>
        </article>
      ))}
      {edit && (
        <Modal title="Program editor" close={() => setEdit(null)}>
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              if (
                !edit.days.length ||
                edit.days.some(
                  (d) => !d.items.length || d.items.some((x) => x.high < x.low),
                )
              ) {
                notice(
                  "Add at least one exercise per session and check rep ranges",
                );
                return;
              }
              const existing = db.programs.find((x) => x.id === edit.id),
                p = program.safeParse({
                  ...edit,
                  version: existing
                    ? Math.max(existing.version + 1, edit.version)
                    : edit.version,
                });
              if (!p.success) {
                notice("Check program names and training targets");
                return;
              }
              change((b) => {
                b.programs = [
                  ...b.programs.filter((x) => x.id !== edit.id),
                  p.data,
                ];
              });
              setEdit(null);
              setGoal("");
              setDays("");
              notice("Program saved");
            }}
          >
            <div className="fields">
              {(
                [
                  "name",
                  "weeks",
                  "block",
                  "deload",
                  "coach",
                  "athlete",
                ] as const
              ).map((k) => (
                <Field
                  key={k}
                  label={
                    {
                      name: "Program name",
                      weeks: "Duration (weeks)",
                      block: "Training block",
                      deload: "Deload plan",
                      coach: "Coach notes / instructions",
                      athlete: "Athlete notes",
                    }[k]
                  }
                >
                  <input
                    required={k === "name" || k === "weeks"}
                    type={k === "weeks" ? "number" : "text"}
                    min="1"
                    max="156"
                    value={edit[k]}
                    onChange={(e) =>
                      patch((p) => {
                        if (k === "weeks") p[k] = +e.target.value;
                        else p[k] = e.target.value;
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <details>
              <summary>Training blocks</summary>
              {(edit.phases || []).map((phase, i) => (
                <div key={i} className="fields">
                  <Field label="Begin week">
                    <input
                      type="number"
                      min="1"
                      max={edit.weeks}
                      value={phase.week}
                      onChange={(e) =>
                        patch((p) => (p.phases![i].week = +e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Block name">
                    <input
                      required
                      value={phase.name}
                      onChange={(e) =>
                        patch((p) => (p.phases![i].name = e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Block instructions">
                    <input
                      value={phase.notes}
                      onChange={(e) =>
                        patch((p) => (p.phases![i].notes = e.target.value))
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() => patch((p) => p.phases!.splice(i, 1))}
                  >
                    Remove block
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  patch((p) => {
                    p.phases ??= [];
                    p.phases.push({
                      week: Math.min(
                        p.weeks,
                        1 + Math.max(0, ...p.phases.map((b) => b.week)),
                      ),
                      name: "Training block",
                      notes: "",
                    });
                  })
                }
              >
                Add block
              </button>
            </details>
            <h3>Sessions</h3>
            <div className="toolbar">
              <select
                aria-label="Session to edit"
                value={di}
                onChange={(e) => select(+e.target.value)}
              >
                {edit.days.map((d, i) => (
                  <option key={i} value={i}>
                    {d.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  patch((p) =>
                    p.days.push({
                      day: edit.days.length % 7,
                      title: "New session",
                      items: [],
                    }),
                  );
                  select(edit.days.length);
                }}
              >
                Add session
              </button>
              {edit.days.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    patch((p) => p.days.splice(di, 1));
                    select(0);
                  }}
                >
                  Remove session
                </button>
              )}
            </div>
            {day && (
              <>
                <div className="fields">
                  <Field label="Session name">
                    <input
                      value={day.title}
                      required
                      onChange={(e) =>
                        patch((p) => (p.days[di].title = e.target.value))
                      }
                    />
                  </Field>
                  <Field label="Scheduled day">
                    <select
                      value={day.day}
                      onChange={(e) =>
                        patch((p) => (p.days[di].day = +e.target.value))
                      }
                    >
                      {weekdays.map((w, i) => (
                        <option key={w} value={i}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                {day.items.map((item, i) => (
                  <details key={i}>
                    <summary>
                      {item.name} · {item.count} × {item.low}–{item.high}
                    </summary>
                    <div className="fields">
                      {(
                        [
                          "count",
                          "low",
                          "high",
                          "rest",
                          "rir",
                          "rpe",
                          "tempo",
                          "increment",
                          "group",
                        ] as const
                      ).map((k) => (
                        <Field
                          key={k}
                          label={
                            {
                              count: "Sets",
                              low: "Rep minimum",
                              high: "Rep maximum",
                              rest: "Rest (sec)",
                              rir: "RIR",
                              rpe: "RPE",
                              tempo: "Tempo",
                              increment: "Increment (lb, 0 = gym)",
                              group: "Superset / giant set group",
                            }[k]
                          }
                        >
                          <input
                            type={
                              k === "group" || k === "tempo" ? "text" : "number"
                            }
                            min="0"
                            step="any"
                            value={item[k]}
                            onChange={(e) =>
                              patch((p) => {
                                const a = p.days[di].items[i];
                                if (k === "tempo" || k === "group")
                                  a[k] = e.target.value;
                                else a[k] = +e.target.value;
                              })
                            }
                          />
                        </Field>
                      ))}
                      <Field label="Progression">
                        <select
                          value={item.rule}
                          onChange={(e) =>
                            patch(
                              (p) =>
                                (p.days[di].items[i].rule = e.target
                                  .value as typeof item.rule),
                            )
                          }
                        >
                          {rules.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() =>
                        patch((p) => {
                          const a = p.days[di].items;
                          [a[i], a[i - 1]] = [a[i - 1], a[i]];
                        })
                      }
                    >
                      Move up
                    </button>{" "}
                    <button
                      type="button"
                      onClick={() =>
                        patch((p) => p.days[di].items.splice(i, 1))
                      }
                    >
                      Remove
                    </button>
                  </details>
                ))}
                <Field label="Add exercise">
                  <select
                    value=""
                    onChange={(e) =>
                      patch((p) =>
                        p.days[di].items.push(preset(e.target.value)),
                      )
                    }
                  >
                    <option value="">Choose exercise…</option>
                    {lib.map((x) => (
                      <option key={x.name}>{x.name}</option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            <button className="primary">Save program</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
