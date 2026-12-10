import { z } from "zod";
const name = z.string().trim().min(1).max(160);
const amount = z.number().finite().min(0).max(100000);
export const nutrients = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
] as const;
export type Nutrient = (typeof nutrients)[number];
export const labels = {
  calories: "Calories",
  protein: "Protein",
  carbs: "Carbs",
  fat: "Fat",
  fiber: "Fiber",
};
export const meals = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
const quantities = z.object({
  calories: amount,
  protein: amount.nullable(),
  carbs: amount.nullable(),
  fat: amount.nullable(),
  fiber: amount.nullable(),
});
export const food = quantities.extend({
  id: name,
  date: z.iso.date(),
  meal: z.enum(meals),
  name,
  portion: name,
  servings: amount.positive(),
});
const targets = quantities
  .partial()
  .extend({ calories: amount.nullable().optional() });
export const routine = z.object({
  id: name,
  name,
  amount: amount.positive(),
  unit: name,
  timing: z.string().max(160),
  start: z.iso.date(),
  end: z.iso.date().nullable(),
});
export const dose = z.object({
  id: name,
  routineId: name.nullable(),
  date: z.iso.date(),
  name,
  amount: amount.positive(),
  unit: name,
  status: z.enum(["Taken", "Skipped"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  note: z.string().max(500),
});
export type Food = z.infer<typeof food>;
export type Routine = z.infer<typeof routine>;
export type Dose = z.infer<typeof dose>;
export const stack = z.object({
  id: name,
  name,
  items: z
    .array(name)
    .min(1)
    .max(80)
    .refine((xs) => new Set(xs.map((x) => x.toLowerCase())).size === xs.length),
});
export type Stack = z.infer<typeof stack>;
export const diary = z
  .object({
    stacks: z.array(stack).max(200).default([]),
    foods: z.array(food),
    targets,
    plans: z.array(routine),
    doses: z.array(dose),
  })
  .superRefine((d, ctx) => {
    const ids = (xs: { id: string }[]) =>
      new Set(xs.map((x) => x.id)).size === xs.length;
    const linked = d.doses.filter((x) => x.routineId !== null);
    if (
      ![d.foods, d.plans, d.doses, d.stacks].every(ids) ||
      new Set(linked.map((x) => x.date + "|" + x.routineId)).size !==
        linked.length ||
      linked.some((x) => !d.plans.some((p) => p.id === x.routineId))
    )
      ctx.addIssue({
        code: "custom",
        message: "Duplicate diary entry or missing supplement routine",
      });
  });
export type Diary = z.infer<typeof diary>;
export function emptyDiary(): Diary {
  return { stacks: [], foods: [], targets: {}, plans: [], doses: [] };
}
export function totals(rows: Food[], k: Nutrient) {
  const entered = rows.filter((f) => f[k] !== null);
  return {
    value: entered.reduce((s, f) => s + f.servings * f[k]!, 0),
    missing: rows.length - entered.length,
  };
}
export function demoDiary(day: string): Diary {
  const d = emptyDiary();
  d.targets = { calories: 2200, protein: 140, carbs: 260, fat: 70, fiber: 28 };
  for (let i = 0; i < 7; i++) {
    const dt = new Date(day + "T12:00:00Z");
    dt.setUTCDate(dt.getUTCDate() - i);
    const date = dt.toISOString().slice(0, 10);
    d.foods.push(
      {
        id: "demo-breakfast-" + date,
        date,
        meal: "Breakfast",
        name: "Yogurt with oats and berries",
        portion: "1 bowl",
        servings: 1,
        calories: 390,
        protein: 27,
        carbs: 54,
        fat: 8,
        fiber: 7,
      },
      {
        id: "demo-lunch-" + date,
        date,
        meal: "Lunch",
        name: "Chicken and rice bowl",
        portion: "1 bowl",
        servings: i % 2 ? 1.25 : 1,
        calories: 530,
        protein: 40,
        carbs: 61,
        fat: 14,
        fiber: 5,
      },
    );
    if (i > 0)
      d.doses.push({
        id: "sample-dose-" + date,
        routineId: "sample-routine",
        date,
        name: "Protein powder",
        unit: "serving",
        amount: 1,
        status: i === 3 ? "Skipped" : "Taken",
        time: "09:00",
        note: "",
      });
  }
  d.plans.push({
    id: "sample-routine",
    name: "Protein powder",
    amount: 1,
    unit: "serving",
    timing: "With breakfast",
    start: d.foods.at(-1)!.date,
    end: null,
  });
  return d;
}
