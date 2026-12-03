// Process-level configuration: data dir, ports, flags (spec §10, §16, §17).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizeBasePath } from '@yardmaster/shared';

export interface Config {
  dataDir: string;
  dbPath: string;
  logsDir: string;
  promptsOverrideDir: string;
  host: '127.0.0.1';
  port: number;
  basePath: string;
  /** Where the browser should go (desktop-toast click-through). Vite in dev, the server otherwise. */
  publicUrl: string;
  fakeT3: boolean;
  t3Home: string;
  isDev: boolean;
  webDistDir: string | null;
}

/** `YARDMASTER_<name>`, or `T3BOARD_<name>` as it was called before the rename. */
export function env(name: string): string | undefined {
  return process.env[`YARDMASTER_${name}`] ?? process.env[`T3BOARD_${name}`];
}

function dataDirNamed(name: string): string {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, name);
  }
  return path.join(os.homedir(), `.${name}`);
}

export function defaultDataDir(): string {
  const home = env('HOME');
  return home ? path.resolve(home) : dataDirNamed('yardmaster');
}

export function loadConfig(overrides: Partial<Config> = {}): Config {
  const fakeT3 = overrides.fakeT3 ?? env('FAKE_T3') === '1';
  // Fake mode keeps its boards apart from real ones unless YARDMASTER_HOME says otherwise.
  const dataDir = overrides.dataDir ?? (fakeT3 && !env('HOME') ? `${defaultDataDir()}-fake` : defaultDataDir());
  const port = overrides.port ?? Number(env('PORT') ?? 4417);
  const isDev = overrides.isDev ?? (process.env.NODE_ENV !== 'production');
  const webPort = Number(env('WEB_PORT') ?? 5173);
  const basePath = normalizeBasePath(overrides.basePath ?? env('BASE_PATH'));
  const localUrl = isDev ? `http://localhost:${webPort}` : `http://127.0.0.1:${port}`;
  const publicUrl = (overrides.publicUrl ?? env('PUBLIC_URL') ?? `${localUrl}${basePath}`).replace(/\/$/, '');
  return {
    ...dataPaths(dataDir),
    host: '127.0.0.1',
    port,
    fakeT3,
    t3Home: process.env.T3CODE_HOME ?? path.join(os.homedir(), '.t3'),
    isDev,
    webDistDir: null,
    ...overrides,
    basePath,
    publicUrl,
  };
}

/**
 * Picks up the data from before the rename (T3 Board): the `t3-board` folder (`t3-board-fake` for the
 * fake) moves to the default one, and `t3board.sqlite` in it becomes `yardmaster.sqlite`. Called once at
 * startup. Whatever can't be moved yet (another copy still has the database open, or its write-ahead log
 * is still there) is used where it is, and moves on a later start.
 */
export function adoptPreRenameData(config: Config, legacyDir: string | null = env('HOME') ? null : `${dataDirNamed('t3-board')}${config.fakeT3 ? '-fake' : ''}`): Config {
  let dataDir = config.dataDir;
  if (legacyDir && !fs.existsSync(dataDir) && fs.existsSync(legacyDir)) {
    try {
      fs.renameSync(legacyDir, dataDir);
    } catch {
      dataDir = legacyDir;
    }
  }
  const moved = dataDir === config.dataDir ? config : { ...config, ...dataPaths(dataDir) };
  const legacyDb = path.join(dataDir, 't3board.sqlite');
  if (fs.existsSync(moved.dbPath) || !fs.existsSync(legacyDb)) return moved;
  // Renaming the database without its -wal file would lose what the log still holds.
  if (!fs.existsSync(`${legacyDb}-wal`)) {
    try {
      fs.renameSync(legacyDb, moved.dbPath);
      return moved;
    } catch {
      // still open somewhere: use it under its old name
    }
  }
  return { ...moved, dbPath: legacyDb };
}

function dataPaths(dataDir: string): Pick<Config, 'dataDir' | 'dbPath' | 'logsDir' | 'promptsOverrideDir'> {
  return {
    dataDir,
    dbPath: path.join(dataDir, 'yardmaster.sqlite'),
    logsDir: path.join(dataDir, 'logs'),
    promptsOverrideDir: path.join(dataDir, 'prompts'),
  };
}
