# Deployment

The workflow targets the public training-tracker repository on branch main. Select GitHub Actions as the Pages source in repository Settings → Pages. A push to main or a manual workflow dispatch runs lint, strict type checking, unit/integration tests, production build and Chromium browser tests. Pull requests run the same checks without deployment.

The deployment job publishes only dist and verifies the page title, bundled script, stylesheet, manifest and service worker by HTTP. Only the deployment job receives Pages write and OIDC permissions. Inspect the workflow run and open the environment URL before treating a deployment as live.

Vite uses /training-tracker/ as its base. Manifest scope, icons and the service worker are relative to that subpath. Keep the trailing slash in the canonical URL. When rolling back, redeploy a tested commit and check data-schema compatibility first.
