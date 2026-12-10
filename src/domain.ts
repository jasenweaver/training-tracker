import { type SetLog, type Entry, type Session, type RecordRow } from "./model";
export const convert = (n: number, unit: string) =>
  unit === "kg" ? n * 0.45359237 : n;
export const pounds = (n: number, unit: string) =>
  unit === "kg" ? n / 0.45359237 : n;
export const round = (n: number, d = 1) => Number(n.toFixed(d));
export const work = (e: Entry) =>
  e.skip ? [] : e.sets.filter((s) => s.done && s.kind !== "Warm-up");
export function load(s: SetLog) {
  if (["Timed", "Bodyweight", "Assisted"].includes(s.kind)) return 0;
  return (s.weight || 0) * (s.reps || 0) * (s.kind === "Unilateral" ? 2 : 1);
}
export const volume = (s: Session) =>
  s.entries.flatMap(work).reduce((a, b) => a + load(b), 0);
export const sets = (s: Session) => s.entries.flatMap(work).length;
export function max(w: number, r: number, f = "Epley") {
  if (w <= 0 || r < 1 || r > 15) return 0;
  if (r === 1) return w;
  if (f === "Brzycki") return (w * 36) / (37 - r);
  if (f === "Lombardi") return w * r ** 0.1;
  return w * (1 + r / 30);
}
export function readiness(r?: RecordRow) {
  const a = r?.values || {};
  const scores = [
    "Energy",
    "Sleep quality",
    "Motivation",
    "Stress",
    "Fatigue",
    "Soreness",
  ]
    .filter((k) => a[k] !== undefined)
    .map((k) =>
      ["Stress", "Fatigue", "Soreness"].includes(k) ? 6 - a[k] : a[k],
    );
  return scores.length
    ? round((scores.reduce((a, b) => a + b) / scores.length - 1) * 25, 0)
    : null;
}
export function prior(history: Session[], name: string) {
  return [...history]
    .sort((a, b) => b.date.localeCompare(a.date) || b.started - a.started)
    .flatMap((s) => s.entries)
    .filter((e) => e.name === name && work(e).length);
}
export function recommend(
  item: Entry,
  history: Session[],
  step: number,
  ready: number | null,
) {
  const prev = prior(history, item.name);
  const recent = prev[0];
  if (!recent)
    return {
      weight: null,
      reason: "No previous working sets. Choose your starting load.",
    };
  const ss = work(recent).filter((s) => s.weight !== null && load(s) > 0);
  if (!ss.length)
    return { weight: null, reason: "No previous externally loaded sets." };
  const w = Math.max(...ss.map((s) => s.weight!)),
    same = ss.filter((s) => s.weight === w),
    inc = item.increment || step;
  const base = {
    weight: w,
    reason: `Last session: ${same.map((s) => s.reps).join(" / ")} reps at the same load. Repeat the load and build reps.`,
  };
  if (item.rule === "Manual")
    return { weight: null, reason: "Manual progression selected." };
  if (ready !== null && ready < 40)
    return {
      weight: w,
      reason:
        "Latest readiness is below 40. Hold load and consider fewer sets.",
    };
  if (
    prev.length >= 2 &&
    prev
      .slice(0, 2)
      .every((e) => work(e).every((s) => (s.reps ?? 0) < item.low))
  )
    return {
      weight: Math.max(0, w - inc),
      reason:
        "Two consecutive sessions below the lower target. Consider reducing load or taking a lighter week.",
    };
  if (same.length < item.count) return base;
  const eligible = same.every(
    (s) =>
      s.reps !== null &&
      s.reps >= (item.rule === "Double progression" ? item.high : item.low) &&
      (item.rule === "RPE"
        ? s.rpe !== null && s.rpe <= item.rpe
        : s.rir !== null && s.rir >= item.rir),
  );
  if (!eligible) {
    const recentThree = prev.slice(0, 3);
    const repeated =
      recentThree.length === 3 &&
      recentThree.every(
        (e) =>
          work(e).reduce((a, v) => a + load(v), 0) ===
          work(recent).reduce((a, v) => a + load(v), 0),
      );
    return repeated
      ? {
          weight: w,
          reason:
            "Three consecutive sessions at the same volume. Review rep targets, rest and recovery before adding load.",
        }
      : base;
  }
  return {
    weight:
      item.rule === "Percentage"
        ? Math.round((w * 1.025) / inc) * inc
        : w + inc,
    reason: `All ${same.length} sets met the rep and effort targets. ${item.rule === "Percentage" ? "Add 2.5%, rounded to the gym increment." : "Try one configured increment."}`,
  };
}
export function plates(total: number, bar: number, sizes: number[]) {
  let remaining = Math.max(0, (total - bar) / 2);
  const result: { size: number; count: number }[] = [];
  for (const size of [...new Set(sizes)]
    .filter((n) => n > 0)
    .sort((a, b) => b - a)) {
    const count = Math.floor((remaining + 1e-7) / size);
    if (count) result.push({ size, count });
    remaining -= count * size;
  }
  return {
    result,
    actual: round(total < bar ? bar : total - remaining * 2, 3),
  };
}
export const warmup = (w: number, pct: number, step: number) =>
  Math.round((w * pct) / 100 / step) * step;
export function records(list: Session[]) {
  const best = new Map<string, number>();
  const results: {
    date: string;
    name: string;
    metric: string;
    value: number;
    id: string;
  }[] = [];
  for (const s of [...list].sort(
    (a, b) => a.date.localeCompare(b.date) || a.started - b.started,
  )) {
    const check = (name: string, metric: string, value: number) => {
      const k = name + "|" + metric;
      if (value > (best.get(k) || 0)) {
        best.set(k, value);
        results.push({ date: s.date, name, metric, value, id: s.id });
      }
    };
    check("Workout", "Session volume", volume(s));
    for (const e of s.entries) {
      const ss = work(e);
      check(
        e.name,
        "Exercise volume",
        ss.reduce((a, b) => a + load(b), 0),
      );
      for (const x of ss) {
        if (load(x) > 0) {
          check(e.name, "Heaviest set", x.weight!);
          check(e.name, "Estimated 1RM", max(x.weight!, x.reps!));
        }
        if (x.kind !== "Timed")
          check(
            e.name,
            "Reps at " + (x.weight ?? 0) + " lb (" + x.kind + ")",
            x.reps || 0,
          );
      }
    }
  }
  return results.reverse();
}
