# Data model

| Entity                    | Ownership and semantics                                                                                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Profile                   | Separate keys for local athletes. Contains user preferences, gym inventory, active program and program start date.                                                                                            |
| Exercise                  | Built-in catalog with stable names. Custom definitions, favorites and archive flags belong to a profile.                                                                                                     |
| Program                   | Unique ID, version number, duration, block label, deload instructions, notes and scheduled days. Each day contains a reusable ordered workout template.                                                      |
| Draft and sessions        | Drafts contain complete planned exercise snapshots plus recorded sets. Finishing writes a historical session and clears the draft atomically. Editing preserves the session ID. Repeating produces a new ID. |
| Sets                      | Type, completed flag, load, reps or duration, optional RIR, RPE and note. Missing values are null.                                                                                                           |
| Recovery, body and cardio | Dated records with optional named measurements. Cardio may reference a session.                                                                                                                              |
| Personal records          | Derived by replaying completed sets in chronological order. Edits and deletions update results immediately.                                                                                                  |
| Goals                     | Target, metric, optional deadline and ID. Progress reads from recorded measurements or sessions.                                                                                                             |

Canonical storage uses pounds, inches, miles, feet, minutes and local calendar dates. Weight and distance presentation convert at the boundary. Estimated lean mass equals weight × (1 − body fat fraction). Fat mass equals weight × body fat fraction. Readiness averages the available indicators after inverting negative ratings. It requires at least one qualifying entry.

Schema 2 adds the notification preference. The migration accepts schema 1 and applies the missing default. Unsupported schemas, duplicate session IDs and invalid active-profile references reject restoration before any write.

Schema 3 adds a diary aggregate with food entries, optional nutrient targets, supplement routines and dated intake snapshots. Each scheduled routine can have one status per day. Additional intakes are independent entries. Version 1 and 2 personal backups migrate with an empty diary. Existing demo profiles receive sample diary data during the storage upgrade.

The local athlete directory maps stable IDs to display names. The original personal key continues to own existing personal records. New athletes each own an independent versioned profile and revision counter. Creating or removing an athlete updates the directory and data in a single IndexedDB transaction. Backups cover the selected athlete only.

Schema 4 supports an empty active program and expands the template library. Migration clears the original Return to Training default when there are no associated past sessions or current draft. Other selections, edited plans, histories and drafts are preserved. The app opens personal records only.
