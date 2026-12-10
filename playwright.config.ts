import {defineConfig, devices} from '@playwright/test';

const remote = process.env.DOCS_BROWSER_URL;
const path = process.env.DOCS_BASE_PATH ?? '/';
const local = 'http://127.0.0.1:4173' + path;
const output = process.env.DOCS_OUT_DIR ?? 'build';
if (!/^[\w./-]+$/.test(output)) throw new Error('Use a relative build output path for browser tests');

export default defineConfig({
  testDir: './tests/browser',
  use: {...devices['Desktop Chrome'], baseURL: remote ?? local},
  webServer: remote ? undefined : {
    command: `bun run serve --host 127.0.0.1 --port 4173 --dir "${output}"`,
    url: local,
    reuseExistingServer: false,
  },
});
