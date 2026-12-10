import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Dumbbell,
  CalendarRange,
  LibraryBig,
  ChartNoAxesCombined,
  HeartPulse,
  Ruler,
  Utensils,
  Pill,
  Footprints,
  History as HistoryIcon,
  Calculator,
  ClipboardList,
  Settings as SettingsIcon,
  Menu,
  PanelLeft,
  ArrowRight,
  UserRound,
  Sun,
  Moon,
  CircleHelp,
} from "lucide-react";
import { Provider, useApp } from "./store";
import { AthleteProfiles } from "./AthleteProfiles";
import { StackComparison } from "./StackComparison";
import { Dashboard } from "./Dashboard";
import { Workout } from "./Workout";
import { Programs } from "./Programs";
import { Exercises } from "./Exercises";
import { Analytics, History } from "./Review";
import { Tracking } from "./Tracking";
import { Nutrition } from "./NutritionPage";
import { Supplements } from "./Supplements";
import { Tools } from "./Tools";
import { Help } from "./Help";
import { Settings } from "./Settings";
import { go, Modal } from "./ui";
import "./style.css";
const nav = [
  ["Dashboard", LayoutDashboard],
  ["Workout", Dumbbell],
  ["Programs", CalendarRange],
  ["Exercises", LibraryBig],
  ["Analytics", ChartNoAxesCombined],
  ["Recovery", HeartPulse],
  ["Body Metrics", Ruler],
  ["Cardio", Footprints],
  ["History", HistoryIcon],
  ["Nutrition", Utensils],
  ["Supplements", Pill],
  ["Training Tools", Calculator],
  ["Coach", ClipboardList],
  ["Profiles", UserRound],
  ["Settings", SettingsIcon],
  ["Help", CircleHelp],
] as const;
function path() {
  try {
    return (
      decodeURIComponent(location.hash.replace(/^#\/?/, "").split("?")[0]) ||
      "Dashboard"
    );
  } catch {
    return "Dashboard";
  }
}
function App() {
  const { db, change, activeAthlete } = useApp(),
    [route, page] = useState(path),
    [more, menu] = useState(false);
  useEffect(() => {
    const f = () => {
      page(path());
      menu(false);
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = db.theme;
    document.title = route + " · Training Tracker";
  }, [db.theme, route]);
  const links = nav.map(([n, I]) => (
    <a
      key={n}
      href={"#/" + n}
      aria-current={route === n ? "page" : undefined}
      onClick={() => menu(false)}
    >
      <I />
      {n === "Help" ? "User guide" : n}
    </a>
  ));
  const body =
    route === "Dashboard" ? (
      <Dashboard />
    ) : route === "Workout" ? (
      <Workout />
    ) : route === "Programs" || route === "Coach" ? (
      <Programs key={route} coach={route === "Coach"} />
    ) : route === "Exercises" ? (
      <Exercises />
    ) : route === "Stack-comparison" ? (
      <StackComparison />
    ) : route === "Analytics" ? (
      <Analytics />
    ) : ["Recovery", "Body Metrics", "Cardio"].includes(route) ? (
      <Tracking key={route} kind={route} />
    ) : route === "History" ? (
      <History />
    ) : route === "Nutrition" ? (
      <Nutrition />
    ) : route === "Supplements" ? (
      <Supplements />
    ) : route === "Training Tools" ? (
      <Tools />
    ) : route === "Help" ? (
      <Help />
    ) : route === "Profiles" || route === "Create-profile" ? (
      <section>
        <h1>Profiles</h1>
        <AthleteProfiles key={route} create={route === "Create-profile"} />
      </section>
    ) : route === "Settings" ? (
      <Settings />
    ) : (
      <article>
        <h1>Page unavailable</h1>
        <button onClick={() => go("Dashboard")}>Dashboard</button>
      </article>
    );
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector<HTMLElement>("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside>
        <div className="brand">
          <Dumbbell /> Training Tracker
        </div>
        <nav aria-label="Main navigation">
          {links.slice(0, 4)}
          <hr />
          {links.slice(4, 11)}
          <hr />
          {links.slice(11)}
        </nav>
        <div className="profile">
          <UserRound />
          <div>
            {activeAthlete.name}
            <small>Local workspace</small>
          </div>
        </div>
      </aside>
      <div className="shell">
        <header className="top">
          <span>
            <PanelLeft /> <i>/</i> {route}
          </span>
          <div>
            {route !== "Dashboard" && (
              <a
                className="header-help"
                href="#/Help"
                title="Help & user guide"
              >
                <CircleHelp aria-hidden="true" /> User guide
              </a>
            )}
            <button
              className="theme"
              aria-label="Toggle theme"
              onClick={() =>
                change((b) => (b.theme = b.theme === "dark" ? "light" : "dark"))
              }
            >
              {db.theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <button className="mode" onClick={() => go("Profiles")}>
              <UserRound />
              <span>{activeAthlete.name}</span>
              <ArrowRight />
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1} key={activeAthlete.id}>
          {body}
        </main>
      </div>
      <nav className="bottom" aria-label="Mobile navigation">
        {[0, 1, 2, 4].map((i) => links[i])}
        <button onClick={() => menu(true)}>
          <Menu />
          More
        </button>
      </nav>
      {more && (
        <Modal title="Navigation" close={() => menu(false)}>
          <nav className="allnav">{links}</nav>
        </Modal>
      )}
    </>
  );
}
// Consume the one-time refresh before the user opens a workout.
const openedUrl = new URL(location.href);
if (openedUrl.searchParams.has("update")) {
  openedUrl.searchParams.delete("update");
  history.replaceState(history.state, "", openedUrl);
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider>
      <App />
    </Provider>
  </React.StrictMode>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
      .then((registration) => {
        function checkUpdate() {
          if (navigator.onLine) void registration.update().catch(() => {});
        }
        checkUpdate();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") checkUpdate();
        });
      })
      .catch(() => {});
  });
