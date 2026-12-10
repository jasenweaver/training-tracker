import { MuscleTrend } from "./Insights";
import { useState } from "react";
import { useExercises } from "./store";
import { type Session, ago } from "./model";
import { work, load } from "./domain";
import { fmt } from "./ui";
const regions = [
  ["Chest", "M32 48 Q41 40 49 47 L48 60 Q38 65 31 57Z"],
  ["Shoulders", "M29 43 Q19 44 18 62 L28 60 34 46Z"],
  ["Biceps", "M20 65 L27 63 23 85 16 88Z"],
  ["Core", "M35 66 L48 67 48 99 39 94Z"],
  ["Quads", "M34 104 L48 106 45 142 37 149 31 118Z"],
  ["Calves", "M36 156 L44 153 41 183 35 187 32 173Z"],
];
const rear = [
  ["Back", "M32 48 L48 43 48 91 38 96 32 70Z"],
  ["Rear delts", "M30 43 Q19 44 18 62 L28 60 34 46Z"],
  ["Triceps", "M20 65 L27 63 23 85 16 88Z"],
  ["Glutes", "M35 96 L48 97 48 117 31 115Z"],
  ["Hamstrings", "M31 119 L48 120 43 149 36 150Z"],
  ["Calves", regions[5][1]],
];
export function MuscleMap({ sessions }: { sessions: Session[] }) {
  const lib = useExercises(),
    [group, choose] = useState("Quads"),
    [metric, set] = useState("Direct sets");
  const ss = sessions.filter((s) => s.date >= ago(6));
  const stat = (g: string) => {
    let direct = 0,
      indirect = 0,
      vol = 0;
    const dates = new Set<string>();
    for (const s of ss)
      for (const e of s.entries) {
        const ex = lib.find((x) => x.name === e.name),
          v = work(e);
        if (ex?.primary === g && v.length) {
          direct += v.length;
          vol += v.reduce((a, x) => a + load(x), 0);
          dates.add(s.date);
        } else if (ex?.secondary.split(", ").includes(g)) indirect += v.length;
      }
    return { direct, indirect, vol, freq: dates.size };
  };
  const value = (g: string) => {
    const s = stat(g);
    return metric === "Frequency"
      ? s.freq
      : metric === "Volume"
        ? s.vol
        : s.direct;
  };
  const mx = Math.max(1, ...[...regions, ...rear].map(([g]) => value(g)));
  const st = stat(group);
  return (
    <article>
      <div className="pagehead">
        <h2>Muscle activity</h2>
        <select
          aria-label="Muscle map metric"
          value={metric}
          onChange={(e) => set(e.target.value)}
        >
          {["Direct sets", "Frequency", "Volume"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <small>Last 7 days · front and rear</small>
      <div className="mapwrap">
        {[regions, rear].map((parts, side) => (
          <svg
            viewBox="0 0 100 205"
            key={side}
            role="group"
            aria-label={side ? "Rear anatomy" : "Front anatomy"}
          >
            <g fill="var(--line)">
              <ellipse cx="50" cy="22" rx="11" ry="15" />
              <path d="M42 34L58 34 60 40Q80 40 83 59L90 94 96 113 90 116 82 104 72 74 67 91 70 115 65 151 66 168 60 190 66 197 55 197 51 182 54 153 50 125 46 153 49 182 45 197 34 197 40 190 34 168 35 151 30 115 33 91 28 74 18 104 10 116 4 113 10 94 17 59Q20 40 40 40Z" />
            </g>
            {parts.map(([g, d]) => (
              <g
                key={g}
                onClick={() => choose(g)}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    choose(g);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={g + " " + metric + " " + fmt(value(g))}
                style={{
                  cursor: "pointer",
                  fill: "var(--accent)",
                  fillOpacity: 0.18 + (0.8 * value(g)) / mx,
                  stroke: g === group ? "var(--text)" : "none",
                  strokeWidth: 1.4,
                }}
              >
                <title>{g}</title>
                <path d={d} />
                <path d={d} transform="translate(100 0) scale(-1 1)" />
              </g>
            ))}
          </svg>
        ))}
        <div>
          <h3>{group}</h3>
          <p>
            {st.direct} direct sets
            <br />
            {st.indirect} secondary sets
            <br />
            {st.freq} training days
            <br />
            {fmt(st.vol)} lb external volume
          </p>
          <small>
            {lib
              .filter((x) => x.primary === group)
              .slice(0, 3)
              .map((x) => x.name)
              .join(" · ")}
          </small>
        </div>
      </div>
      <MuscleTrend sessions={sessions} group={group} />
    </article>
  );
}
