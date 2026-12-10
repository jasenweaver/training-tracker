import type { DB, Exercise, Program } from "./model";
import { max, work, load, sets, round } from "./domain";
import { totals, type Stack } from "./nutrition";

const dayMs = 86400000;
export const dayGap = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / dayMs;
export const key = (s: string) => s.trim().toLowerCase();
export function measurements(points: { date: string; value: number }[]) {
  const ordered = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const first = ordered[0],
    last = ordered.at(-1);
  if (!first || !last) return null;
  const span = dayGap(first.date, last.date);
  return {
    first,
    last,
    delta: span ? last.value - first.value : null,
    weekly: span ? ((last.value - first.value) * 7) / span : null,
  };
}
export function periodSummary(
  db: DB,
  from: string,
  to: string,
  stack: Stack | undefined,
  lift: string,
) {
  const within = (r: { date: string }) => r.date >= from && r.date <= to;
  const days = dayGap(from, to) + 1;
  const sessions = db.sessions.filter(within),
    daily = new Map<string, number>();
  let bestLoad = 0;
  for (const s of sessions) {
    for (const e of s.entries.filter((e) => e.name === lift))
      for (const set of work(e)) {
        if (load(set) <= 0) continue;
        bestLoad = Math.max(bestLoad, set.weight!);
        const estimate = max(set.weight!, set.reps!);
        if (estimate)
          daily.set(s.date, Math.max(daily.get(s.date) ?? 0, estimate));
      }
  }
  const rows = db.records.filter(within);
  const body = (metric: string) =>
    measurements(
      rows
        .filter(
          (r) => r.kind === "Body Metrics" && r.values[metric] !== undefined,
        )
        .map((r) => ({ date: r.date, value: r.values[metric] })),
    );
  const food = db.diary.foods.filter(within);
  const foodDays = [...new Set(food.map((f) => f.date))];
  const proteinDays = foodDays.filter((d) =>
    food.filter((f) => f.date === d).every((f) => f.protein !== null),
  );
  const protein = totals(
    food.filter((f) => proteinDays.includes(f.date)),
    "protein",
  ).value;
  const sleep = rows.filter(
    (r) => r.kind === "Recovery" && r.values["Sleep hours"] !== undefined,
  );
  const doses = db.diary.doses.filter(within);
  const productNames = stack?.items ?? [
    ...new Map(doses.map((d) => [key(d.name), d.name])).values(),
  ];
  const items = productNames.map((name) => {
    const entries = doses.filter((v) => key(v.name) === key(name));
    const taken = new Set(
      entries.filter((v) => v.status === "Taken").map((v) => v.date),
    );
    const skipped = new Set(
      entries
        .filter((v) => v.status === "Skipped" && !taken.has(v.date))
        .map((v) => v.date),
    );
    const amounts = new Map<string, number>();
    for (const v of entries.filter((v) => v.status === "Taken"))
      amounts.set(v.unit, (amounts.get(v.unit) ?? 0) + v.amount);
    return {
      name,
      taken,
      skipped,
      unlogged: days - taken.size - skipped.size,
      amounts,
    };
  });
  const full = items.length
    ? [...items[0].taken].filter((d) => items.every((i) => i.taken.has(d)))
        .length
    : 0;
  return {
    days,
    items,
    full,
    other: [
      ...new Set(
        doses
          .filter(
            (v) =>
              v.status === "Taken" &&
              !items.some((i) => key(i.name) === key(v.name)),
          )
          .map((v) => v.name),
      ),
    ],
    workouts: sessions.length,
    weeklySets: round(
      (sessions.reduce((sum, s) => sum + sets(s), 0) * 7) / days,
    ),
    programs: [
      ...new Set(
        sessions.map((s) =>
          [s.program || "Unplanned", s.block].filter(Boolean).join(" / "),
        ),
      ),
    ],
    strength: measurements(
      [...daily].map(([date, value]) => ({ date, value })),
    ),
    bestLoad,
    weight: body("Weight"),
    waist: body("Waist"),
    calories: foodDays.length
      ? totals(food, "calories").value / foodDays.length
      : null,
    foodDays: foodDays.length,
    protein: proteinDays.length ? protein / proteinDays.length : null,
    proteinDays: proteinDays.length,
    sleep: sleep.length
      ? sleep.reduce((n, r) => n + r.values["Sleep hours"], 0) / sleep.length
      : null,
    sleepCount: sleep.length,
  };
}
export function stackSuggestions(
  db: DB,
  goal: string,
  program: Program | undefined,
  exercises: Exercise[],
  date: string,
) {
  const options: {
    name: string;
    reason: string;
    evidence: string;
    existing: string[];
  }[] = [];
  const active = db.diary.plans.filter(
    (p) => p.start <= date && (!p.end || date < p.end),
  );
  const liftingDays =
    program?.days.filter((d) =>
      d.items.some((i) =>
        exercises.some(
          (e) =>
            e.name === i.name && ["Compound", "Isolation"].includes(e.category),
        ),
      ),
    ).length ?? 0;
  const add = (name: string, reason: string, evidence: string, match: RegExp) =>
    options.push({
      name,
      reason,
      evidence,
      existing: active.filter((p) => match.test(p.name)).map((p) => p.name),
    });
  if (liftingDays && ["Build muscle", "Build strength"].includes(goal))
    add(
      "Creatine monohydrate",
      program!.name +
        " includes " +
        liftingDays +
        " resistance sessions per week and your goal is " +
        goal.toLowerCase() +
        ".",
      "Consistent research supports creatine for repeated high-intensity effort and strength training.",
      /creatine/i,
    );
  const rows = db.diary.foods.filter(
    (f) => dayGap(f.date, date) >= 0 && dayGap(f.date, date) < 7,
  );
  const days = [...new Set(rows.map((f) => f.date))].filter((d) =>
    rows.filter((f) => f.date === d).every((f) => f.protein !== null),
  );
  const target = db.diary.targets.protein;
  if (target && days.length >= 3 && goal && program) {
    const avg =
      totals(
        rows.filter((f) => days.includes(f.date)),
        "protein",
      ).value / days.length;
    if (avg < target)
      add(
        "Protein powder",
        "You logged " +
          round(avg) +
          " g protein per day across " +
          days.length +
          " days with protein values, below your own " +
          target +
          " g target. Check that meals were logged before considering a supplement.",
        "Protein-rich foods can meet the same need. Powder is an optional convenience for filling a dietary gap.",
        /protein|whey|casein/i,
      );
  }
  return options;
}
