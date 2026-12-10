import { useEffect, useRef, type ReactNode } from "react";
export const go = (s: string) => {
  location.hash = "/" + s;
};
export const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 1 });
export const short = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close dialog" onClick={close}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
export function download(name: string, data: unknown) {
  const csv = name.endsWith(".csv"),
    blob = new Blob([csv ? String(data) : JSON.stringify(data, null, 2)], {
      type: csv ? "text/csv" : "application/json",
    });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@\-\t\r]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
export async function readFile(f?: File) {
  if (!f || f.size > 8e6) throw Error("Choose a JSON file smaller than 8 MB.");
  return JSON.parse(await f.text());
}
export function Chart({
  data,
  label,
  unit = "",
  bars = false,
}: {
  data: { x: string; y: number }[];
  label: string;
  unit?: string;
  bars?: boolean;
}) {
  if (!data.length)
    return (
      <Empty>
        Record a session or measurement to see {label.toLowerCase()}.
      </Empty>
    );
  const hi = Math.max(...data.map((d) => d.y)),
    lo = bars ? 0 : Math.min(...data.map((d) => d.y)) * 0.96;
  const xx = (i: number) =>
      30 + (data.length === 1 ? 0.5 : i / (data.length - 1)) * 510,
    yy = (n: number) => 115 - ((n - lo) / (hi - lo || 1)) * 92;
  const pts = data.map((d, i) => xx(i) + "," + yy(d.y)).join(" ");
  return (
    <figure>
      <svg
        viewBox="0 0 565 145"
        role="img"
        aria-label={
          label +
          " from " +
          fmt(data[0].y) +
          " to " +
          fmt(data.at(-1)!.y) +
          " " +
          unit
        }
      >
        {[0, 1, 2].map((i) => (
          <line
            key={i}
            x1="30"
            x2="550"
            y1={23 + i * 46}
            y2={23 + i * 46}
            className="gridline"
          />
        ))}
        {bars ? (
          data.map((d, i) => (
            <rect
              key={i}
              x={xx(i) - 5}
              y={yy(d.y)}
              width={Math.min(17, (490 / data.length) * 0.7)}
              height={115 - yy(d.y)}
              fill="var(--accent)"
            >
              <title>
                {d.x}: {fmt(d.y)} {unit}
              </title>
            </rect>
          ))
        ) : (
          <>
            <polygon
              points={"30,115 " + pts + " " + xx(data.length - 1) + ",115"}
              fill="var(--pale)"
            />
            <polyline
              points={pts}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {data.map((d, i) => (
              <circle
                key={i}
                cx={xx(i)}
                cy={yy(d.y)}
                r="3"
                fill="var(--accent)"
              >
                <title>
                  {d.x}: {fmt(d.y)} {unit}
                </title>
              </circle>
            ))}
          </>
        )}
        <text x="30" y="139">
          {data[0].x}
        </text>
        <text x="545" textAnchor="end" y="139">
          {data.at(-1)!.x}
        </text>
      </svg>
      <figcaption>
        {label} · Latest {fmt(data.at(-1)!.y)} {unit}
      </figcaption>
    </figure>
  );
}
