import { useState } from "react";
import { Copy, Plus } from "lucide-react";
import { useApp } from "./store";
import { today, uid } from "./model";
import { food, labels, meals, nutrients, totals, type Food } from "./nutrition";
import { Field, Modal, Empty, fmt } from "./ui";
export function Nutrition() {
  const { db, change, notice } = useApp(),
    d = db.diary;
  const [day, select] = useState(today),
    [item, edit] = useState<
      (Omit<Food, "calories"> & { calories: number | null }) | null
    >(null),
    [targets, goal] = useState<typeof d.targets | null>(null);
  const rows = d.foods.filter((f) => f.date === day);
  const recent = [
    ...new Map(
      [...d.foods]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((f) => [f.name.toLowerCase() + "|" + f.portion, f]),
    ).values(),
  ]
    .reverse()
    .slice(0, 20);
  function copy(f: Food) {
    edit({ ...f, date: day, id: uid() });
  }
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>Nutrition</h1>
          <p>Food diary and daily totals</p>
        </div>
        <button
          className="primary"
          onClick={() =>
            edit({
              id: uid(),
              date: day,
              name: "",
              portion: "1 serving",
              servings: 1,
              meal: "Breakfast",
              calories: null,
              protein: null,
              carbs: null,
              fat: null,
              fiber: null,
            })
          }
        >
          <Plus />
          Log food
        </button>
      </div>
      <div className="toolbar">
        <Field label="Diary date">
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
        <button onClick={() => goal({ ...d.targets })}>Daily targets</button>
      </div>
      <article>
        <h2>Daily totals</h2>
        <div className="diary-totals">
          {nutrients.map((k) => {
            const t = totals(rows, k);
            return (
              <div key={k}>
                <small>{labels[k]}</small>
                <strong>
                  {t.missing === rows.length && rows.length
                    ? "—"
                    : fmt(t.value)}{" "}
                  {k === "calories" ? "kcal" : "g"}
                </strong>
                {d.targets[k] != null && (
                  <small>Target {fmt(d.targets[k]!)}</small>
                )}
                {t.missing > 0 && (
                  <small>
                    {t.missing} missing {t.missing === 1 ? "entry" : "entries"}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      </article>
      {!rows.length && <Empty>No foods recorded for this date.</Empty>}
      {meals
        .filter((m) => rows.some((f) => f.meal === m))
        .map((m) => (
          <article key={m}>
            <h2>{m}</h2>
            {rows
              .filter((f) => f.meal === m)
              .map((f) => (
                <div className="listrow" key={f.id}>
                  <div>
                    <strong>{f.name}</strong>
                    <small>
                      {fmt(f.servings)} × {f.portion} ·{" "}
                      {fmt(f.calories * f.servings)} kcal
                    </small>
                  </div>
                  <div className="toolbar">
                    <button onClick={() => edit({ ...f })}>Edit</button>
                    <button
                      aria-label={"Repeat " + f.name}
                      onClick={() => copy(f)}
                    >
                      <Copy />
                    </button>
                  </div>
                </div>
              ))}
          </article>
        ))}
      <details>
        <summary>Recent diary days</summary>
        {[...new Set(d.foods.map((f) => f.date))]
          .sort()
          .reverse()
          .slice(0, 30)
          .map((date) => {
            const foods = d.foods.filter((f) => f.date === date);
            return (
              <div key={date} className="listrow">
                <div>
                  <strong>{date}</strong>
                  <small>
                    {foods.length} food entries ·{" "}
                    {fmt(totals(foods, "calories").value)} kcal
                  </small>
                </div>
                <button onClick={() => select(date)}>View day</button>
              </div>
            );
          })}
      </details>
      {item && (
        <Modal title="Food entry" close={() => edit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const result = food.safeParse(item);
              if (!result.success) {
                notice("Check the food name, portion and quantities");
                return;
              }
              change((b) => {
                b.diary.foods = [
                  ...b.diary.foods.filter((x) => x.id !== item.id),
                  result.data,
                ];
              });
              edit(null);
              notice("Food saved");
            }}
          >
            {recent.length > 0 && (
              <Field label="Reuse a recent food">
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const f = recent.find((x) => x.id === e.target.value);
                    if (f)
                      edit({ ...f, id: item.id, date: day, meal: item.meal });
                  }}
                >
                  <option value="">Choose a food…</option>
                  {recent.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} · {f.portion}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Food name">
              <input
                required
                maxLength={160}
                value={item.name}
                onChange={(e) => edit({ ...item, name: e.target.value })}
              />
            </Field>
            <div className="fields">
              <Field label="Meal">
                <select
                  value={item.meal}
                  onChange={(e) =>
                    edit({ ...item, meal: e.target.value as Food["meal"] })
                  }
                >
                  {meals.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <Field label="One serving">
                <input
                  required
                  maxLength={160}
                  placeholder="e.g. 100 g"
                  value={item.portion}
                  onChange={(e) => edit({ ...item, portion: e.target.value })}
                />
              </Field>
              <Field label="Servings eaten">
                <input
                  required
                  type="number"
                  min=".001"
                  max="100000"
                  step="any"
                  value={item.servings || ""}
                  onChange={(e) => edit({ ...item, servings: +e.target.value })}
                />
              </Field>
            </div>
            <h3>Nutrition per serving</h3>
            <div className="fields">
              {nutrients.map((k) => (
                <Field
                  key={k}
                  label={labels[k] + (k === "calories" ? " (kcal)" : " (g)")}
                >
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    step="any"
                    required={k === "calories"}
                    value={item[k] ?? ""}
                    onChange={(e) =>
                      edit({
                        ...item,
                        [k]: e.target.value === "" ? null : +e.target.value,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="toolbar">
              <button className="primary">Save food</button>
              {rows.some((f) => f.id === item.id) && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Delete this food entry?")) {
                      change(
                        (b) =>
                          (b.diary.foods = b.diary.foods.filter(
                            (f) => f.id !== item.id,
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
      {targets && (
        <Modal title="Daily targets" close={() => goal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change((b) => (b.diary.targets = targets));
              goal(null);
            }}
          >
            <p>Set your own daily totals. Leave any target blank to hide it.</p>
            <div className="fields">
              {nutrients.map((k) => (
                <Field
                  key={k}
                  label={labels[k] + (k === "calories" ? " (kcal)" : " (g)")}
                >
                  <input
                    type="number"
                    min="0.01"
                    max="100000"
                    step="any"
                    value={targets[k] ?? ""}
                    onChange={(e) =>
                      goal({
                        ...targets,
                        [k]: e.target.value === "" ? null : +e.target.value,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <button className="primary">Save targets</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
