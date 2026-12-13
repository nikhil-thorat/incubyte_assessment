import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import net from 'node:net';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const envPath = resolve(rootDir, '.env');
const envExamplePath = resolve(rootDir, '.env.example');
const skipDemo = process.argv.includes('--no-demo');

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    cwd: rootDir,
    stdio: 'inherit',
    ...options,
  });
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolvePromise) => {
    const socket = net.createConnection({ port, host });
    const done = (result) => {
      socket.removeAllListeners();
      socket.destroy();
      resolvePromise(result);
    };
    socket.setTimeout(500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

function isComposePostgresRunning() {
  try {
    const services = execFileSync(
      'docker',
      ['compose', 'ps', '--status', 'running', '--services'],
      {
        cwd: rootDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );
    return services
      .split('\n')
      .map((line) => line.trim())
      .includes('postgres');
  } catch {
    return false;
  }
}

async function waitForPostgres(maxAttempts = 30) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      execFileSync(
        'docker',
        ['compose', 'exec', '-T', 'postgres', 'pg_isready', '-U', 'postgres', '-d', 'incubyte'],
        { cwd: rootDir, stdio: 'ignore' },
      );
      return;
    } catch {
      if (attempt === maxAttempts) {
        throw new Error(
          'PostgreSQL did not become ready in time. Check `docker compose logs postgres`.',
        );
      }
      await sleep(1000);
    }
  }
}

function ensureTestDatabaseInCompose() {
  const existing = execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'postgres',
      'psql',
      '-U',
      'postgres',
      '-tAc',
      "SELECT 1 FROM pg_database WHERE datname = 'incubyte_test'",
    ],
    { cwd: rootDir, encoding: 'utf8' },
  ).trim();

  if (existing !== '1') {
    console.log('Creating test database `incubyte_test`...');
    run('docker', [
      'compose',
      'exec',
      '-T',
      'postgres',
      'createdb',
      '-U',
      'postgres',
      'incubyte_test',
    ]);
  }
}

async function main() {
  if (!existsSync(envPath)) {
    console.log('Creating .env from .env.example...');
    copyFileSync(envExamplePath, envPath);
  }

  const composeRunning = isComposePostgresRunning();
  const portAlreadyOpen = (await isPortOpen(5432, '127.0.0.1')) || (await isPortOpen(5432, '::1'));

  if (composeRunning) {
    console.log('PostgreSQL container is already running.');
    await waitForPostgres();
    ensureTestDatabaseInCompose();
  } else if (portAlreadyOpen) {
    console.log('PostgreSQL is already listening on port 5432 — using existing instance.');
  } else {
    console.log('Starting PostgreSQL via Docker Compose...');
    run('docker', ['compose', 'up', '-d', 'postgres']);
    console.log('Waiting for PostgreSQL to accept connections...');
    await waitForPostgres();
    ensureTestDatabaseInCompose();
  }

  console.log('Running database migrations...');
  run('pnpm', ['--filter', '@incubyte/api', 'db:migrate']);

  console.log('Ensuring admin account exists...');
  run('pnpm', ['--filter', '@incubyte/api', 'seed:admin']);

  if (!skipDemo) {
    console.log('Ensuring demo events and demo user exist...');
    run('pnpm', ['--filter', '@incubyte/api', 'seed:demo']);
  }

  console.log('\nLocal setup complete!');
  console.log('  Web:   http://localhost:3000');
  console.log('  API:   http://localhost:4000');
  console.log('  Demo:  demo@example.com / demo-password-123');
  console.log('  Admin: check ADMIN_EMAIL and ADMIN_PASSWORD in .env\n');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
