import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const devPath = resolve('src/environments/environment.ts');
const prodPath = resolve('src/environments/environment.prod.ts');

// en local ya existen los archivos; no se sobrescriben
if (existsSync(devPath) && existsSync(prodPath)) {
  console.log('[generar-env] Archivos environment ya existen; se conservan.');
  process.exit(0);
}

const requeridas = [
  'FIREBASE_WEB_API_KEY',
  'FIREBASE_WEB_AUTH_DOMAIN',
  'FIREBASE_WEB_PROJECT_ID',
  'FIREBASE_WEB_APP_ID'
];

const faltantes = requeridas.filter(k => !process.env[k]);
if (faltantes.length > 0) {
  console.error(
    `[generar-env] Faltan variables de entorno en Vercel: ${faltantes.join(', ')}`
  );
  process.exit(1);
}

const maxHoras = Number(process.env.SESION_MAX_HORAS ?? '8') || 8;

const generar = (production) => `export const environment = {
  production: ${production},
  firebase: {
    apiKey: ${JSON.stringify(process.env.FIREBASE_WEB_API_KEY)},
    authDomain: ${JSON.stringify(process.env.FIREBASE_WEB_AUTH_DOMAIN)},
    projectId: ${JSON.stringify(process.env.FIREBASE_WEB_PROJECT_ID)},
    appId: ${JSON.stringify(process.env.FIREBASE_WEB_APP_ID)}
  },
  sesionMaxHoras: ${maxHoras}
};
`;

mkdirSync(dirname(prodPath), { recursive: true });
if (!existsSync(devPath)) writeFileSync(devPath, generar(false), 'utf8');
if (!existsSync(prodPath)) writeFileSync(prodPath, generar(true), 'utf8');
console.log('[generar-env] Archivos environment generados correctamente.');
