import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './src/app.js';
import { getSquareConfig } from './src/squareClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function loadEnvFile(envPath) {
  try {
    const content = await fs.readFile(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

await loadEnvFile(path.join(__dirname, '.env'));

const port = Number(process.env.PORT) || 3000;
const squareConfig = getSquareConfig(process.env);
const persistFilePath = path.join(__dirname, 'data', 'orders.json');

const { server } = await createApp({
  persistFilePath,
  squareConfig
});

server.listen(port, () => {
  console.log(`StackCraft Custom Burger App running at http://localhost:${port}`);
  console.log(`Square integration mode: ${squareConfig.mode} (Location: ${squareConfig.locationId})`);
});
