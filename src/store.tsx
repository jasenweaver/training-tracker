import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { get, update } from "idb-keyval";
import { migrate, type DB } from "./model";
import { seed } from "./data";
import { demoDiary } from "./nutrition";
import { today } from "./model";
import { library } from "./catalog";
type Change = (fn: (db: DB) => void) => void;
type Mode = "demo" | "personal";
const Context = createContext<null | {
  db: DB;
  change: Change;
  mode: Mode;
  switchMode: (m: Mode) => void;
  notice: (s: string) => void;
}>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() =>
      localStorage.getItem("tt-mode") === "personal" ? "personal" : "demo",
    ),
    [db, setDb] = useState<DB | null>(null),
    [msg, notice] = useState(""),
    [failure, fail] = useState("");
  const ref = useRef<DB | null>(null),
    queue = useRef(Promise.resolve()),
    revision = useRef(0);
  useEffect(() => {
    let alive = true;
    const init = async () => {
      await queue.current;
      const key = "tt-" + mode;
      await update(key, (old) => {
        if (!old) return { revision: 0, data: seed(mode === "demo") };
        const stored = old.data ?? old;
        if (stored.schema === 3) return old;
        const data = migrate(stored);
        if (mode === "demo") data.diary = demoDiary(today());
        return { revision: (old.revision ?? 0) + 1, data };
      });
      const row = await get(key);
      if (alive) {
        ref.current = migrate(row.data ?? row);
        revision.current = row.revision ?? 0;
        setDb(ref.current);
      }
    };
    init().catch(() =>
      fail(
        "Could not open this training profile. Check browser storage permissions.",
      ),
    );
    return () => {
      alive = false;
    };
  }, [mode]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => notice(""), 4500);
      return () => clearTimeout(t);
    }
  }, [msg]);
  const change: Change = (fn) => {
    if (!ref.current || failure) return;
    const next = structuredClone(ref.current);
    fn(next);
    ref.current = next;
    setDb(next);
    const rev = revision.current++;
    const key = "tt-" + mode;
    queue.current = queue.current
      .then(() =>
        update(key, (row) => {
          if ((row?.revision ?? 0) !== rev) throw Error();
          return { revision: rev + 1, data: next };
        }),
      )
      .catch(() =>
        fail(
          "Storage changed in another tab or could not be saved. Reload before continuing.",
        ),
      );
  };
  const switchMode = (m: Mode) => {
    if (m === mode) return;
    localStorage.setItem("tt-mode", m);
    setDb(null);
    ref.current = null;
    setMode(m);
  };
  if (failure)
    return (
      <main>
        <h1>Storage unavailable</h1>
        <p>{failure}</p>
        <button onClick={() => location.reload()}>Reload</button>
      </main>
    );
  return db ? (
    <Context.Provider value={{ db, change, mode, switchMode, notice }}>
      {children}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </Context.Provider>
  ) : (
    <main>Opening training log…</main>
  );
}
export function useApp() {
  const v = useContext(Context);
  if (!v) throw Error();
  return v;
}
export function useExercises() {
  const { db } = useApp();
  return [...library, ...db.custom].filter(
    (e) => !db.archived.includes(e.name),
  );
}
