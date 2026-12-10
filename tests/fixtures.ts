import { seed } from "../src/data";
import { demoDiary } from "../src/nutrition";
import { start, ago, today } from "../src/model";
export function sampleProfile() {
  const db = seed(),
    upper = db.programs[0].days;
  db.active = "return";
  db.diary = demoDiary(today());
  db.anchor = ago(83);
  for (let age = 83; age >= 0; age--) {
    const stamp = ago(age),
      w = Math.floor((83 - age) / 7),
      day = (new Date(stamp + "T12:00").getDay() + 6) % 7,
      d = upper.find((x) => x.day === day);
    if (d && age > 0) {
      const s = start(d, db.programs[0], w + 1);
      Object.assign(s, {
        id: "sample-" + stamp,
        date: stamp,
        started: +new Date(stamp + "T09:00"),
        elapsed: (42 + (w % 6)) * 60000,
        runningSince: null,
      });
      s.entries.forEach((e, i) =>
        e.sets.forEach((v, j) =>
          Object.assign(v, {
            done: true,
            weight:
              v.kind === "Timed"
                ? null
                : Math.max(10, 100 - i * 15 + (w - (w % 2)) * 2.5),
            reps: v.kind === "Timed" ? 30 : 8 + (w % 3) + j,
            rir: 3,
            rpe: 7,
          }),
        ),
      );
      db.sessions.push(s);
    }
    if (age % 2 === 0)
      db.records.push({
        kind: "Recovery",
        date: stamp,
        id: "r" + stamp,
        sessionId: "",
        values: {
          Energy: 3 + (w % 3),
          "Sleep quality": 4,
          Soreness: 2,
          Stress: 2,
          "Sleep hours": 7 + (age % 3) / 2,
        },
        note: "",
      });
    if (day === 0)
      db.records.push({
        id: "b" + stamp,
        kind: "Body Metrics",
        date: stamp,
        sessionId: "",
        values: { Weight: 184 - w * 0.35 + Math.sin(w), Waist: 34 - w * 0.08 },
        note: "",
      });
    if (day === 5)
      db.records.push({
        kind: "Cardio",
        id: "c" + stamp,
        date: stamp,
        sessionId: "",
        values: { Duration: 32 - w * 0.2, Distance: 3 },
        note: "Running",
      });
  }
  db.goals.push({
    id: "freq",
    name: "Four sessions per week",
    metric: "Weekly workouts",
    target: 4,
    deadline: "",
  });
  return db;
}
