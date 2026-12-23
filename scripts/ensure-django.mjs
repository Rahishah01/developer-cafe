import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const VENV_DIR = path.join(ROOT_DIR, '.venv');
const VENV_PYTHON = process.platform === 'win32'
  ? path.join(VENV_DIR, 'Scripts', 'python.exe')
  : path.join(VENV_DIR, 'bin', 'python');

const VENV_PIP = process.platform === 'win32'
  ? path.join(VENV_DIR, 'Scripts', 'pip.exe')
  : path.join(VENV_DIR, 'bin', 'pip');
const DB_PATH = path.join(ROOT_DIR, 'db.sqlite3');

function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: ROOT_DIR, stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`Command failed: ${cmd} ${args.join(' ')}`);
  }
}

export function hasDjango(pythonBin) {
  if (!fs.existsSync(pythonBin)) return false;
  const check = spawnSync(pythonBin, ['-c', 'import django'], {
    cwd: ROOT_DIR,
    stdio: 'ignore',
  });
  return check.status === 0;
}

export async function ensureDjangoReady() {
  let pythonBin = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : 'python3';

  if (!hasDjango(pythonBin)) {
    if (!hasDjango('python3')) {
      console.log('[Developer Café] Bootstrapping Python virtual environment and Django...');
      if (!fs.existsSync(VENV_PYTHON)) {
        run('python3', ['-m', 'venv', '--without-pip', VENV_DIR]);
      }
      const getPipPath = '/tmp/get-pip.py';
      if (!fs.existsSync(getPipPath)) {
        const res = await fetch('https://bootstrap.pypa.io/get-pip.py');
        if (!res.ok) {
          throw new Error(`Failed to download get-pip.py: ${res.status}`);
        }
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(getPipPath, buf);
      }
      run(VENV_PYTHON, [getPipPath]);
      run(VENV_PIP, ['install', '-r', path.join(ROOT_DIR, 'requirements.txt')]);
      pythonBin = VENV_PYTHON;
    } else {
      pythonBin = 'python3';
    }
  }

  const isFirstDbInit = !fs.existsSync(DB_PATH);
  if (isFirstDbInit) {
    console.log('[Developer Café] Applying initial Django migrations and seeding catalog...');
  }
  run(pythonBin, ['manage.py', 'migrate', '--noinput']);
  if (isFirstDbInit) {
    run(pythonBin, ['manage.py', 'seed_catalog']);
  }

  return pythonBin;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pythonBin = await ensureDjangoReady();
  const extraArgs = process.argv.slice(2);
  if (extraArgs.length > 0) {
    run(pythonBin, extraArgs);
  }
}
