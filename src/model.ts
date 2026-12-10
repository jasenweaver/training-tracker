import { diary, emptyDiary } from "./nutrition";
import { z } from "zod";
export const types = [
  "Working",
  "Warm-up",
  "Top",
  "Back-off",
  "Drop",
  "Failure",
  "AMRAP",
  "Superset",
  "Giant set",
  "Rest-pause",
  "Timed",
  "Bodyweight",
  "Assisted",
  "Unilateral",
] as const;
export const rules = [
  "Double progression",
  "Linear",
  "Percentage",
  "RPE",
  "RIR",
  "Manual",
] as const;
const str = z.string().max(8000),
  val = z.number().finite().min(0).max(1000000),
  score = z.number().min(0).max(10),
  id = z.string().min(1).max(180);
const exercise = z.object({
  name: id,
  aliases: str,
  primary: id,
  secondary: str,
  equipment: id,
  pattern: id,
  level: id,
  category: id,
  instructions: str,
  cues: str,
});
export type Exercise = z.infer<typeof exercise>;
const setSchema = z.object({
  kind: z.enum(types),
  weight: val.nullable(),
  reps: val.nullable(),
  rpe: score.nullable(),
  rir: score.nullable(),
  note: str,
  done: z.boolean(),
});
export type SetLog = z.infer<typeof setSchema>;
export const plan = z.object({
  name: id,
  count: z.number().int().min(1).max(50),
  low: val,
  high: val,
  rest: val,
  rir: score,
  tempo: str,
  rpe: score,
  rule: z.enum(rules),
  increment: val,
  group: str,
});
export type Plan = z.infer<typeof plan>;
const day = z.object({
  day: z.number().int().min(0).max(6),
  title: id,
  items: z.array(plan).max(100),
});
export type Day = z.infer<typeof day>;
export const program = z.object({
  id,
  name: id,
  weeks: z.number().int().min(1).max(156),
  block: str,
  phases: z
    .array(
      z.object({
        week: z.number().int().min(1).max(156),
        name: id,
        notes: str,
      }),
    )
    .max(156)
    .optional(),
  deload: str,
  coach: str,
  athlete: str,
  version: z.number().int().positive(),
  archived: z.boolean(),
  days: z.array(day).min(1).max(30),
});
export type Program = z.infer<typeof program>;
const entry = plan.extend({
  sets: z.array(setSchema).max(100),
  note: str,
  skip: z.boolean(),
});
export type Entry = z.infer<typeof entry>;
export const session = z.object({
  id,
  title: id,
  date: z.iso.date(),
  program: str,
  programId: str,
  version: val,
  block: str,
  started: val.or(z.number().positive()),
  elapsed: z.number().nonnegative(),
  runningSince: z.number().nullable(),
  restEnd: z.number(),
  note: str,
  entries: z.array(entry).max(150),
});
export type Session = z.infer<typeof session>;
const record = z.object({
  id,
  date: z.iso.date(),
  kind: id,
  values: z.record(z.string().max(100), val),
  note: str,
  sessionId: str.default(""),
});
export type RecordRow = z.infer<typeof record>;
const gym = z.object({
  name: id,
  equipment: str,
  bar: val,
  plates: str,
  dumbbell: val,
  machine: val,
  rest: val,
});
const goal = z.object({ id, name: id, target: val, metric: id, deadline: str });
export const database = z.object({
  schema: z.literal(4),
  diary,
  programs: z.array(program),
  active: str,
  anchor: z.iso.date(),
  sessions: z.array(session),
  draft: session.nullable(),
  records: z.array(record),
  custom: z.array(exercise),
  favorites: z.array(id),
  archived: z.array(id),
  goals: z.array(goal),
  gyms: z.array(gym).min(1),
  gym: z.number().int().nonnegative(),
  units: z.enum(["lb", "kg"]),
  theme: z.enum(["light", "dark"]),
  hidden: z.array(str),
  sound: z.boolean(),
  vibration: z.boolean(),
  notifications: z.boolean(),
});
export type DB = z.infer<typeof database>;
export const uid = () => crypto.randomUUID();
export function date(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const today = () => date();
export function ago(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return date(d);
}
export function preset(name: string): Plan {
  return {
    name,
    count: 2,
    low: 8,
    high: 12,
    rest: 90,
    rir: 3,
    tempo: "Controlled",
    rpe: 7,
    rule: "Double progression",
    increment: 0,
    group: "",
  };
}
export function blankSet(kind: SetLog["kind"] = "Working"): SetLog {
  return {
    kind,
    weight: null,
    reps: null,
    rpe: null,
    rir: null,
    note: "",
    done: false,
  };
}
export function phaseAt(p: Program, week: number) {
  return (
    [...(p.phases || [])]
      .sort((a, b) => b.week - a.week)
      .find((b) => b.week <= week)?.name || p.block
  );
}
export function weekAt(anchor: string, stamp = today()) {
  return Math.max(
    1,
    1 + Math.floor((Date.parse(stamp) - Date.parse(anchor)) / 604800000),
  );
}
export function start(d: Day, p?: Program, week = 1): Session {
  return {
    id: uid(),
    title: d.title,
    date: today(),
    program: p?.name || "",
    programId: p?.id || "",
    version: p?.version || 0,
    block: p ? phaseAt(p, week) : "",
    started: Date.now(),
    elapsed: 0,
    runningSince: Date.now(),
    restEnd: 0,
    note: "",
    entries: d.items.map((item) => ({
      ...item,
      skip: false,
      note: "",
      sets: Array.from({ length: item.count }, () =>
        blankSet(
          /Plank|Hang$/.test(item.name)
            ? "Timed"
            : /Pull-Up|Push-Up/.test(item.name)
              ? "Bodyweight"
              : /Split Squat/.test(item.name)
                ? "Unilateral"
                : "Working",
        ),
      ),
    })),
  };
}
export const duration = (s: Session) =>
  s.elapsed +
  (s.runningSince === null ? 0 : Math.max(0, Date.now() - s.runningSince));
export function validate(raw: unknown) {
  const db = database.parse(raw);
  for (const rows of [db.sessions, db.programs, db.records, db.goals])
    if (new Set(rows.map((r) => r.id)).size !== rows.length)
      throw Error("Duplicate record IDs");
  if (
    db.gym >= db.gyms.length ||
    (db.active !== "" && !db.programs.some((p) => p.id === db.active))
  )
    throw Error("Invalid profile references");
  if (new Set(db.custom.map((e) => e.name)).size !== db.custom.length)
    throw Error("Duplicate custom exercise names");
  for (const r of db.records) {
    if (r.kind === "Recovery") {
      for (const key of [
        "Sleep quality",
        "Energy",
        "Soreness",
        "Fatigue",
        "Stress",
        "Motivation",
        "Workout quality",
      ]) {
        const v = r.values[key];
        if (v !== undefined && (v < 1 || v > 5))
          throw Error("Recovery rating outside scale");
      }
    }
    if (r.kind === "Body Metrics" && r.values["Body fat"] > 100)
      throw Error("Body fat percentage outside range");
  }
  for (const p of db.programs) {
    if (p.days.some((d) => d.items.some((e) => e.low > e.high)))
      throw Error("Invalid rep range");
  }
  return db;
}
export function migrate(raw: unknown) {
  if (
    raw &&
    typeof raw === "object" &&
    "schema" in raw &&
    (raw.schema === 1 || raw.schema === 2 || raw.schema === 3)
  ) {
    const db = validate({
      ...raw,
      ...(raw.schema === 1 ? { notifications: false } : {}),
      schema: 4,
      ...(raw.schema < 3 ? { diary: emptyDiary() } : {}),
    });
    if (
      db.active === "return" &&
      !db.draft &&
      !db.sessions.some(
        (s) => s.programId === "return" || s.program === "Return to Training",
      )
    )
      db.active = "";
    return db;
  }
  return validate(raw);
}
