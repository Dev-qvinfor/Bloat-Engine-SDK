import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateProfile } from './profile.mjs';

const directory = fileURLToPath(new URL('./architectures/', import.meta.url));
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function validate(file) {
  const path = join(directory, file);
  const entry = lstatSync(path);
  if (!entry.isFile() || entry.size > 16_384) throw new Error('Expected a regular JSON file up to 16 KiB.');
  validateProfile(utf8.decode(readFileSync(path)), file);
}

const files = readdirSync(directory).sort();
if (files.length === 0 || files.length > 128) {
  console.error('Expected 1 to 128 architecture profiles.');
  process.exitCode = 1;
}
for (const file of files) {
  try {
    if (!file.endsWith('.json')) throw new Error('The architecture folder accepts JSON profiles.');
    validate(file);
  } catch (error) {
    console.error(`${JSON.stringify(file)}: ${error.message}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(`Validated ${files.length} architecture profiles.`);
