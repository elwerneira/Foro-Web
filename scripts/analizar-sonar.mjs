import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const privateFile = new URL('../.sonar-local.json', import.meta.url);
const local = existsSync(privateFile) ? JSON.parse(readFileSync(privateFile, 'utf8')) : {};
const token = process.env.SONAR_TOKEN || local.token;
if (!token) throw new Error('Configura SONAR_TOKEN o el archivo privado .sonar-local.json; no publiques el token.');
if (!existsSync('coverage/foro-web/lcov.info')) throw new Error('Primero ejecuta npm run test:coverage.');
const result = spawnSync(process.execPath, [require.resolve('@sonar/scan/bin/sonar-scanner.js')], {
  stdio: 'inherit',
  env: {...process.env, SONAR_HOST_URL: process.env.SONAR_HOST_URL || local.host || 'http://127.0.0.1:9000', SONAR_TOKEN: token},
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
