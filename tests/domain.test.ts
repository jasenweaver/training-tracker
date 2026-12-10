import { sampleProfile } from "./fixtures";
import { describe, it, expect } from "vitest";
import { seed, restoreProfile } from "../src/data";
import { library } from "../src/catalog";
import { validate, migrate, start } from "../src/model";
import {
  volume,
  max,
  plates,
  warmup,
  convert,
  pounds,
  recommend,
  readiness,
  records,
  sets,
} from "../src/domain";
const db = sampleProfile(),
  s = db.sessions[0],
  e = s.entries[0];
describe("training calculations", () => {
  it("filters warmups, assisted and timed loads, and counts unilateral work per side", () => {
    const x = structuredClone(s);
    x.entries = [
      {
        ...e,
        sets: (
          [
            "Unilateral",
            "Warm-up",
            "Assisted",
            "Timed",
            "Bodyweight",
            "Working",
          ] as const
        ).map((kind) => ({
          ...e.sets[0],
          done: true,
          kind,
          weight: 20,
          reps: 5,
        })),
      },
    ];
    expect(volume(x)).toBe(300);
    expect(sets(x)).toBe(5);
  });
  it.each([
    ["Epley", 133.333333],
    ["Brzycki", 133.333333],
    ["Lombardi", 125.89254],
  ])("calculates %s", (f, n) =>
    expect(max(100, 10, String(f))).toBeCloseTo(Number(n), 3),
  );
  it("rejects unsupported rep estimates", () => expect(max(100, 22)).toBe(0));
  it("calculates balanced plates and feasible load", () => {
    expect(plates(227, 45, [45, 10, 5, 2.5])).toEqual({
      actual: 225,
      result: [{ size: 45, count: 2 }],
    });
  });
  it("rounds warmups and converts units", () => {
    expect(warmup(177, 60, 5)).toBe(105);
    expect(pounds(convert(205, "kg"), "kg")).toBeCloseTo(205);
  });
  it("keeps unknown readiness missing", () => expect(readiness()).toBeNull());
  it("uses only entered recovery items", () =>
    expect(
      readiness({ ...db.records[0], values: { Energy: 5, Stress: 1 } }),
    ).toBe(100));
  it("requires the prescribed effort before increasing", () => {
    const x = structuredClone(s);
    x.entries[0].sets.forEach((v) =>
      Object.assign(v, { rir: 4, reps: 12, weight: 100 }),
    );
    expect(recommend(e, [x], 5, null).weight).toBe(105);
    x.entries[0].sets[0].rir = null;
    expect(recommend(e, [x], 5, null).weight).toBe(100);
    expect(recommend(e, [x], 5, 20).weight).toBe(100);
  });
  it("does not invent initial loads", () =>
    expect(recommend(e, [], 5, null).weight).toBeNull());
  it("records a measured load separately from a strength estimate", () => {
    const r = records([s]);
    expect(r.some((x) => x.metric === "Heaviest set")).toBe(true);
    expect(r.some((x) => x.metric === "Estimated 1RM")).toBe(true);
  });
});
describe("profiles and snapshots", () => {
  it("contains over 150 unique catalog entries", () => {
    expect(library.length).toBeGreaterThanOrEqual(150);
    expect(new Set(library.map((e) => e.name)).size).toBe(library.length);
  });
  it("resolves every built-in template exercise", () => {
    for (const p of db.programs)
      for (const d of p.days)
        for (const e of d.items)
          expect(library.some((x) => x.name === e.name)).toBe(true);
  });
  it("starts with an empty personal log", () => {
    expect(seed().sessions.length).toBe(0);
    expect(db.sessions.length).toBeGreaterThan(40);
    expect(seed().records).toEqual([]);
  });
  it("preserves template snapshots and unique workout IDs", () => {
    const p = seed().programs[0],
      a = start(p.days[0], p),
      b = start(p.days[0], p);
    p.days[0].items[0].low = 99;
    expect(a.entries[0].low).toBe(8);
    expect(a.id).not.toBe(b.id);
  });
  it("round trips versioned profiles", () =>
    expect(validate(JSON.parse(JSON.stringify(db)))).toEqual(db));
  it("migrates version 1 and rejects unknown schema", () => {
    expect(migrate({ ...db, schema: 1 }).schema).toBe(4);
    expect(() => migrate({ ...db, schema: 50 })).toThrow();
  });
  it("rejects duplicates and broken references", () => {
    expect(() => validate({ ...db, sessions: [s, s] })).toThrow();
    expect(() => validate({ ...db, active: "unknown" })).toThrow();
  });
});

it("upgrades the unused default while preserving active training and edited programs", () => {
  const old = {
    ...seed(),
    schema: 3,
    active: "return",
    programs: seed().programs.slice(0, 6),
  };
  old.programs[0].name = "Edited routine";
  const upgraded = restoreProfile(old);
  expect(upgraded.active).toBe("");
  expect(upgraded.programs).toHaveLength(14);
  expect(upgraded.programs[0].name).toBe("Edited routine");
  expect(restoreProfile({ ...old, active: "strength" }).active).toBe(
    "strength",
  );
  expect(
    restoreProfile({
      ...old,
      sessions: [start(old.programs[0].days[0], old.programs[0])],
    }).active,
  ).toBe("return");
  expect(restoreProfile({ ...upgraded, active: "return" }).active).toBe(
    "return",
  );
});
