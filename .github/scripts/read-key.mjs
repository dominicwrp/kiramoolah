// Turns the FIREBASE_KEY secret into a key file. Accepts the JSON as copied from a
// terminal (stray line breaks included) or a base64 copy. Never prints key contents.
import fs from 'node:fs';
const raw = (process.env.FIREBASE_KEY || '').trim();
const flat = raw.replace(/[\r\n]+/g, '');
const tries = [raw, flat, Buffer.from(raw.replace(/\s+/g, ''), 'base64').toString('utf8')];
let key;
for (const t of tries) { try { const k = JSON.parse(t); if (k && typeof k === 'object') { key = k; break; } } catch {} }
const stop = (m) => { console.log('::error::' + m); process.exit(1); };
if (!raw) stop('FIREBASE_KEY is empty or missing.');
if (!key) stop(`FIREBASE_KEY can't be read. Length ${raw.length}, starts with a bracket: ${raw.startsWith('{')}, ends with a bracket: ${raw.endsWith('}')}.`);
if (key.type !== 'service_account' || key.project_id !== 'kiramoolah-7302f') stop('FIREBASE_KEY is for something else.');
const m = /-----BEGIN PRIVATE KEY-----([\s\S]+)-----END PRIVATE KEY-----/.exec(key.private_key || '');
if (!m) stop('FIREBASE_KEY is incomplete: part of the private key is missing.');
key.private_key = `-----BEGIN PRIVATE KEY-----\n${m[1].replace(/\s+/g, '').match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
fs.writeFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, JSON.stringify(key), { mode: 0o600 });
