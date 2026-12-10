import { useState } from "react";
import { useApp, useExercises } from "./store";
import { today, uid } from "./model";
import { programGoals } from "./data";
import { key, stackSuggestions } from "./stackAnalysis";
import { stack, type Stack, type Routine } from "./nutrition";
import { Field, Modal } from "./ui";

export function StackLibrary({ review }: { review: (p: Routine) => void }) {
  const { db, change, notice } = useApp(),
    lib = useExercises(),
    d = db.diary;
  const [editor, edit] = useState<Stack | null>(null),
    [member, setMember] = useState("");
  const [programId, setProgram] = useState(db.active),
    [goal, setGoal] = useState(programGoals[db.active]?.[0] ?? "");
  const program = db.programs.find((p) => p.id === programId);
  const options = stackSuggestions(db, goal, program, lib, today());
  const names = [
    ...new Set([...d.plans, ...d.doses].map((v) => v.name)),
  ].sort();
  return (
    <>
      <article>
        <div className="pagehead">
          <h2>My stacks</h2>
          <button
            onClick={() => {
              setMember("");
              edit({ id: uid(), name: "", items: [] });
            }}
          >
            Create stack
          </button>
        </div>
        <p>
          Group the product names you log together. Compare their recorded use
          in <a href="#/Stack-comparison">Analytics → Compare stacks</a>.
        </p>
        {d.stacks.map((s) => (
          <div className="listrow" key={s.id}>
            <div>
              <strong>{s.name}</strong>
              <small>{s.items.join(", ")}</small>
            </div>
            <button
              onClick={() => {
                setMember("");
                edit(structuredClone(s));
              }}
            >
              Edit stack
            </button>
          </div>
        ))}
      </article>
      <article>
        <h2>Stack suggestions</h2>
        <p>
          Choose a goal and program to review optional additions for adult
          athletes.
        </p>
        <div className="fields">
          <Field label="Training goal">
            <select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="">Choose a goal</option>
              {[
                "Build muscle",
                "Build strength",
                "Return to training",
                "General fitness",
                "Endurance",
              ].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </Field>
          <Field label="Training program">
            <select
              value={programId}
              onChange={(e) => setProgram(e.target.value)}
            >
              <option value="">Choose a program</option>
              {db.programs
                .filter((p) => !p.archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        {goal && program && !options.length && (
          <p>
            No additional supplement suggested for this selection and diary.
          </p>
        )}
        {options.map((o) => (
          <div key={o.name}>
            <h3>{o.name}</h3>
            <p>{o.reason}</p>
            <p>{o.evidence}</p>
            {o.existing.length ? (
              <p>Already in your daily routine: {o.existing.join(", ")}</p>
            ) : (
              <button
                onClick={() =>
                  review({
                    id: uid(),
                    name: o.name,
                    amount: 0,
                    unit: "serving",
                    timing: "",
                    start: today(),
                    end: null,
                  })
                }
              >
                Review {o.name.toLowerCase()} routine
              </button>
            )}
          </div>
        ))}
        <p>
          <small>
            Check blend labels for overlapping ingredients. Review suitability
            with a clinician or pharmacist if you take medication or have a
            health condition.{" "}
            <a
              href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/"
              target="_blank"
              rel="noreferrer"
            >
              NIH evidence review
            </a>
          </small>
        </p>
      </article>
      {editor && (
        <Modal title="Stack details" close={() => edit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = stack.safeParse(editor);
              if (!parsed.success || member.trim()) {
                notice(
                  "Add each product to the stack before saving and enter a stack name.",
                );
                return;
              }
              if (
                d.stacks.some(
                  (s) => s.id !== editor.id && key(s.name) === key(editor.name),
                )
              ) {
                notice("Choose a different stack name");
                return;
              }
              if (
                d.stacks.length >= 200 &&
                !d.stacks.some((s) => s.id === editor.id)
              ) {
                notice("Stack limit reached");
                return;
              }
              change((b) => {
                b.diary.stacks = [
                  ...b.diary.stacks.filter((s) => s.id !== editor.id),
                  parsed.data,
                ];
              });
              edit(null);
              notice("Stack saved");
            }}
          >
            <Field label="Stack name">
              <input
                required
                maxLength={160}
                value={editor.name}
                onChange={(e) => edit({ ...editor, name: e.target.value })}
              />
            </Field>
            <Field label="Product name">
              <input
                list="stack-products"
                maxLength={160}
                value={member}
                onChange={(e) => setMember(e.target.value)}
              />
            </Field>
            <datalist id="stack-products">
              {names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <button
              type="button"
              disabled={
                !member.trim() ||
                editor.items.some((i) => key(i) === key(member)) ||
                editor.items.length >= 80
              }
              onClick={() => {
                edit({ ...editor, items: [...editor.items, member.trim()] });
                setMember("");
              }}
            >
              Add product
            </button>
            {editor.items.map((i) => (
              <div className="listrow" key={i}>
                {i}
                <button
                  type="button"
                  onClick={() =>
                    edit({
                      ...editor,
                      items: editor.items.filter((n) => n !== i),
                    })
                  }
                >
                  Remove {i}
                </button>
              </div>
            ))}
            <p>
              Match product names to your intake log. Saving a stack never logs
              a dose.
            </p>
            <div className="toolbar">
              <button className="primary">Save stack</button>
              {d.stacks.some((s) => s.id === editor.id) && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        "Delete this stack definition? Recorded intakes will remain.",
                      )
                    ) {
                      change((b) => {
                        b.diary.stacks = b.diary.stacks.filter(
                          (s) => s.id !== editor.id,
                        );
                      });
                      edit(null);
                    }
                  }}
                >
                  Delete stack
                </button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
