# First-release limitations

- Data is device- and browser-specific. Browser storage eviction, site-data deletion or using private browsing can remove records. Backup files are unencrypted.
- Programs retain historical prescriptions through session snapshots. Programs support blocks with start weeks and instructions, a recurring weekly schedule and free-text deload plans. Week-specific prescriptions, rotating day schedules and historical template rollback require further development.
- Percentage progression currently uses a fixed 2.5% change. RPE and RIR rules are simple threshold checks. The return schedule maintains conservative volume until the athlete edits it. Recommendations use a check-in from the last three days and available qualifying sets.
- The plate tool treats listed sizes as available pairs with unlimited quantity and greedily selects plates. It does not optimize arbitrary nonstandard inventories or track finite pair counts.
- Muscle diagrams group major surface regions. Secondary muscle counts are estimates. Mobility and cardio entries have basic movement guidance. The library does not provide exercise videos.
- Body photographs, automated missed-session reconciliation and advanced block-to-block comparisons are outside this candidate. Measurement trend averages use the last seven observed entries.
- Background timers, audio and notifications depend on device permissions and browser scheduling. An iPhone may suspend the app. Timestamps retain elapsed time on return. Physical iPhone installation and background notification delivery require device verification.
- The demo and actual records use separate IndexedDB keys on one origin. There is no account authentication, cloud sync or remote coaching service.
