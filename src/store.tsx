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
import {
  athletes,
  originalAthlete,
  manageAthlete,
  dataKey,
  type Athlete,
} from "./profiles";
type Change = (fn: (db: DB) => void) => void;
type Mode = "demo" | "personal";
const Context = createContext<null | {
  db: DB;
  change: Change;
  mode: Mode;
  switchMode: (m: Mode) => void;
  notice: (s: string) => void;
  profiles: Athlete[];
  activeAthlete: Athlete;
  useProfile: (id: string) => void;
  manageProfile: (action: Parameters<typeof manageAthlete>[0]) => Promise<void>;
}>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() =>
      localStorage.getItem("tt-mode") === "personal" ? "personal" : "demo",
    ),
    [athleteId, setAthleteId] = useState(
      () => localStorage.getItem("tt-personal-id") || originalAthlete.id,
    ),
    [profiles, setProfiles] = useState<Athlete[]>([originalAthlete]),
    [db, setDb] = useState<DB | null>(null),
    [msg, notice] = useState(""),
    [failure, fail] = useState("");
  const ref = useRef<DB | null>(null),
    queue = useRef(Promise.resolve()),
    revision = useRef(0);
  const key = dataKey(mode === "demo" ? "demo" : athleteId);
  const loadedKey = useRef("");
  const activeAthlete =
    profiles.find((p) => p.id === athleteId) ?? originalAthlete;
  useEffect(() => {
    let alive = true;
    const init = async () => {
      await queue.current;
      const list = await athletes();
      if (!alive) return;
      setProfiles(list);
      if (!list.some((p) => p.id === athleteId)) {
        localStorage.setItem("tt-personal-id", originalAthlete.id);
        setAthleteId(originalAthlete.id);
        return;
      }

      await update(key, (old) => {
        if (!old) {
          if (mode === "personal" && athleteId !== originalAthlete.id)
            throw Error("Profile unavailable");
          return { revision: 0, data: seed(mode === "demo") };
        }
        const stored = old.data ?? old;
        if (stored.schema === 3) return old;
        const data = migrate(stored);
        if (mode === "demo") data.diary = demoDiary(today());
        return { revision: (old.revision ?? 0) + 1, data };
      });
      const row = await get(key);
      if (alive) {
        loadedKey.current = key;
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
  }, [mode, athleteId, key]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => notice(""), 4500);
      return () => clearTimeout(t);
    }
  }, [msg]);
  const change: Change = (fn) => {
    if (!ref.current || failure || loadedKey.current !== key) return;
    const next = structuredClone(ref.current);
    fn(next);
    ref.current = next;
    setDb(next);
    const rev = revision.current++;

    queue.current = queue.current
      .then(() =>
        update(key, (row) => {
          if (!row || (row.revision ?? 0) !== rev) throw Error();
          return { revision: rev + 1, data: next };
        }),
      )
      .catch(() =>
        fail(
          "Storage changed in another tab or could not be saved. Reload before continuing.",
        ),
      );
  };
  function useProfile(id: string) {
    if (mode === "personal" && id === athleteId) return;
    localStorage.setItem("tt-personal-id", id);
    localStorage.setItem("tt-mode", "personal");
    ref.current = null;
    loadedKey.current = "";
    setDb(null);
    setAthleteId(id);
    setMode("personal");
  }
  async function manageProfile(action: Parameters<typeof manageAthlete>[0]) {
    await queue.current;
    const list = await manageAthlete(action);
    setProfiles(list);
    localStorage.setItem("tt-directory-change", crypto.randomUUID());
    if (action.type === "create") useProfile(action.id);
    if (action.type === "remove" && athleteId === action.id) {
      if (mode === "personal") useProfile(originalAthlete.id);
      else {
        localStorage.setItem("tt-personal-id", originalAthlete.id);
        setAthleteId(originalAthlete.id);
      }
    }
  }
  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      try {
        const list = await athletes();
        if (!mounted) return;
        setProfiles(list);
        if (!list.some((p) => p.id === athleteId)) {
          ref.current = null;
          loadedKey.current = "";
          setDb(null);
          localStorage.setItem("tt-personal-id", originalAthlete.id);
          setAthleteId(originalAthlete.id);
        }
      } catch {
        if (mounted) notice("Could not refresh the profile list.");
      }
    };
    const changed = (e: StorageEvent) => {
      if (e.key === "tt-directory-change") void refresh();
    };
    addEventListener("storage", changed);
    return () => {
      mounted = false;
      removeEventListener("storage", changed);
    };
  }, [athleteId]);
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
    <Context.Provider
      value={{
        db,
        change,
        mode,
        switchMode,
        notice,
        profiles,
        activeAthlete,
        useProfile,
        manageProfile,
      }}
    >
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
