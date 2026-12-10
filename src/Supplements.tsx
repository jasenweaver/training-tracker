import { StackLibrary } from "./StackLibrary";
import { useState } from "react";
import { Plus, Check } from "lucide-react";
import { useApp } from "./store";
import { today, uid } from "./model";
import { routine, dose, type Dose, type Routine } from "./nutrition";
import { Field, Modal, Empty, fmt, short } from "./ui";
function clock() {
  const d = new Date();
  return [d.getHours(), d.getMinutes()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function Supplements() {
  const { db, change, notice } = useApp(),
    d = db.diary;
  const [day, select] = useState(today),
    [plan, editPlan] = useState<Routine | null>(null),
    [entry, edit] = useState<Dose | null>(null);
  const plans = d.plans.filter(
      (p) => p.start <= day && (!p.end || day < p.end),
    ),
    entries = d.doses.filter((v) => v.date === day);
  function make(p?: Routine, status: Dose["status"] = "Taken"): Dose {
    return {
      id: uid(),
      routineId: p?.id ?? null,
      date: day,
      name: p?.name ?? "",
      unit: p?.unit ?? "serving",
      amount: p?.amount ?? 1,
      status,
      time: clock(),
      note: "",
    };
  }
  function save(v: Dose) {
    const parsed = dose.safeParse(v);
    if (!parsed.success) {
      notice("Check the supplement name, amount and unit");
      return;
    }
    change((b) => {
      b.diary.doses = b.diary.doses.filter(
        (x) =>
          x.id !== v.id &&
          !(v.routineId && x.routineId === v.routineId && x.date === v.date),
      );
      b.diary.doses.push(parsed.data);
    });
    edit(null);
    notice("Supplement log saved");
  }
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>Supplements</h1>
          <p>Daily routine and intake history</p>
        </div>
        <button className="primary" onClick={() => edit(make())}>
          <Plus />
          Log intake
        </button>
      </div>
      <div className="toolbar">
        <Field label="Log date">
          <input
            type="date"
            max={today()}
            value={day}
            onChange={(e) => {
              if (e.target.value && e.target.value <= today())
                select(e.target.value);
            }}
          />
        </Field>
      </div>
      <article>
        <div className="pagehead">
          <h2>Daily routine</h2>
          <button
            onClick={() =>
              editPlan({
                id: uid(),
                name: "",
                amount: 1,
                unit: "serving",
                timing: "",
                start: day,
                end: null,
              })
            }
          >
            Add supplement
          </button>
        </div>
        {!plans.length && (
          <Empty>
            Add a supplement you take regularly, or log a one-time intake.
          </Empty>
        )}
        {plans.map((p) => {
          const v = entries.find((x) => x.routineId === p.id);
          return (
            <div key={p.id} className="listrow">
              <div>
                <strong>{p.name}</strong>
                <small>
                  {fmt(p.amount)} {p.unit} · {p.timing || "Daily"}
                </small>
                <small>
                  {v
                    ? v.status + (v.status === "Taken" ? " at " + v.time : "")
                    : "Pending"}
                </small>
              </div>
              <div className="diary-actions">
                {v ? (
                  <button onClick={() => edit({ ...v })}>Edit log</button>
                ) : (
                  <>
                    <button onClick={() => save(make(p))}>
                      <Check />
                      Taken
                    </button>
                    <button onClick={() => save(make(p, "Skipped"))}>
                      Skip
                    </button>
                  </>
                )}
                <button onClick={() => editPlan({ ...p })}>
                  Routine details
                </button>
              </div>
            </div>
          );
        })}
      </article>
      <article>
        <h2>Daily log</h2>
        {entries.length === 0 && <Empty>No entries for this date.</Empty>}
        {entries
          .slice()
          .sort((a, b) => a.time.localeCompare(b.time))
          .map((v) => (
            <div key={v.id} className="listrow">
              <div>
                <strong>{v.name}</strong>
                <small>
                  {v.status} · {v.time}
                  {v.status === "Taken"
                    ? " · " + fmt(v.amount) + " " + v.unit
                    : ""}
                </small>
                {v.note && <small>{v.note}</small>}
              </div>
              <button onClick={() => edit({ ...v })}>Edit</button>
            </div>
          ))}
      </article>
      <details>
        <summary>Earlier entries</summary>
        {d.doses
          .filter((v) => v.date < day)
          .sort(
            (a, b) =>
              b.date.localeCompare(a.date) || b.time.localeCompare(a.time),
          )
          .slice(0, 40)
          .map((v) => (
            <div key={v.id} className="listrow">
              <span>
                {short(v.date)} · {v.name} · {v.status}
              </span>
              <button onClick={() => select(v.date)}>View day</button>
            </div>
          ))}
      </details>
      <StackLibrary review={editPlan} />
      {plan && (
        <Modal title="Supplement routine" close={() => editPlan(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = routine.safeParse(plan);
              if (!parsed.success) {
                notice("Check the name, amount and unit");
                return;
              }
              change((b) => {
                b.diary.plans = [
                  ...b.diary.plans.filter((x) => x.id !== plan.id),
                  parsed.data,
                ];
              });
              editPlan(null);
            }}
          >
            <Field label="Supplement name">
              <input
                required
                maxLength={160}
                value={plan.name}
                onChange={(e) => editPlan({ ...plan, name: e.target.value })}
              />
            </Field>
            <div className="fields">
              <Field label="Planned amount">
                <input
                  type="number"
                  min=".001"
                  max="100000"
                  step="any"
                  required
                  value={plan.amount || ""}
                  onChange={(e) =>
                    editPlan({ ...plan, amount: +e.target.value })
                  }
                />
              </Field>
              <Field label="Unit">
                <input
                  required
                  maxLength={160}
                  placeholder="g, mg, capsule…"
                  value={plan.unit}
                  onChange={(e) => editPlan({ ...plan, unit: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Timing (optional)">
              <input
                maxLength={160}
                placeholder="e.g. With breakfast"
                value={plan.timing}
                onChange={(e) => editPlan({ ...plan, timing: e.target.value })}
              />
            </Field>
            <p>
              Daily from {short(plan.start)}. Logged intakes keep their recorded
              amounts.
            </p>
            <div className="toolbar">
              <button className="primary">Save routine</button>
              {plans.some((p) => p.id === plan.id) && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        "End this routine today? Recorded intakes will stay in history.",
                      )
                    ) {
                      change((b) => {
                        b.diary.plans.find((x) => x.id === plan.id)!.end =
                          today();
                      });
                      editPlan(null);
                    }
                  }}
                >
                  End routine today
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
      {entry && (
        <Modal title="Supplement entry" close={() => edit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(entry);
            }}
          >
            <Field label="Supplement name">
              <input
                required
                maxLength={160}
                value={entry.name}
                onChange={(e) => edit({ ...entry, name: e.target.value })}
              />
            </Field>
            <Field label="Status">
              <select
                value={entry.status}
                onChange={(e) =>
                  edit({ ...entry, status: e.target.value as Dose["status"] })
                }
              >
                <option>Taken</option>
                <option>Skipped</option>
              </select>
            </Field>
            {entry.status === "Taken" && (
              <div className="fields">
                <Field label="Actual amount">
                  <input
                    required
                    type="number"
                    min=".001"
                    max="100000"
                    step="any"
                    value={entry.amount || ""}
                    onChange={(e) =>
                      edit({ ...entry, amount: +e.target.value })
                    }
                  />
                </Field>
                <Field label="Unit">
                  <input
                    required
                    maxLength={160}
                    value={entry.unit}
                    onChange={(e) => edit({ ...entry, unit: e.target.value })}
                  />
                </Field>
              </div>
            )}
            <Field label="Time">
              <input
                type="time"
                required
                value={entry.time}
                onChange={(e) => edit({ ...entry, time: e.target.value })}
              />
            </Field>
            <Field label="Notes">
              <textarea
                maxLength={500}
                value={entry.note}
                onChange={(e) => edit({ ...entry, note: e.target.value })}
              />
            </Field>
            <div className="toolbar">
              <button className="primary">Save entry</button>
              {entries.some((x) => x.id === entry.id) && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Delete this supplement entry?")) {
                      change(
                        (b) =>
                          (b.diary.doses = b.diary.doses.filter(
                            (x) => x.id !== entry.id,
                          )),
                      );
                      edit(null);
                    }
                  }}
                >
                  Delete entry
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
