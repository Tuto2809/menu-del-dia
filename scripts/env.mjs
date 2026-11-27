// Descifra env.enc → .env.production durante el build de Vercel.
// La clave (ENV_KEY) solo está en el comando de build del proyecto en Vercel, nunca en el repo.
import { createDecipheriv } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env.production')) {
  console.log('[env] .env.production ya existe, no se toca');
} else if (!process.env.ENV_KEY || !existsSync('env.enc')) {
  console.log('[env] sin ENV_KEY o sin env.enc: se omite');
} else {
  const buf = Buffer.from(readFileSync('env.enc', 'utf8'), 'base64');
  const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), data = buf.subarray(28);
  const d = createDecipheriv('aes-256-gcm', Buffer.from(process.env.ENV_KEY, 'hex'), iv);
  d.setAuthTag(tag);
  writeFileSync('.env.production', Buffer.concat([d.update(data), d.final()]));
  console.log('[env] .env.production generado');
}
