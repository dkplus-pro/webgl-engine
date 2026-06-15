import { rmSync } from 'node:fs';

const target = process.argv[2];
if (!target) {
  throw new Error('Usage: node ../../scripts/clean-dir.mjs <path>');
}
rmSync(target, { recursive: true, force: true });
