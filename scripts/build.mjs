import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const output = process.env.DOCS_OUT_DIR ?? 'build';
function run(file, ...args) {
  execFileSync(process.execPath, [file, ...args], {stdio: 'inherit'});
}

run('scripts/stage.mjs', ...process.argv.slice(2));
run(require.resolve('@docusaurus/core/bin/docusaurus.mjs'), 'build', '--out-dir', output);
run('scripts/verify-output.mjs', output);
