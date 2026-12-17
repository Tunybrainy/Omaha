/**
 * Starts PocketBase with the project's data, hooks and migrations.
 * Works on Windows, macOS and Linux (npm scripts are not cross-platform).
 *
 *   npm run pb        real payments (needs MONNIFY_API_KEY, MONNIFY_SECRET_KEY,
 *                     MONNIFY_CONTRACT_CODE in the environment)
 *   npm run pb:mock   explicit local test mode, no Monnify keys required
 */
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const binary = path.join(root, 'pocketbase', process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase');

if (!existsSync(binary)) {
  console.error(
    `\nPocketBase binary not found at ${binary}\n` +
      'Download the 0.40.x release for your OS from\n' +
      'https://github.com/pocketbase/pocketbase/releases\n' +
      'and place it in the pocketbase/ directory.\n',
  );
  process.exit(1);
}

const mockMode = process.argv.includes('--mock');
const env = { ...process.env };
if (mockMode) {
  env.MONNIFY_MOCK_MODE = '1';
  delete env.MONNIFY_API_KEY;
  delete env.MONNIFY_SECRET_KEY;
  delete env.MONNIFY_CONTRACT_CODE;
}

const child = spawn(
  binary,
  [
    'serve',
    '--http=127.0.0.1:8090',
    '--dir=pocketbase/pb_data',
    '--hooksDir=pb_hooks',
    '--migrationsDir=pb_migrations',
  ],
  { cwd: root, stdio: 'inherit', env },
);

child.on('error', (error) => {
  console.error('Could not start PocketBase:', error.message);
  process.exit(1);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('exit', (code) => process.exit(code ?? 0));
