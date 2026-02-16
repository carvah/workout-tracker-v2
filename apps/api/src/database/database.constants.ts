import { join, resolve } from 'node:path';

export const DEFAULT_SQLITE_PATH = join(__dirname, '..', '..', 'data', 'workout-tracker.sqlite');
const configuredPath = process.env.SQLITE_DB_PATH ?? DEFAULT_SQLITE_PATH;

export const SQLITE_DB_PATH = resolve(configuredPath);
