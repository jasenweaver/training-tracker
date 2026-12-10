import { emptyDiary } from "./nutrition";
import {
  migrate,
  type DB,
  type Program,
  type Day,
  type Plan,
  date,
  preset,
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
  const base = [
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
  const full = base[1].days;
  const strength = base[5].days;
  const easy = routine(0, "Easy core & stability", "Dead Bug|Side Plank");
  easy.items.forEach((item) => {
    item.count = 1;
    item.rir = 4;
  });
  const balance = routine(
    0,
    "Balance & control",
    "Adductor Rock-Back|Bird Dog",
  );
  balance.items.forEach((item) => {
    item.count = 1;
    item.rir = 4;
  });
  const split = (id: string, name: string, sessions: Day[], slots: number[]) =>
    template(
      id,
      name,
      sessions.map((s, i) => ({ ...s, day: slots[i] })),
    );
  return [
    ...base,
    split("push3", "Three-Day Push / Pull / Legs", ppl, [0, 2, 4]),
    split(
      "strength3",
      "Three-Day Barbell Strength",
      [
        routine(
          0,
          "Squat & press",
          "Back Squat|Barbell Bench Press|Seated Cable Row",
        ),
        routine(
          0,
          "Hinge & pull",
          "Deadlift|Standing Shoulder Press|Lat Pulldown",
        ),
        routine(
          0,
          "Squat & bench",
          "Back Squat|Barbell Bench Press|Chest-Supported Row",
        ),
      ].map((d) => ({
        ...d,
        items: d.items.map((i) => ({
          ...i,
          count: 3,
          low: 4,
          high: 6,
          rest: 180,
        })),
      })),
      [0, 2, 4],
    ),
    split(
      "base4",
      "Full Body & Stability",
      [full[0], easy, full[1], full[2]],
      [0, 1, 3, 5],
    ),
    split(
      "power5",
      "Strength & Accessories",
      [...strength, ppl[1]],
      [0, 1, 3, 4, 5],
    ),
    split(
      "fitness5",
      "Full Body & Movement",
      [full[0], easy, full[1], balance, full[2]],
      [0, 1, 2, 4, 5],
    ),
    split(
      "fitness6",
      "Upper / Lower & Movement",
      [upper[0], upper[1], easy, upper[2], upper[3], balance],
      [0, 1, 2, 3, 4, 5],
    ),
    split(
      "daily7",
      "Daily Full Body & Stability",
      [full[0], easy, full[1], balance, full[2], easy, balance],
      [0, 1, 2, 3, 4, 5, 6],
    ),
    split(
      "upper7",
      "Daily Upper / Lower & Recovery",
      [upper[0], upper[1], easy, upper[2], upper[3], balance, easy],
      [0, 1, 2, 3, 4, 5, 6],
    ),
  ];
}
export function seed(): DB {
  const db: DB = {
    schema: 4,
    diary: emptyDiary(),
    programs: programs(),
    active: "",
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
  return db;
}
export function weekStart() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return date(d);
}

export const programGoals: Record<string, string[]> = {
  return: ["Return to training"],
  beginner: ["General fitness", "Return to training"],
  upper: ["Build muscle"],
  five: ["Build muscle"],
  ppl: ["Build muscle"],
  strength: ["Build strength"],
  push3: ["Build muscle"],
  strength3: ["Build strength"],
  base4: ["General fitness", "Return to training"],
  power5: ["Build strength", "Build muscle"],
  fitness5: ["General fitness"],
  fitness6: ["General fitness", "Build muscle"],
  daily7: ["General fitness"],
  upper7: ["Build muscle"],
};
export function restoreProfile(raw: unknown): DB {
  const db = migrate(raw);
  if (raw && typeof raw === "object" && "schema" in raw && raw.schema !== 4) {
    const ids = new Set(db.programs.map((p) => p.id));
    db.programs.push(...programs().filter((p) => !ids.has(p.id)));
  }
  return db;
}
export function customProgram(): Program {
  return template(crypto.randomUUID(), "New program", [
    { day: 0, title: "Workout A", items: [] },
  ]);
}
