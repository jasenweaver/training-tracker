import { emptyDiary, demoDiary } from "./nutrition";
import {
  type DB,
  type Program,
  type Day,
  type Plan,
  date,
  preset,
  start,
  ago,
  today,
} from "./model";
export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const lists = [
  "Barbell Bench Press|Chest-Supported Row|Incline Dumbbell Press|Lat Pulldown|Dumbbell Lateral Raise|Cable Triceps Pushdown|Dumbbell Curl",
  "Leg Press|Romanian Deadlift|Leg Extension|Seated Leg Curl|Standing Calf Raise|Plank",
  "Incline Machine Press|Neutral-Grip Lat Pulldown|Machine Shoulder Press|Seated Cable Row|Cable Fly|Hammer Curl|Overhead Triceps Extension",
  "Hack Squat|Hip Thrust|Dumbbell Split Squat|Lying Leg Curl|Seated Calf Raise|Cable Crunch",
];
const build = (name: string) => {
  const p = preset(name);
  if (name === "Plank") Object.assign(p, { low: 20, high: 40 });
  return p;
};
const upper = lists.map((l, i) => ({
  day: [0, 1, 3, 4][i],
  title: ["Upper Body A", "Lower Body A", "Upper Body B", "Lower Body B"][i],
  items: l.split("|").map(build),
}));
function template(id: string, name: string, days: Day[], weeks = 8): Program {
  return {
    id,
    name,
    weeks,
    block: "Foundation",
    deload: "Review fatigue in week 4",
    coach: "",
    athlete: "",
    version: 1,
    archived: false,
    days: structuredClone(days),
  };
}
const routine = (day: number, title: string, names: string): Day => ({
  day,
  title,
  items: names.split("|").map(build),
});
export function programs() {
  const ppl = [
    routine(
      0,
      "Push",
      "Barbell Bench Press|Machine Shoulder Press|Cable Fly|Cable Triceps Pushdown",
    ),
    routine(
      1,
      "Pull",
      "Lat Pulldown|Chest-Supported Row|Hammer Curl|Face Pull",
    ),
    routine(
      2,
      "Legs",
      "Hack Squat|Romanian Deadlift|Seated Leg Curl|Standing Calf Raise",
    ),
  ];
  return [
    template("return", "Return to Training", upper, 12),
    template(
      "beginner",
      "Full Body Foundations",
      [0, 2, 4].map((d, i) =>
        routine(
          d,
          "Full Body " + ["A", "B", "C"][i],
          [
            "Leg Press|Dumbbell Bench Press|Seated Cable Row|Plank",
            "Hip Thrust|Machine Shoulder Press|Lat Pulldown|Dead Bug",
            "Hack Squat|Incline Machine Press|Chest-Supported Row|Side Plank",
          ][i],
        ),
      ),
    ),
    template("upper", "Upper / Lower Hypertrophy", upper),
    template("five", "Five-Day Hypertrophy", [
      ...upper.map((d, i) => ({ ...d, day: i })),
      routine(
        4,
        "Arms & shoulders",
        "Hammer Curl|Overhead Triceps Extension|Dumbbell Lateral Raise|Face Pull",
      ),
    ]),
    template("ppl", "Push / Pull / Legs", [
      ...ppl,
      ...ppl.map((d) => ({ ...d, day: d.day + 3 })),
    ]),
    template(
      "strength",
      "Four-Day Strength",
      upper.map((d, i) => ({
        ...d,
        items: [
          build(
            [
              "Barbell Bench Press",
              "Back Squat",
              "Standing Shoulder Press",
              "Deadlift",
            ][i],
          ),
          ...d.items.slice(1, 4),
        ].map((p: Plan) => ({ ...p, count: 3, low: 4, high: 6, rest: 180 })),
      })),
    ),
  ];
}
export function seed(demo = false): DB {
  const db: DB = {
    schema: 3,
    diary: demo ? demoDiary(today()) : emptyDiary(),
    programs: programs(),
    active: "return",
    anchor: today(),
    sessions: [],
    draft: null,
    records: [],
    custom: [],
    favorites: [],
    archived: [],
    goals: [],
    gyms: [
      {
        name: "Main gym",
        equipment:
          "Barbell, Dumbbell, Machine, Cable, Bodyweight, Band, Kettlebell, Mixed",
        bar: 45,
        plates: "45, 25, 10, 5, 2.5",
        dumbbell: 5,
        machine: 5,
        rest: 90,
      },
    ],
    gym: 0,
    units: "lb",
    theme: "light",
    hidden: [],
    sound: false,
    vibration: true,
    notifications: false,
  };
  db.programs[0].phases = [
    {
      week: 1,
      name: "Re-entry",
      notes: "Use two working sets and leave three to four reps in reserve.",
    },
    {
      week: 3,
      name: "Build consistency",
      notes:
        "Review completed sets, rep quality and recovery before adding load.",
    },
    {
      week: 9,
      name: "Consolidation",
      notes: "Review stalled lifts and consider a lighter week if needed.",
    },
  ];
  if (!demo) return db;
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
export function weekStart() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return date(d);
}
