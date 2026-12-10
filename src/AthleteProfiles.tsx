import { useState } from "react";
import { useApp } from "./store";
import { originalAthlete, type Athlete } from "./profiles";
import { uid } from "./model";
import { Field, Modal } from "./ui";
export function AthleteProfiles({ create = false }: { create?: boolean }) {
  const { profiles, activeAthlete, useProfile, manageProfile } = useApp();
  const [editor, setEditor] = useState<Athlete | null>(
      create ? { id: "", name: "" } : null,
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const begin = (p: Athlete) => {
    setError("");
    setEditor({ ...p });
  };
  async function submit(action: Parameters<typeof manageProfile>[0]) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await manageProfile(action);
      if (create && action.type === "create") location.hash = "/Dashboard";
      setEditor(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the profile.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article>
      <div className="pagehead">
        <h2>Athlete profiles</h2>
        <button onClick={() => begin({ id: "", name: "" })}>
          Create profile
        </button>
      </div>
      <p>
        Choose who is training on this device. Each profile has its own
        programs, sessions, diaries and settings.
      </p>
      {profiles.map((p) => (
        <div key={p.id} className="listrow">
          <div>
            <strong>{p.name}</strong>
            {p.id === activeAthlete.id && <small>Active profile</small>}
          </div>
          <div className="diary-actions">
            {p.id !== activeAthlete.id && (
              <button onClick={() => useProfile(p.id)}>Switch profile</button>
            )}
            <button onClick={() => begin(p)}>Manage</button>
          </div>
        </div>
      ))}
      {editor && (
        <Modal
          title={editor.id ? "Manage profile" : "Create athlete profile"}
          close={() => {
            if (!busy) setEditor(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit({
                type: editor.id ? "rename" : "create",
                id: editor.id || uid(),
                name: editor.name,
              });
            }}
          >
            <Field label="Profile name">
              <input
                autoFocus
                required
                maxLength={40}
                value={editor.name}
                onChange={(e) => setEditor({ ...editor, name: e.target.value })}
              />
            </Field>
            {error && <p role="alert">{error}</p>}
            <div className="toolbar">
              <button className="primary" disabled={busy}>
                {editor.id ? "Save name" : "Create and switch"}
              </button>
              {editor.id && editor.id !== originalAthlete.id && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const stored = profiles.find((p) => p.id === editor.id);
                    if (
                      confirm(
                        "Delete " +
                          stored?.name +
                          " and all training records in this profile on this device?",
                      )
                    )
                      void submit({ type: "remove", id: editor.id });
                  }}
                >
                  Delete profile
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </article>
  );
}
