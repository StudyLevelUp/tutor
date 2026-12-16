// Copies the API's OpenAPI document into openapi/openapi.json, then
// run `pnpm api:generate` to rebuild the TypeScript types from it.
//
//   pnpm api:sync                 sibling repo ../BE/docs/openapi.json, else the running API
//   OPENAPI_SOURCE=<path|url> pnpm api:sync
//
// openapi.json is committed, so CI and other developers build without the API.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, 'openapi.json');
const siblingRepo = resolve(here, '../../BE/docs/openapi.json');
const runningApi = 'http://localhost:3000/api/docs/openapi.json';

const source = process.env.OPENAPI_SOURCE ?? (existsSync(siblingRepo) ? siblingRepo : runningApi);

async function read(from) {
  if (/^https?:\/\//.test(from)) {
    const res = await fetch(from);
    if (!res.ok) throw new Error(`GET ${from} answered ${res.status}`);
    return res.text();
  }
  return readFileSync(from, 'utf8');
}

const text = await read(source);
const document = JSON.parse(text);
if (!document.openapi || !document.paths) throw new Error(`${source} is not an OpenAPI document`);
writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
process.stdout.write(
  `openapi.json updated from ${source} (${Object.keys(document.paths).length} paths). ` +
    'Now run: pnpm api:generate\n',
);
