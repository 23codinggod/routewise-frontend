// Runs the real API from the routewise-backend folder next to this one, on its test database.
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const backend = fileURLToPath(new URL('../../routewise-backend/', import.meta.url));
process.loadEnvFile(`${backend}.env`);

const { TEST_DATABASE_URL } = process.env;
if (!TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL in routewise-backend/.env first');

// The API's own test setup empties the test database, and stops if it is really the main one.
execFileSync('node', ['--input-type=module', '--eval', "import setup from './tests/setup.js'; await setup();"],
  { cwd: backend, stdio: 'inherit' });

// These win over .env, so the tests can never touch the main database.
const env = { ...process.env, DATABASE_URL: TEST_DATABASE_URL, PORT: '3000' };
const options = { cwd: backend, env, stdio: 'inherit' };

execFileSync('node', ['scripts/seed.js'], options);
const server = spawn('node', ['src/server.js'], options);
process.on('exit', () => server.kill());
