# Qbit Developer Docs

The portal builds the canonical public docs for Console, CLI, and AI Toolkit. Persian is served at the site root and English under `/en/`. Each product has its own Docusaurus docs instance and search index. The **Search all products** link searches the combined index for the current language.

The portal homepages link to Console at `/console/` and `/en/console/`, alongside CLI, AI Toolkit, and the external Prismode UI docs. Existing Console guides and search keep their established URLs. Persian typography uses the self-hosted Vazirmatn variable WOFF2 files from the pinned Fontsource package, distributed with the [SIL Open Font License](static/licenses/vazirmatn.txt).

## Publishing inventory

- [sources.json](sources.json) records the repositories, full commit pins, and exact public files. The staged content lives under ignored `.stage/content/`. The GitHub Actions workflow publishes only the verified build.
- [redirect-map.csv](redirect-map.csv) contains the owner-facing, per-URL migration map from all three live sitemaps and their public static assets. [legacy-routes.json](legacy-routes.json) also records the 1,070 rendered heading IDs checked at build time.
- [Cutover and rollback](CUTOVER.md) records the publication gates and owner handoff.

## Local checks and preview

Use Node.js 24 and Bun 1.4.5.

```sh
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build
bunx playwright install chromium
bun run test:browser
bun run serve
```

By default this builds for the custom-domain root. To exercise a GitHub project URL, set `DOCS_SITE_URL=https://qbit-hub.github.io` and `DOCS_BASE_PATH=/qbit-docs-portal/` for the build, preview, and browser tests. `DOCS_OUT_DIR` can select an isolated output directory. Set `DOCS_BROWSER_URL` to an already deployed base URL, ending in `/`, to exercise it directly.

## Editing canonical content

Edit content in the source repository and preview the checkout from this portal. More than one override can be supplied in the same build.

```sh
bun run build "--local=console=../qbit-console-user-docs" "--local=cli=../qbit-cli" "--local=toolkit=../qbit-ai-toolkit"
bun run serve
```

Local preview allows changes in approved files before committing. For a new document or image, add its exact path to the manifest and preserve the matching locale and sidebar metadata as appropriate. For publication, update the manifest only after the reviewed source commit is reachable at its declared repository, then run all checks. CI rejects local overrides.

Console and CLI support the original TypeScript landing copy and the cleanup branches' `landing.json` through the same staging code. The loader reads the legacy literals without evaluating upstream TypeScript. No published Markdown or MDX in the initial pins imports a site-specific component. Toolkit retains `website/` as its reusable Docusaurus template and retains its canonical translation and asset paths there.
