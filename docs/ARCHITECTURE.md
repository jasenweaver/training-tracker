# Architecture

React and strict TypeScript implement the presentation layer. Hash routes keep deep links inside the repository subpath. Vite bundles all runtime dependencies. Local CSS defines shared tokens, responsive navigation and print rules. SVG charts, original front/rear muscle diagrams and Lucide icons render offline.

The model module defines Zod schemas and session constructors. The domain module implements pure training calculations. The catalog and data modules provide exercise definitions, templates and deterministic sample measurements. Route components call a profile provider for mutations. IndexedDB stores a versioned profile aggregate and a revision number. Each update is atomic and rejects a stale writer. This simplifies backup integrity at the cost of rewriting the profile as history grows.

The build generates a service worker from the production artifact list and its content hash. The new worker waits for old clients before replacing a prior cache. No API requests are required during a session. An eventual sync adapter would need stable identities, conflict resolution, authentication and server-side authorization.
