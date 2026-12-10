import { createStore, get, promisifyRequest } from "idb-keyval";
import { seed } from "./data";

export type Athlete = { id: string; name: string };
export const originalAthlete: Athlete = {
  id: "personal",
  name: "Personal profile",
};
const directory = "tt-athletes-v1";
export const profileStore = createStore("keyval-store", "keyval");
export const dataKey = (id: string) => "tt-" + id;
export async function athletes(): Promise<Athlete[]> {
  return (await get<Athlete[]>(directory, profileStore)) ?? [originalAthlete];
}
type Action =
  | { type: "create" | "rename"; id: string; name: string }
  | { type: "remove"; id: string };
export async function manageAthlete(action: Action): Promise<Athlete[]> {
  return profileStore("readwrite", async (store) => {
    const list: Athlete[] = (await promisifyRequest(store.get(directory))) ?? [
      originalAthlete,
    ];
    const exists = list.some((p) => p.id === action.id);
    if (action.type !== "create" && !exists)
      throw Error("This profile was removed. Reopen Settings.");
    let next: Athlete[];
    if (action.type === "remove") {
      if (action.id === originalAthlete.id)
        throw Error("Use Delete personal data to reset the original profile.");
      next = list.filter((p) => p.id !== action.id);
      store.delete(dataKey(action.id));
    } else {
      const name = action.name.trim();
      if (!name || name.length > 40)
        throw Error("Enter a profile name of 1–40 characters.");
      if (
        list.some(
          (p) =>
            p.id !== action.id && p.name.toLowerCase() === name.toLowerCase(),
        )
      )
        throw Error("That profile name is already in use.");
      if (action.type === "create") {
        if (exists) throw Error("Profile already exists.");
        next = [...list, { id: action.id, name }];
        store.add({ revision: 0, data: seed(false) }, dataKey(action.id));
      } else next = list.map((p) => (p.id === action.id ? { ...p, name } : p));
    }
    store.put(next, directory);
    await promisifyRequest(store.transaction);
    return next;
  });
}
