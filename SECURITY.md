# Security and privacy

The deployed bundle contains program templates and generated demonstration records. Personal workouts, backups and notes belong on the athlete's device. Never submit personal records or backup files in public issues.

React renders athlete content as text. Imports are limited to 8 MB and validated against a versioned schema. Restoring a backup requires a matching profile type and explicit confirmation. The profile update is a single IndexedDB transaction. CSV exports escape quotes and neutralize leading spreadsheet formula characters.

The service worker caches same-scope static assets. The application uses system fonts, bundled icons and local charts. There is no application login, analytics beacon or remote database. Browser storage and exported files are unencrypted. Other applications on the same web origin share the browser security boundary. The repository subpath is routing, not a separate origin.

For a suspected vulnerability, contact the repository owner privately with the affected version and a description. Redact athlete details.
