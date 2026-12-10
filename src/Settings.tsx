import { AthleteProfiles } from "./AthleteProfiles";
import { useState } from "react";
import { useApp } from "./store";
import { seed } from "./data";
import { blocks, goalValue } from "./Dashboard";
import { migrate, uid } from "./model";
import { volume, sets, records } from "./domain";
import { Field, download, csv, readFile } from "./ui";
export function Settings() {
  const { db, mode, switchMode, change, notice, activeAthlete } = useApp(),
    [goal, setGoal] = useState(""),
    [metric, setMetric] = useState("Weekly workouts"),
    [target, setTarget] = useState(""),
    [deadline, due] = useState(""),
    [gymName, name] = useState("");
  const gym = db.gyms[db.gym];
  return (
    <section>
      <h1>Settings</h1>
      <article>
        <h2>Training profile</h2>
        <p>
          {mode === "demo"
            ? "You are exploring synthetic demonstration records."
            : activeAthlete.name + " is active."}{" "}
          Each profile is stored separately in this browser.
        </p>
        <div className="toolbar">
          <button
            onClick={() => switchMode(mode === "demo" ? "personal" : "demo")}
          >
            {mode === "demo" ? "Use personal profile" : "Explore demonstration"}
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  mode === "demo"
                    ? "Reset all demonstration data?"
                    : "Reset all records and preferences for " +
                        activeAthlete.name +
                        "?",
                )
              ) {
                change((b) => Object.assign(b, seed(mode === "demo")));
                notice("Profile reset");
              }
            }}
          >
            {mode === "demo" ? "Reset demonstration" : "Delete personal data"}
          </button>
        </div>
      </article>
      <AthleteProfiles />
      <article>
        <h2>Display & workout preferences</h2>
        <div className="fields">
          <Field label="Theme">
            <select
              value={db.theme}
              onChange={(e) =>
                change((b) => (b.theme = e.target.value as typeof b.theme))
              }
            >
              <option>light</option>
              <option>dark</option>
            </select>
          </Field>
          <Field label="Weight units">
            <select
              value={db.units}
              onChange={(e) =>
                change((b) => (b.units = e.target.value as typeof b.units))
              }
            >
              <option>lb</option>
              <option>kg</option>
            </select>
          </Field>
        </div>
        {(["sound", "vibration", "notifications"] as const).map((k) => (
          <label key={k} className="check">
            <input
              type="checkbox"
              checked={db[k]}
              onChange={async (e) => {
                const enabled = e.target.checked;
                if (k === "notifications" && enabled) {
                  if (
                    !("Notification" in window) ||
                    (await Notification.requestPermission()) !== "granted"
                  ) {
                    notice(
                      "Notifications are unavailable or permission was declined",
                    );
                    return;
                  }
                }
                change((b) => (b[k] = enabled));
              }}
            />
            {k[0].toUpperCase() + k.slice(1)} after rest
          </label>
        ))}
        <details>
          <summary>Dashboard components</summary>
          {blocks.map((x) => (
            <label className="check" key={x}>
              <input
                type="checkbox"
                checked={!db.hidden.includes(x)}
                onChange={() =>
                  change(
                    (b) =>
                      (b.hidden = b.hidden.includes(x)
                        ? b.hidden.filter((v) => v !== x)
                        : [...b.hidden, x]),
                  )
                }
              />
              {x}
            </label>
          ))}
        </details>
      </article>
      <article>
        <h2>Training goals</h2>
        {db.goals.map((g) => (
          <div className="listrow" key={g.id}>
            <div>
              {g.name}
              <small>
                {goalValue(db, g.metric) ?? "—"} / {g.target} · {g.metric}{" "}
                {g.deadline && " · " + g.deadline}
              </small>
            </div>
            <button
              onClick={() =>
                change((b) => (b.goals = b.goals.filter((x) => x.id !== g.id)))
              }
            >
              Remove
            </button>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change((b) =>
              b.goals.push({
                name: goal,
                metric,
                target: +target,
                deadline,
                id: uid(),
              }),
            );
            setGoal("");
            setTarget("");
          }}
        >
          <div className="fields">
            <Field label="Goal name">
              <input
                required
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </Field>
            <Field label="Measure">
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
              >
                {[
                  "Weekly workouts",
                  "Weight",
                  "Body fat",
                  "Barbell Bench Press",
                  "Back Squat",
                  "Deadlift",
                  "Running distance",
                  "Running pace",
                  "Weekly training days",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field
              label={
                "Target " +
                (metric === "Weekly workouts"
                  ? "(sessions)"
                  : metric === "Running pace"
                    ? "(min/mi)"
                    : metric === "Weekly training days"
                      ? "(days)"
                      : metric === "Running distance"
                        ? "(mi)"
                        : metric === "Body fat"
                          ? "(%)"
                          : "(lb)")
              }
            >
              <input
                required
                type="number"
                min=".01"
                step="any"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </Field>
            <Field label="Target date (optional)">
              <input
                type="date"
                value={deadline}
                onChange={(e) => due(e.target.value)}
              />
            </Field>
          </div>
          <button>Add goal</button>
        </form>
      </article>
      <article>
        <h2>Gym profiles</h2>
        <Field label="Active gym">
          <select
            value={db.gym}
            onChange={(e) => change((b) => (b.gym = +e.target.value))}
          >
            {db.gyms.map((g, i) => (
              <option key={i} value={i}>
                {g.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="fields">
          {(
            [
              "equipment",
              "plates",
              "bar",
              "dumbbell",
              "machine",
              "rest",
            ] as const
          ).map((k) => (
            <Field
              key={k}
              label={
                {
                  equipment: "Equipment (comma-separated)",
                  plates: "Plate sizes (lb)",
                  bar: "Bar weight (lb)",
                  dumbbell: "Dumbbell increment (lb)",
                  machine: "Machine increment (lb)",
                  rest: "Default rest (seconds)",
                }[k]
              }
            >
              <input
                value={gym[k]}
                type={k === "plates" || k === "equipment" ? "text" : "number"}
                step="any"
                min="0"
                onChange={(e) =>
                  change((b) => {
                    const g = b.gyms[b.gym];
                    if (k === "plates" || k === "equipment")
                      g[k] = e.target.value;
                    else g[k] = Math.max(0.01, +e.target.value);
                  })
                }
              />
            </Field>
          ))}
        </div>
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            change((b) => {
              b.gyms.push({ ...gym, name: gymName });
              b.gym = b.gyms.length - 1;
            });
            name("");
          }}
        >
          <input
            required
            placeholder="New gym name"
            aria-label="New gym name"
            value={gymName}
            onChange={(e) => name(e.target.value)}
          />
          <button>Add gym</button>
        </form>
      </article>
      <article>
        <h2>Backups & exports</h2>
        <p>
          Training data stays on this device. Clearing browser storage removes
          it. Export a backup regularly and before changing devices.
        </p>
        <div className="toolbar">
          <button
            onClick={() =>
              download(
                "training-tracker-" +
                  (mode === "demo"
                    ? "demo"
                    : activeAthlete.name.replace(/[^a-zA-Z0-9_-]+/g, "-")) +
                  ".json",
                {
                  format: "training-tracker-backup",
                  profile: mode,
                  profileName: mode === "demo" ? "Demo" : activeAthlete.name,
                  data: db,
                },
              )
            }
          >
            Export backup
          </button>
          <label className="file">
            Restore backup
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                try {
                  const raw = await readFile(file);
                  if (
                    raw.format !== "training-tracker-backup" ||
                    raw.profile !== mode
                  )
                    throw Error();
                  const restored = migrate(raw.data);
                  if (
                    confirm(
                      "Replace all training data in " +
                        (mode === "demo" ? "Demo" : activeAthlete.name) +
                        " with " +
                        (typeof raw.profileName === "string"
                          ? raw.profileName.slice(0, 40) + "’s backup"
                          : "the selected backup") +
                        "?",
                    )
                  ) {
                    change((b) => Object.assign(b, restored));
                    notice("Backup restored");
                  }
                } catch {
                  notice(
                    "Invalid, incompatible or different-profile backup. No records changed.",
                  );
                }
              }}
            />
          </label>
          <button
            onClick={() =>
              download(
                "workout-history.csv",
                csv([
                  [
                    "Date",
                    "Session",
                    "Program",
                    "Exercise",
                    "Set type",
                    "Weight (lb)",
                    "Reps or seconds",
                    "RIR",
                    "RPE",
                    "Completed",
                    "Notes",
                  ],
                  ...db.sessions.flatMap((s) =>
                    s.entries.flatMap((e) =>
                      e.sets.map((v) => [
                        s.date,
                        s.title,
                        s.program,
                        e.name,
                        v.kind,
                        v.weight ?? "",
                        v.reps ?? "",
                        v.rir ?? "",
                        v.rpe ?? "",
                        String(v.done),
                        v.note,
                      ]),
                    ),
                  ),
                ]),
              )
            }
          >
            Workout CSV
          </button>
          <button
            onClick={() =>
              download(
                "performance-summary.csv",
                csv([
                  [
                    "Date",
                    "Workout",
                    "Working sets",
                    "Volume (lb)",
                    "Minutes",
                    "Record improvements",
                  ],
                  ...db.sessions.map((s) => [
                    s.date,
                    s.title,
                    sets(s),
                    volume(s),
                    Math.round(s.elapsed / 60000),
                    records(db.sessions).filter((x) => x.id === s.id).length,
                  ]),
                ]),
              )
            }
          >
            Summary CSV
          </button>
        </div>
      </article>
      <article>
        <h2>Install on iPhone</h2>
        <p>
          Open this site in Safari, tap Share, then Add to Home Screen and Add.
          Open it once online to cache the app. Export backups from the
          installed app if that is where you train.
        </p>
      </article>
    </section>
  );
}
