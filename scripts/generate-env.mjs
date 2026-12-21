/**
 * Genera src/environments/environment.generated.ts a partir de .env
 *
 * Uso:
 *   node scripts/generate-env.mjs
 *
 * Reglas:
 *  - Solo se propagan claves PUBLICAS (whitelist): API_URL, APP_NAME.
 *    Nada de passwords, JWT ni cualquier otro secreto puede llegar a Angular.
 *  - Si no existe .env se usa .env.example como fallback (nunca falla el build).
 */
import { existsSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(root, '.env');
const examplePath = path.join(root, '.env.example');
const outPath = path.join(root, 'src', 'environments', 'environment.generated.ts');

// Whitelist: unicas claves que pueden exponerse al cliente.
const PUBLIC_KEYS = ['API_URL', 'APP_NAME'];

const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

const DEFAULTS = {
  API_URL: isProd ? '/api/v1' : 'http://localhost:8080/api/v1',
  APP_NAME: 'MRP System',
};

function loadEnv(file) {
  if (!existsSync(file)) return false;
  process.loadEnvFile(file);
  return true;
}

if (!isProd) {
  const usedEnv = loadEnv(envPath);
  if (!usedEnv) {
    const usedExample = loadEnv(examplePath);
    console.warn(
      `[generate-env] ${usedExample ? '.env' : '.env y .env.example'} no encontrado; usando valores por defecto.`
    );
  }
}

const pick = (key) => {
  const value = process.env[key];
  return value && value.trim() !== '' ? value.trim() : DEFAULTS[key];
};

const apiUrl = pick('API_URL');
const appName = pick('APP_NAME');

const escape = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const content = `// ============================================================================
// ARCHIVO GENERADO AUTOMATICAMENTE por scripts/generate-env.mjs
// Origen: .env (claves publicas: ${PUBLIC_KEYS.join(', ')})
// NO EDITAR A MANO: los cambios se sobrescriben en npm start / npm run build
// ============================================================================
export const environment = {
  production: ${isProd},
  apiUrl: '${escape(apiUrl)}',
  appName: '${escape(appName)}',
};
`;

writeFileSync(outPath, content, 'utf8');
console.log(`[generate-env] generado ${path.relative(root, outPath)}`);
console.log(`[generate-env] apiUrl=${apiUrl}`);
