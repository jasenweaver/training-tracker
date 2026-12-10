import { useState } from "react";
import { Star, Search } from "lucide-react";
import { useApp, useExercises } from "./store";
import { type Exercise } from "./model";
import { Field, Modal, Empty } from "./ui";
export function Exercises() {
  const { db, change, notice } = useApp(),
    all = useExercises();
  const [q, search] = useState(""),
    [f, filter] = useState<Record<string, string>>({}),
    [fav, favorite] = useState(false),
    [selected, view] = useState<Exercise | null>(null),
    [editing, edit] = useState(false);
  const keys = [
      "primary",
      "equipment",
      "level",
      "pattern",
      "category",
    ] as const,
    rows = all.filter(
      (x) =>
        (x.name + " " + x.aliases).toLowerCase().includes(q.toLowerCase()) &&
        keys.every((k) => !f[k] || x[k] === f[k]) &&
        (!fav || db.favorites.includes(x.name)),
    );
  return (
    <section>
      <div className="pagehead">
        <div>
          <h1>Exercises</h1>
          <p>{all.length} movements in your library</p>
        </div>
        <button
          className="primary"
          onClick={() => {
            view({
              name: "",
              aliases: "",
              primary: "",
              secondary: "",
              equipment: "",
              pattern: "",
              level: "Beginner",
              category: "Compound",
              instructions: "",
              cues: "",
            });
            edit(true);
          }}
        >
          Create exercise
        </button>
      </div>
      <article>
        <label className="search">
          <Search />
          <input
            aria-label="Search exercises"
            placeholder="Search names and aliases"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="toolbar">
          {keys.map((k, i) => (
            <select
              key={k}
              aria-label={k}
              value={f[k] || ""}
              onChange={(e) => filter({ ...f, [k]: e.target.value })}
            >
              <option value="">
                {
                  [
                    "All muscles",
                    "All equipment",
                    "All levels",
                    "All patterns",
                    "All categories",
                  ][i]
                }
              </option>
              {[...new Set(all.map((x) => x[k]))].sort().map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
          <button aria-pressed={fav} onClick={() => favorite(!fav)}>
            <Star />
            Favorites
          </button>
        </div>
        {rows.length === 0 && <Empty>No matching exercises.</Empty>}
        {rows.map((x) => (
          <div className="listrow" key={x.name}>
            <button
              className="textbtn"
              onClick={() => {
                view(x);
                edit(false);
              }}
            >
              {x.name}
              <small>
                {x.primary} · {x.equipment}
              </small>
            </button>
            <button
              aria-label={"Favorite " + x.name}
              aria-pressed={db.favorites.includes(x.name)}
              onClick={() =>
                change((b) => {
                  b.favorites = b.favorites.includes(x.name)
                    ? b.favorites.filter((n) => n !== x.name)
                    : [...b.favorites, x.name];
                })
              }
            >
              <Star
                fill={db.favorites.includes(x.name) ? "currentColor" : "none"}
              />
            </button>
          </div>
        ))}
      </article>
      {selected && (
        <Modal
          title={editing ? "Exercise editor" : selected.name}
          close={() => view(null)}
        >
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  !db.custom.some((x) => x.name === selected.name) &&
                  all.some((x) => x.name === selected.name)
                ) {
                  notice("Exercise name already exists");
                  return;
                }
                change((b) => {
                  b.custom = [
                    ...b.custom.filter((x) => x.name !== selected.name),
                    selected,
                  ];
                });
                view(null);
              }}
            >
              <div className="fields">
                {(Object.keys(selected) as (keyof Exercise)[]).map((k) => (
                  <Field key={k} label={k}>
                    <input
                      required={!["aliases", "secondary", "cues"].includes(k)}
                      value={selected[k]}
                      onChange={(e) =>
                        view({ ...selected, [k]: e.target.value })
                      }
                    />
                  </Field>
                ))}
              </div>
              <button className="primary">Save exercise</button>
            </form>
          ) : (
            <>
              <p>
                {selected.primary} ·{" "}
                {selected.secondary || "No secondary group listed"} ·{" "}
                {selected.equipment}
              </p>
              <h3>Execution</h3>
              <p>{selected.instructions}</p>
              <h3>Technique</h3>
              <p>{selected.cues}</p>
              <h3>Alternatives</h3>
              <p>
                {all
                  .filter(
                    (x) =>
                      x.pattern === selected.pattern &&
                      x.name !== selected.name,
                  )
                  .slice(0, 4)
                  .map((x) => x.name)
                  .join(" · ") || "None listed"}
              </p>
              {db.custom.some((x) => x.name === selected.name) && (
                <>
                  <button onClick={() => edit(true)}>Edit</button>{" "}
                  <button
                    onClick={() => {
                      change((b) => b.archived.push(selected.name));
                      view(null);
                    }}
                  >
                    Archive
                  </button>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
