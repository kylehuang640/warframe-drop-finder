import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const RAW_DIR = path.join(ROOT, 'raw');
export const OUT_DIR = path.join(ROOT, 'public', 'data');
export const MANUAL_DIR = path.join(ROOT, 'data-src');
