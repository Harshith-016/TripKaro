'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = __dirname;
const packedManifest = fs.readFileSync(path.join(root, 'premium-assets.json.gz'));
const manifest = JSON.parse(zlib.gunzipSync(packedManifest).toString('utf8'));
const outputs = {
  appJs: 'public/app.js',
  stylesCss: 'public/styles.css',
};

for (const [key, relativePath] of Object.entries(outputs)) {
  const encoded = manifest.assets?.[key];
  if (typeof encoded !== 'string' || !encoded.length) {
    throw new Error(`Missing compressed UI asset: ${key}`);
  }
  const content = zlib.gunzipSync(Buffer.from(encoded, 'base64'));
  const destination = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
  process.stdout.write(`Built ${relativePath} (${content.length} bytes)\n`);
}
