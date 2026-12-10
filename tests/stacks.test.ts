import { expect, it } from "vitest";
import { seed, restoreProfile } from "../src/data";
import { demoDiary } from "../src/nutrition";
import { periodSummary, stackSuggestions } from "../src/stackAnalysis";
import { library } from "../src/catalog";
import { start } from "../src/model";
it("compares training and actual intake across inclusive dates", () => {
  const db = seed();
  db.diary = demoDiary("2026-12-09");
  const p = db.programs[0];
  for (const [date, w] of [
    ["2026-12-02", 100],
    ["2026-12-09", 110],
  ] as const) {
    const s = start(p.days[0], p);
    s.date = date;
    Object.assign(s.entries[0].sets[0], { done: true, reps: 1, weight: w });
    db.sessions.push(s);
  }
  const stack = { id: "s", name: "Training", items: ["protein powder"] };
  const s = periodSummary(
    db,
    "2026-12-02",
    "2026-12-09",
    stack,
    p.days[0].items[0].name,
  );
  expect(s.strength?.weekly).toBe(10);
  expect(s.bestLoad).toBe(110);
  expect(s.full).toBe(5);
  expect(s.items[0].unlogged).toBe(2);
  expect(s.items[0].skipped.size).toBe(1);
  expect(s.sleep).toBeNull();
  expect(
    periodSummary(
      db,
      "2026-12-02",
      "2026-12-09",
      undefined,
      "",
    ).items[0].amounts.get("serving"),
  ).toBe(5);
});
it("handles old backups and preserves named stacks in new backups", () => {
  const db = seed();
  const { stacks, ...old } = db.diary;
  expect(stacks).toEqual([]);
  expect(restoreProfile({ ...db, diary: old }).diary.stacks).toEqual([]);
  db.diary.stacks.push({ id: "s", name: "Test", items: ["Whey"] });
  expect(restoreProfile(JSON.parse(JSON.stringify(db))).diary.stacks).toEqual(
    db.diary.stacks,
  );
});
it("accounts for program demands, protein diary coverage and existing routines", () => {
  const db = seed();
  const p = db.programs[0];
  expect(
    stackSuggestions(db, "Build strength", undefined, library, "2026-12-09"),
  ).toEqual([]);
  expect(
    stackSuggestions(db, "General fitness", p, library, "2026-12-09"),
  ).toEqual([]);
  expect(
    stackSuggestions(db, "Build strength", p, library, "2026-12-09").map(
      (o) => o.name,
    ),
  ).toEqual(["Creatine monohydrate"]);
  db.diary = demoDiary("2026-12-09");
  expect(
    stackSuggestions(db, "Build muscle", p, library, "2026-12-09").find(
      (o) => o.name === "Protein powder",
    )?.existing,
  ).toEqual(["Protein powder"]);
});
