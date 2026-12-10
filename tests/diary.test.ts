import { sampleProfile } from "./fixtures";
import { expect, it } from "vitest";
import { demoDiary, totals, emptyDiary, diary } from "../src/nutrition";
import { migrate } from "../src/model";
it("scales servings and distinguishes missing macro input from zero", () => {
  const f = demoDiary("2026-12-09").foods[0];
  expect(
    totals(
      [
        { ...f, servings: 1.5, protein: 20 },
        { ...f, protein: null },
      ],
      "protein",
    ),
  ).toEqual({ value: 30, missing: 1 });
});
it("upgrades an old personal backup without changing training history", () => {
  const original = sampleProfile();
  const { diary: old, ...legacy } = original;
  expect(old.foods.length).toBeGreaterThan(0);
  const updated = migrate({ ...legacy, schema: 2 });
  expect(updated.diary).toEqual(emptyDiary());
  expect(updated.sessions).toEqual(original.sessions);
  expect(migrate(JSON.parse(JSON.stringify(original)))).toEqual(original);
});
it("rejects duplicate scheduled intakes and invalid references", () => {
  const d = demoDiary("2026-12-09");
  expect(
    diary.safeParse({ ...d, doses: [...d.doses, { ...d.doses[0], id: "dup" }] })
      .success,
  ).toBe(false);
  expect(diary.safeParse({ ...d, plans: [] }).success).toBe(false);
});
